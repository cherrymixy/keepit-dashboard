// CODEF 승인내역 → transactions 행 변환 + 샌드박스용 예시 승인내역

// 사용처 이름으로 분류. 없으면 '분류 확인 필요'
const RULES = [
  [/출력|인쇄|화방|문구|어도비|adobe/i, "major"],
  [/티머니|버스|지하철|코레일|택시/, "bus"],
  [/커피|카페|스타벅스|투썸/, "cafe"],
  [/식당|배달|GS25|CU |김밥|분식|떡볶이/, "meal"],
  [/무신사|올리브영|다이소/, "bag"],
];
export const classify = (merchant) => RULES.find(([re]) => re.test(merchant))?.[1];

export function toRow(a, { paymentMethodId, categories }) {
  const slot = classify(a.resMemberStoreName);
  const category = slot && categories.find((c) => (slot === "major" ? c.name === "전공" : c.icon === slot));
  const d = a.resUsedDate, t = a.resUsedTime;
  return {
    payment_method_id: paymentMethodId,
    category_id: category?.id ?? null,
    needs_review: !category,
    merchant: a.resMemberStoreName,
    amount: Number(a.resUsedAmount),
    status: a.resCancelYN === "0" ? "approved" : "canceled",
    approved_at: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4)}+09:00`,
    source: "sync",
    external_id: a.resApprovalNo,
  };
}

// [사용처들, 최소 금액, 최대 금액, 시각, 평일 확률, 주말 확률]
const HABITS = [
  [["티머니"], 1550, 1550, 8, .85, .2],
  [["학생회관 식당"], 5000, 6500, 12, .65, 0],
  [["메가커피 대학가점", "스타벅스 대학가점", "카페 온도"], 2000, 6300, 14, .4, .55],
  [["디자인관 출력실", "한빛 인쇄소"], 2500, 12000, 16, .24, .05],
  [["알파문구", "대학 화방"], 4000, 28000, 17, .1, .05],
  [["티머니"], 1550, 1550, 18, .8, .2],
  [["GS25 대학가점", "청춘 분식"], 2800, 8500, 19, .3, .3],
  [["배달의민족"], 14000, 23000, 20, .06, .35],
  [["무신사", "올리브영 대학가점", "다이소"], 5000, 42000, 21, .04, .2],
  [["쿠팡"], 8000, 24000, 22, .03, .08],
];

// 같은 카드·같은 날짜면 항상 같은 결과 → 다시 동기화해도 중복되지 않는다
function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 지난달 1일부터 지금까지 (한국 시간)
export function sampleApprovals(cardId, now = Date.now()) {
  const kst = new Date(now + 9 * 3600e3), stamp = kst.toISOString().replace(/\D/g, "").slice(0, 14), list = [];
  for (let d = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - 1, 1); d <= kst.getTime(); d += 864e5) {
    const day = new Date(d), date = day.toISOString().slice(0, 10).replaceAll("-", ""), weekend = [0, 6].includes(day.getUTCDay()), r = random(cardId + date);
    const add = (n, name, amount, hour, cancel) => {
      const time = `${String(hour).padStart(2, "0")}${String(Math.floor(r() * 60)).padStart(2, "0")}00`;
      if (date + time <= stamp) list.push({ resUsedDate: date, resUsedTime: time, resMemberStoreName: name, resUsedAmount: String(amount), resCancelYN: cancel ? "1" : "0", resApprovalNo: `sample-${date}-${n}` });
    };
    HABITS.forEach(([names, min, max, hour, weekday, holiday], n) => {
      if (r() >= (weekend ? holiday : weekday)) return;
      add(n, names[Math.floor(r() * names.length)], min === max ? min : Math.round((min + r() * (max - min)) / 100) * 100, hour, hour === 21 && r() < .15);
    });
    if (day.getUTCDate() === 5) add("sub", "어도비 크리에이티브 클라우드", 24000, 9);
  }
  return list;
}
