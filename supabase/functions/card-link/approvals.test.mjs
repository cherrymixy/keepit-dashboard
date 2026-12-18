// 실행: node --test supabase/functions/card-link/approvals.test.mjs
import test from "node:test";
import assert from "node:assert";
import { classify, sampleApprovals, toRow } from "./approvals.js";

const now = Date.parse("2026-12-18T13:00:00+09:00");

test("같은 카드는 다시 만들어도 같은 내역, 나중 동기화는 뒤에만 추가", () => {
  const a = sampleApprovals("card", now), later = sampleApprovals("card", now + 3 * 864e5);
  assert.deepEqual(a, sampleApprovals("card", now));
  const ids = new Set(later.map((x) => x.resApprovalNo));
  assert.ok(a.every((x) => ids.has(x.resApprovalNo)) && later.length > a.length);
  assert.equal(new Set(a.map((x) => x.resApprovalNo)).size, a.length);
});

test("지난달 1일부터 현재까지만, 미래 없음", () => {
  for (const id of ["a", "b", "c"]) {
    const rows = sampleApprovals(id, now).map((a) => toRow(a, { paymentMethodId: id, categories: [] }));
    assert.ok(rows.every((r) => Date.parse(r.approved_at) <= now && Date.parse(r.approved_at) >= Date.parse("2026-11-01T00:00:00+09:00")));
    assert.ok(rows.every((r) => Number.isInteger(r.amount) && r.amount > 0));
  }
});

test("한 달 지출이 대학생 수준", () => {
  for (const id of ["a", "b", "c", "d", "e"]) {
    const nov = sampleApprovals(id, now).filter((a) => a.resUsedDate.startsWith("202611") && a.resCancelYN === "0").reduce((s, a) => s + +a.resUsedAmount, 0);
    assert.ok(nov > 200000 && nov < 800000, String(nov));
  }
});

test("자동 분류", () => {
  assert.equal(classify("디자인관 출력실"), "major");
  assert.equal(classify("쿠팡"), undefined);
  const base = { resUsedDate: "20261201", resUsedTime: "000500", resMemberStoreName: "대학 화방", resUsedAmount: "9000", resCancelYN: "1", resApprovalNo: "1" };
  const row = toRow(base, { paymentMethodId: "p", categories: [{ id: "m", name: "전공" }] });
  assert.deepEqual([row.category_id, row.needs_review, row.status, row.approved_at], ["m", false, "canceled", "2026-12-01T00:05:00+09:00"]);
});
