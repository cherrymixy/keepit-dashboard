// 카드 연동 (CODEF 샌드박스). 사용자의 로그인 토큰으로 DB에 접근하므로 RLS가 그대로 적용된다.
// shortcut: 샌드박스 전용. 데모/정식으로 바꾸려면 HOST와 키(Edge Function Secrets), 카드사 로그인(RSA 암호화),
// fetchApprovals의 실제 응답 사용, connected_id를 클라이언트가 못 읽게 하는 처리가 필요하다.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { sampleApprovals, toRow } from "./approvals.js";

const HOST = "https://sandbox.codef.io";
// CODEF 공식 SDK(easycodef)에 공개된 샌드박스 공용 키. 비밀 값이 아님
const CLIENT = "ef27cfaa-10c1-4470-adac-60ba476273f9:83160c33-9045-4915-86d8-809473cdf5c3";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

class UserError extends Error {}
const check = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data as NonNullable<T>;
};

let token: { value: string; until: number } | undefined;
async function codef(path: string, body: unknown) {
  if (!token || token.until < Date.now()) {
    const res = await fetch("https://oauth.codef.io/oauth/token", {
      method: "POST", body: "grant_type=client_credentials&scope=read", signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Basic " + btoa(CLIENT) },
    });
    if (!res.ok) throw new Error(`codef token ${res.status}`);
    const t = await res.json();
    token = { value: t.access_token, until: Date.now() + (t.expires_in - 60) * 1000 };
  }
  const res = await fetch(HOST + path, {
    method: "POST", body: encodeURIComponent(JSON.stringify(body)), signal: AbortSignal.timeout(20_000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.value },
  });
  if (res.status === 401) token = undefined;
  if (!res.ok) throw new Error(`codef ${path} ${res.status}`);
  const json = JSON.parse(decodeURIComponent((await res.text()).replaceAll("+", " ")));
  if (json.result.code !== "CF-00000") throw new Error(`codef ${path} ${json.result.code}`);
  return json.data;
}

async function cardList(organization: string, connectedId: string) {
  const data = await codef("/v1/kr/card/p/account/card-list", { organization, connectedId, birthDate: "", inquiryType: "0" });
  return [data].flat().map((c) => ({ name: c.resCardName as string, last4: c.resCardNo.slice(-4) as string, kind: c.resCardType.startsWith("신용") ? "credit" : "check" }));
}

async function fetchApprovals(organization: string, connectedId: string, cardId: string) {
  const day = (ms: number) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10).replaceAll("-", "");
  await codef("/v1/kr/card/p/account/approval-list", { organization, connectedId, startDate: day(Date.now() - 60 * 864e5), endDate: day(Date.now()), orderBy: "0", inquiryType: "1", memberStoreInfoType: "1" });
  return sampleApprovals(cardId); // 샌드박스 응답은 모든 값이 '****'라 같은 형식의 예시로 대신한다
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
    if (!user) return reply({ error: "로그인이 필요해요" }, 401);
    const input = await req.json();

    const codeOf = async (institution: string) => {
      const row = check(await db.from("institutions").select("codef_code").eq("id", institution).maybeSingle());
      if (!row?.codef_code) throw new UserError("아직 연결할 수 없는 금융사예요");
      return row.codef_code as string;
    };
    const sync = async (card: { id: string; connected_id: string }, code: string) => {
      const [approvals, categories] = await Promise.all([fetchApprovals(code, card.connected_id, card.id), db.from("categories").select("id,name,icon").then(check)]);
      const rows = approvals.map((a) => toRow(a, { paymentMethodId: card.id, categories }));
      // 이미 가져온 건은 사용자가 고친 내용을 지키기 위해 건드리지 않는다
      const added = check(await db.from("transactions").upsert(rows, { onConflict: "payment_method_id,external_id", ignoreDuplicates: true }).select("id"));
      check(await db.from("payment_methods").update({ last_synced_at: new Date().toISOString() }).eq("id", card.id).select("id"));
      return { added: added.length };
    };

    if (input.action === "cards") {
      const code = await codeOf(input.institution_id);
      // 샌드박스는 실제 로그인을 하지 않으므로 고정된 가짜 계정을 보낸다
      const { connectedId } = await codef("/v1/account/create", { accountList: [{ countryCode: "KR", businessType: "CD", clientType: "P", organization: code, loginType: "1", id: "sandbox", password: "sandbox" }] });
      return reply({ connected_id: connectedId, cards: await cardList(code, connectedId) });
    }

    if (input.action === "link") {
      const code = await codeOf(input.institution_id), connected_id = String(input.connected_id);
      const card = (await cardList(code, connected_id)).find((c) => c.name === input.card_name);
      if (!card) throw new UserError("카드를 찾을 수 없어요");
      const { data: method, error } = await db.from("payment_methods")
        .insert({ institution_id: input.institution_id, product_name: card.name, last4: card.last4, kind: card.kind, auto_sync: false, connected_id, last_synced_at: new Date().toISOString() })
        .select("id,connected_id").single();
      if (error?.code === "23505") throw new UserError("이미 연결한 카드예요");
      if (error) throw error;
      check(await db.from("categories").upsert({ name: "전공", kind: "essential", color: "#c3aee8", sort_order: 5 }, { onConflict: "user_id,name", ignoreDuplicates: true }).select("id"));
      return reply(await sync(method, code));
    }

    if (input.action === "sync") {
      const card = check(await db.from("payment_methods").select("id,connected_id,institution_id").eq("id", input.payment_method_id).not("connected_id", "is", null).maybeSingle());
      if (!card) throw new UserError("연결된 카드가 아니에요");
      return reply(await sync(card, await codeOf(card.institution_id)));
    }
    return reply({ error: "잘못된 요청이에요" }, 400);
  } catch (e) {
    if (e instanceof UserError) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: "카드사 연결에 실패했어요. 잠시 후 다시 시도해 주세요" }, 502);
  }
});
