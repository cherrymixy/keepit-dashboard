// 실행: node --test supabase/functions/classify/places.test.mjs
import test from "node:test";
import assert from "node:assert";
import { categoryOf, slotOf } from "./places.js";

const place = (place_name, category_group_code, category_name = "") => ({ place_name, category_group_code, category_name });

test("업종으로 분류", () => {
  assert.equal(slotOf("스타벅스 강남점", [place("스타벅스 강남점", "CE7")]), "cafe");
  assert.equal(slotOf("gs25 역삼점", [place("GS25 역삼점", "CS2")]), "meal");
  assert.equal(slotOf("호미화방", [place("호미화방 본점", "", "가정,생활 > 문구,사무용품 > 화방")]), "major");
});
test("지점명이 달라도 브랜드가 같으면 분류", () => {
  assert.equal(slotOf("올리브영 강남", [place("올리브영 역삼점", "", "가정,생활 > 드럭스토어 > 올리브영")]), "bag");
  assert.equal(slotOf("이마트 성수점", [place("이마트24 트렌드랩성수점", "CS2", "가정,생활 > 편의점 > 이마트24")]), undefined);
});
test("이름이 다르거나 모르는 업종이면 남겨 둔다", () => {
  assert.equal(slotOf("쿠팡", [place("행복식당", "FD6")]), undefined);
  assert.equal(slotOf("서울병원", [place("서울병원", "HP8")]), undefined);
  assert.equal(slotOf("없음", []), undefined);
});
test("사용자 카테고리 연결", () => {
  const mine = [{ id: 1, name: "밥", icon: "meal" }, { id: 2, name: "전공", icon: null }];
  assert.equal(categoryOf("meal", mine).id, 1);
  assert.equal(categoryOf("major", mine).id, 2);
  assert.equal(categoryOf("cafe", mine), undefined);
});
