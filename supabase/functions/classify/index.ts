// 미분류 지출 자동 분류 (카카오 로컬 키워드 검색). 카카오에는 사용처 이름만 보낸다.
// 사용자의 로그인 토큰으로 DB에 접근하므로 RLS가 그대로 적용된다.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { categoryOf, slotOf } from "./places.js";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });
const check = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data as NonNullable<T>;
};

async function search(query: string, key: string) {
  const res = await fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?${new URLSearchParams({ query, size: "5" })}`, {
    headers: { Authorization: `KakaoAK ${key}` }, signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`kakao ${res.status} ${await res.text()}`);
  return (await res.json()).documents;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return reply({ error: "로그인이 필요해요" }, 401);
    const key = Deno.env.get("KAKAO_REST_API_KEY");
    if (!key) return reply({ error: "카카오 API 키가 아직 등록되지 않았어요" }, 503);

    const [rows, categories] = await Promise.all([
      db.from("transactions").select("merchant").eq("needs_review", true).is("category_id", null).order("approved_at", { ascending: false }).then(check),
      db.from("categories").select("id,name,icon").then(check),
    ]);
    // shortcut: 한 번에 사용처 30곳까지. 더 많으면 버튼을 다시 누르면 되지만, 못 찾는 곳이 30곳을 넘으면 검색 기록을 저장해야 한다
    const merchants = [...new Set(rows.map((r) => r.merchant as string))].slice(0, 30);
    let updated = 0;
    await Promise.all(merchants.map(async (merchant) => {
      const category = categoryOf(slotOf(merchant, await search(merchant, key)), categories);
      if (!category) return;
      const done = check(await db.from("transactions").update({ category_id: category.id, needs_review: false })
        .eq("merchant", merchant).eq("needs_review", true).is("category_id", null).select("id"));
      updated += done.length; // await 뒤에 더해야 동시에 처리해도 건수가 맞는다
    }));
    return reply({ updated, total: rows.length });
  } catch (e) {
    console.error(e);
    return reply({ error: "자동 분류에 실패했어요. 잠시 후 다시 시도해 주세요" }, 502);
  }
});
