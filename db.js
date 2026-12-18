// Supabase 연결 + 모든 페이지가 함께 쓰는 헬퍼
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

// createClient가 주소의 해시를 지우기 전에 읽어 둔다
const hash = new URLSearchParams(location.hash.slice(1));
export const recovering = hash.get("type") === "recovery";
export const authLinkError = hash.get("error_code");

// 로그인 상태 유지를 끄면 세션을 탭 안에만 보관
const store = () => (localStorage.getItem("kp-remember") === "0" ? sessionStorage : localStorage);
// publishable key는 공개용 키. 데이터 보호는 RLS가 담당
export const db = createClient("https://mcoeyingexvlmdrshukg.supabase.co", "sb_publishable_hc9NZ0_2j06G9gdg8eR94A_DLvmbS5j", {
  auth: { storage: { getItem: (k) => store().getItem(k), setItem: (k, v) => store().setItem(k, v), removeItem: (k) => store().removeItem(k) } },
});

export async function q(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Edge Function 호출. 함수가 돌려준 안내 문구가 있으면 그대로 보여 준다
export async function invoke(name, body) {
  const { data, error } = await db.functions.invoke(name, { body });
  if (!error) return data;
  const info = await error.context?.json?.().catch(() => null);
  throw info?.error ? fail(info.error) : error;
}

// API는 한 번에 1000행까지만 주므로 끝까지 이어서 읽는다
export async function fetchAll(makeQuery) {
  const rows = [];
  for (;;) {
    const part = await q(makeQuery().range(rows.length, rows.length + 999));
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}

// ---------- HTML (끼워 넣는 값은 자동 이스케이프) ----------
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const render = (v) =>
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(render).join("") : v == null || v === false ? "" : String(v).replace(/[&<>"']/g, (c) => ESC[c]);
export const html = (s, ...v) => new Raw(s.reduce((out, part, i) => out + render(v[i - 1]) + part));
export const $ = (sel, root = document) => root.querySelector(sel);

// ---------- 숫자 · 날짜 (모두 한국 시간) ----------
export const won = (n) => Number(n ?? 0).toLocaleString("ko-KR") + "원";
export const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0);
const p2 = (n) => String(n).padStart(2, "0");
export const kst = (ts = Date.now()) => new Date(new Date(ts).getTime() + 9 * 3600e3); // getUTC*로 읽는다
export const dayOf = (ts) => kst(ts).toISOString().slice(0, 10);
export const today = () => dayOf(Date.now());
export const thisMonth = () => today().slice(0, 7) + "-01";
export const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export const addMonth = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 10);
export const at = (day) => `${day}T00:00:00+09:00`;
export const monthNo = (m) => +m.slice(5, 7) + "월";
export const monthLabel = (m) => `${m.slice(0, 4)}년 ${monthNo(m)}`;
export const dayLabel = (day) => `${monthNo(day)} ${+day.slice(8)}일 ${"일월화수목금토"[new Date(day).getUTCDay()]}요일`;
export const timeLabel = (ts) => { const d = kst(ts); return `${p2(d.getUTCMonth() + 1)}.${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
export const param = (k) => new URLSearchParams(location.search).get(k);
export const monthParam = () => { const m = param("month"); return /^\d{4}-(0[1-9]|1[0-2])-01$/.test(m ?? "") && m < thisMonth() ? m : thisMonth(); };

// ---------- 카테고리 · 결제수단 표시 ----------
const ICONS = { meal: "exp-food", cafe: "exp-cafe", bus: "exp-transit", bag: "exp-shop" };
export const icon = (c) => `assets/${ICONS[c?.icon] ?? "my-tag"}.svg`;
export const color = (c) => (/^#[0-9a-f]{6}$/i.test(c?.color ?? "") ? c.color : "#a3abba");
export const dot = (c) => html`<i class="cdot" style="background:${color(c)}"></i>`;
export const statusOf = (t) =>
  t.status === "canceled" ? ["취소", "cancel"] : t.needs_review || !t.category_id ? ["분류 확인 필요", "warn"] : ["승인 완료", "ok"];
export const KIND = { credit: "신용", check: "체크", easy_pay: "간편결제", bank: "계좌" };
export const getCategories = () => q(db.from("categories").select().order("sort_order").order("name"));
export const getMethods = () => q(db.from("payment_method_summary").select().order("linked_at"));

// ---------- 오류 · 토스트 · 다이얼로그 ----------
const ERRORS = {
  invalid_credentials: "이메일 또는 비밀번호가 맞지 않아요",
  email_not_confirmed: "메일로 보낸 링크에서 이메일 인증을 먼저 해 주세요",
  user_already_exists: "이미 가입된 이메일이에요",
  email_exists: "이미 사용 중인 이메일이에요",
  email_address_invalid: "사용할 수 없는 이메일 주소예요",
  email_address_not_authorized: "지금은 이 주소로 인증 메일을 보낼 수 없어요",
  weak_password: "더 안전한 비밀번호를 사용해 주세요",
  same_password: "지금과 다른 비밀번호를 입력해 주세요",
  over_email_send_rate_limit: "메일을 너무 자주 요청했어요. 잠시 후 다시 시도해 주세요",
  over_request_rate_limit: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요",
  otp_expired: "링크가 만료됐어요. 다시 요청해 주세요",
  23505: "이미 같은 이름이 있어요",
};
export const message = (e) => {
  if (!e.userMessage) console.error(e);
  return e.userMessage ?? ERRORS[e.code] ?? "문제가 생겼어요. 잠시 후 다시 시도해 주세요";
};
export const fail = (userMessage) => Object.assign(new Error(userMessage), { userMessage });

export function toast(text) {
  $(".toast")?.remove();
  document.body.insertAdjacentHTML("beforeend", html`<div class="toast" role="status">${text}</div>`);
  const el = $(".toast");
  setTimeout(() => el.remove(), 3000);
}

// onSubmit/onDelete가 실패하면 창을 닫지 않고 오류를 보여 준다
export function dialog({ title, body, submit = "저장", danger = false, onSubmit, onDelete }) {
  document.body.insertAdjacentHTML("beforeend", html`<dialog class="dlg" aria-labelledby="dlg-title"><form>
    <h2 id="dlg-title">${title}</h2>${body}<p class="err" role="alert"></p>
    <div class="dlg-acts">${onDelete && html`<button type="button" class="b-del">삭제</button>`}<span></span>
    <button type="button" class="b-cancel">취소</button><button class="b-ok ${danger && "danger"}">${submit}</button></div></form></dialog>`);
  const dlg = document.body.lastElementChild, form = $("form", dlg), buttons = dlg.querySelectorAll(".dlg-acts button");
  const act = async (fn) => {
    buttons.forEach((b) => (b.disabled = true));
    try { await fn(new FormData(form)); dlg.close(); } catch (e) { $(".err", dlg).textContent = message(e); }
    buttons.forEach((b) => (b.disabled = false));
  };
  form.onsubmit = (e) => { e.preventDefault(); act(onSubmit); };
  $(".b-cancel", dlg).onclick = () => dlg.close();
  if (onDelete) {
    // 한 번 더 눌러야 삭제
    $(".b-del", dlg).onclick = (e) => {
      if (e.target.dataset.sure) return act(onDelete);
      e.target.dataset.sure = 1;
      e.target.textContent = "한 번 더 누르면 삭제돼요";
    };
  }
  dlg.onclose = () => dlg.remove();
  dlg.showModal();
  return dlg;
}

export function transactionDialog({ tx, categories, methods, onDone }) {
  const when = kst(tx?.approved_at).toISOString().slice(0, 16);
  dialog({
    title: tx ? "지출 수정" : "지출 추가",
    body: html`
      <label>사용처<input name="merchant" required maxlength="60" value="${tx?.merchant}" placeholder="예) 학생회관 식당"></label>
      <label>금액 (원)<input name="amount" type="number" inputmode="numeric" required min="1" max="100000000" step="1" value="${tx?.amount}"></label>
      <div class="two"><label>카테고리<select name="category_id">
        ${categories.map((c) => html`<option value="${c.id}" ${tx?.category_id === c.id && "selected"}>${c.name}</option>`)}
        <option value="" ${!tx?.category_id && "selected"}>나중에 분류</option></select></label>
      <label>결제수단<select name="payment_method_id"><option value="">현금 · 기타</option>
        ${methods.map((m) => html`<option value="${m.id}" ${tx?.payment_method_id === m.id && "selected"}>${m.institution_name} ${m.last4}</option>`)}</select></label></div>
      <div class="two"><label>일시<input name="when" type="datetime-local" required value="${when}"></label>
      <label>상태<select name="status"><option value="approved">승인 완료</option><option value="canceled" ${tx?.status === "canceled" && "selected"}>취소</option></select></label></div>
      <label>메모<input name="memo" maxlength="200" value="${tx?.memo}"></label>`,
    async onSubmit(f) {
      const merchant = f.get("merchant").trim();
      if (!merchant) throw fail("사용처를 입력해 주세요");
      const row = {
        merchant, amount: +f.get("amount"), status: f.get("status"), memo: f.get("memo").trim() || null,
        category_id: f.get("category_id") || null, payment_method_id: f.get("payment_method_id") || null,
        needs_review: !f.get("category_id"), approved_at: f.get("when").slice(0, 16) + ":00+09:00",
      };
      await q(tx ? db.from("transactions").update(row).eq("id", tx.id) : db.from("transactions").insert({ ...row, source: "manual" }));
      toast(tx ? "지출을 수정했어요" : "지출을 추가했어요");
      onDone();
    },
    onDelete: tx && (async () => {
      await q(db.from("transactions").delete().eq("id", tx.id));
      toast("지출을 삭제했어요");
      onDone();
    }),
  });
}

const PALETTE = ["#f2b8a0", "#c3aee8", "#f3d27a", "#a3d5e0", "#e8a7c4", "#b4c2d6"];
export function categoryDialog({ category, count = 0, onDone }) {
  dialog({
    title: category ? "카테고리 수정" : "카테고리 추가",
    body: html`<label>이름<input name="name" required maxlength="12" value="${category?.name}"></label>
      <label>구분<select name="kind"><option value="essential">필수 지출</option><option value="optional" ${category?.kind === "optional" && "selected"}>선택 지출</option></select></label>
      ${category && html`<p class="hint">삭제하면 이 카테고리의 지출은 '분류 확인 필요'로 바뀌어요.</p>`}`,
    async onSubmit(f) {
      const row = { name: f.get("name").trim(), kind: f.get("kind") };
      if (!row.name) throw fail("이름을 입력해 주세요");
      await q(category ? db.from("categories").update(row).eq("id", category.id)
        : db.from("categories").insert({ ...row, color: PALETTE[count % PALETTE.length], sort_order: count + 1 }));
      onDone();
    },
    onDelete: category && (async () => { await q(db.from("categories").delete().eq("id", category.id)); onDone(); }),
  });
}

export async function exportCsv(from, to, name) {
  const [rows, cats, methods] = await Promise.all([
    fetchAll(() => {
      let x = db.from("transactions").select().order("approved_at").order("id");
      if (from) x = x.gte("approved_at", at(from)).lt("approved_at", at(to));
      return x;
    }), getCategories(), getMethods(),
  ]);
  if (!rows.length) return toast("내보낼 지출이 없어요");
  // 엑셀이 =, +, -, @로 시작하는 값을 수식으로 실행하지 않게 막는다
  const cell = (v) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
  const lines = rows.map((t) => [
    kst(t.approved_at).toISOString().slice(0, 16).replace("T", " "), t.merchant, cats.find((c) => c.id === t.category_id)?.name ?? "미분류",
    methods.find((m) => m.id === t.payment_method_id)?.institution_name ?? "현금 · 기타", t.amount, statusOf(t)[0], t.memo]);
  const csv = "\ufeff" + [["일시", "사용처", "카테고리", "결제수단", "금액", "상태", "메모"], ...lines].map((r) => r.map(cell).join(",")).join("\r\n");
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- 페이지 시작: 로그인 확인 → 상단 프로필 → 데이터 로드 ----------
export async function signOut() {
  await db.auth.signOut({ scope: "local" });
  location.replace("login.html");
}

export async function start(load) {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.replace("login.html" + (authLinkError ? "#error_code=" + encodeURIComponent(authLinkError) : ""));
  if (recovering) return location.replace("login.html#type=recovery");
  const refresh = async () => {
    try {
      const [profile, unread] = await Promise.all([
        q(db.from("profiles").select().eq("id", session.user.id).maybeSingle()),
        db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
      ]);
      if (!profile) return signOut(); // 탈퇴한 계정의 남은 세션
      const name = profile.name || session.user.email.split("@")[0];
      if ($(".gnb-profile")) {
        $(".gnb-avatar").textContent = name[0];
        $(".gnb-name").textContent = name;
        $(".gnb-mail").textContent = session.user.email;
        $(".gnb-bell").classList.toggle("has-new", unread.count > 0);
      }
      await load({ user: session.user, profile, name, refresh });
      document.body.classList.remove("loading");
      window.kpMotion();
    } catch (e) {
      const text = message(e);
      if (!document.body.classList.contains("loading")) return toast(text);
      document.body.insertAdjacentHTML("beforeend", html`<div class="load-err" role="alert"><p>데이터를 불러오지 못했어요</p><button>다시 시도</button></div>`);
      $(".load-err button").onclick = () => location.reload();
    }
  };
  await refresh();
}

// 이전/다음 달 이동 버튼
export const monthNav = (m, cls, prev, next) => html`<button class="${cls}" data-go="${addMonth(m, -1)}" aria-label="이전 달"><img src="assets/${prev}.svg" alt=""></button>
  <span class="month-label">${monthLabel(m)}</span>
  <button class="${cls}" data-go="${addMonth(m, 1)}" aria-label="다음 달" ${m >= thisMonth() && "disabled"}><img src="assets/${next}.svg" alt=""></button>`;
export const bindMonthNav = (go) => document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => {
  history.replaceState(null, "", `?month=${b.dataset.go}`);
  go(b.dataset.go);
}));
