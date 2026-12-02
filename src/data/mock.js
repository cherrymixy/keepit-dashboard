// 화면에 표시되는 모든 가짜 데이터
export const user = {
  name: '전승아',
  initial: '승',
  nickname: '승아',
  email: 'seunga@keepit.app',
}

export const menus = [
  { label: '대시보드', active: true },
  { label: '지출 내역' },
  { label: '예산 관리' },
  { label: '결제수단 연동' },
]

export const today = {
  dateLabel: '11월 28일 토요일',
  syncLabel: '5분 전 동기화',
}

export const month = {
  label: '2026년 11월',
  short: '11월',
}

export const budget = {
  spent: 437000,
  total: 600000,
}

export const budgetSummary = {
  remaining: 163000,
  daysLeft: 3,
  dailyRecommended: 54300,
  vsLastMonth: { percent: 8, label: '덜 쓰는 중' },
}

// 도넛 순서(시계 방향) 그대로
export const categoryShare = {
  total: 437000,
  items: [
    { id: 'food', name: '식비', amount: 198400, percent: 45 },
    { id: 'shopping', name: '쇼핑', amount: 124500, percent: 29 },
    { id: 'transport', name: '교통', amount: 62800, percent: 14 },
    { id: 'cafe', name: '카페', amount: 51300, percent: 12 },
  ],
}

// 카테고리 카드 (2x2, 화면 순서)
export const categoryBudgets = [
  { id: 'food', name: '식비', spent: 198400, usedPercent: 79, remaining: 51600, highlighted: true },
  { id: 'cafe', name: '카페', spent: 51300, usedPercent: 73, remaining: 18700 },
  { id: 'transport', name: '교통', spent: 62800, usedPercent: 79, remaining: 17200 },
  { id: 'shopping', name: '쇼핑', spent: 124500, usedPercent: 62, remaining: 75500 },
]

// 월별 지출 (원). essential = 식비+교통, optional = 카페+쇼핑
export const monthlySpending = {
  budget: 600000,
  axisMax: 600000,
  axisStep: 200000,
  months: [
    { label: '6월', essential: 268000, optional: 200500 },
    { label: '7월', essential: 281000, optional: 242500 },
    { label: '8월', essential: 255000, optional: 287500 },
    { label: '9월', essential: 290000, optional: 214500 },
    { label: '10월', essential: 298000, optional: 235500 },
    { label: '11월', essential: 261200, optional: 162300, current: true },
  ],
}

// 요일별 패턴: level 0 없음 / 1 1만 원 미만 / 2 1~3만 원 / 3 3만 원 이상 (월~일)
export const weekdayPattern = {
  periodLabel: '최근 4주',
  insight: '주말 카페 지출이 평일보다 많아요',
  days: ['월', '화', '수', '목', '금', '토', '일'],
  rows: [
    { name: '식비', levels: [2, 1, 2, 1, 3, 2, 2] },
    { name: '카페', levels: [1, 1, 0, 1, 1, 2, 3] },
    { name: '교통', levels: [1, 1, 1, 1, 1, 0, 0] },
    { name: '쇼핑', levels: [0, 0, 3, 0, 0, 3, 1] },
  ],
}

export const paymentMethods = {
  syncLabel: '마지막 동기화 5분 전',
  cards: [
    { id: 'shinhan', name: '신한카드 Deep Dream', masked: '**** 6782', type: '체크', theme: 'dark' },
    { id: 'kakaopay', name: '카카오페이 머니', masked: '**** 4356', type: '간편결제', theme: 'blue' },
  ],
}

// 상태: done 승인 완료 / check 분류 확인 필요 / canceled 승인 취소
export const recentSpending = {
  monthCount: 214,
  shownCount: 8,
  rows: [
    { id: 1, merchant: '스타벅스 세종조치원점', category: 'cafe', categoryName: '카페', method: '신한카드', amount: 6100, status: 'done', datetime: '11.28 14:12' },
    { id: 2, merchant: '학생회관 식당', category: 'food', categoryName: '식비', method: '카카오페이', amount: 5500, status: 'done', datetime: '11.28 12:40' },
    { id: 3, merchant: 'GS25 세종조치원점', category: 'food', categoryName: '식비', method: '신한카드', amount: 3200, status: 'done', datetime: '11.28 09:10' },
    { id: 4, merchant: '무신사', category: 'shopping', categoryName: '쇼핑', method: '신한카드', amount: 39800, status: 'done', datetime: '11.27 21:05' },
    { id: 5, merchant: '배달의민족', category: 'food', categoryName: '식비', method: '신한카드', amount: 23000, status: 'done', datetime: '11.27 19:30' },
    { id: 6, merchant: '쿠팡', category: 'shopping', categoryName: '쇼핑', method: '카카오페이', amount: 18900, status: 'check', datetime: '11.27 11:02' },
    { id: 7, merchant: '티머니', category: 'transport', categoryName: '교통', method: '신한카드', amount: 1550, status: 'done', datetime: '11.27 08:31' },
    { id: 8, merchant: '올리브영 조치원점', category: 'shopping', categoryName: '쇼핑', method: '신한카드', amount: 15000, status: 'canceled', datetime: '11.26 20:14' },
    { id: 9, merchant: '올리브영 조치원점', category: 'shopping', categoryName: '쇼핑', method: '신한카드', amount: 15000, status: 'done', datetime: '11.27 20:12' },
  ],
}
