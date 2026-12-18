// 카카오 장소 → 키핏 카테고리(아이콘 기준, '전공'은 이름 기준)
const GROUPS = { FD6: "meal", CS2: "meal", CE7: "cafe", SW8: "bus", OL7: "bus", MT1: "bag" };
const NAMES = [[/문구|화방|미술|인쇄|출력|복사/, "major"], [/교통|철도|버스/, "bus"], [/패션|의류|화장품|드럭스토어|생활용품점/, "bag"]];
const plain = (s) => s.replace(/\s/g, "").toLowerCase();

// 이름이 맞거나 브랜드(업종의 마지막 단계, 예: '드럭스토어 > 올리브영')로 시작하는 장소만 믿는다. 엉뚱한 검색 결과로 분류하느니 남겨 둔다
export function slotOf(merchant, places) {
  const name = plain(merchant);
  const place = places.find((p) => plain(p.place_name).includes(name)) ?? places.find((p) => name.startsWith(plain(p.category_name.split(" > ").at(-1) || "-")));
  return place && (NAMES.find(([re]) => re.test(place.category_name))?.[1] ?? GROUPS[place.category_group_code]);
}

export const categoryOf = (slot, categories) => slot && categories.find((c) => (slot === "major" ? c.name === "전공" : c.icon === slot));
