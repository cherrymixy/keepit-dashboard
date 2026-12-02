<img src="docs/cover.png" alt="Keep(it) — 이번 달 얼마 썼는지 한눈에. 개인 소비 관리 대시보드 웹 서비스" width="100%" />

<div align="center">

# Keep(it) Dashboard

**이번 달 얼마 썼는지, 한눈에.**
예산·카테고리·결제수단을 한 화면에 모은 개인 소비 관리 대시보드

[![Live](https://img.shields.io/badge/Live-keepit--xi.vercel.app-7fa3d4?style=for-the-badge&logo=vercel&logoColor=white)](https://keepit-xi.vercel.app)

![React](https://img.shields.io/badge/React_19-1d2433?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_7-1d2433?style=flat-square&logo=vite&logoColor=FFD62E)
![CSS Modules](https://img.shields.io/badge/CSS_Modules-1d2433?style=flat-square&logo=cssmodules&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-1d2433?style=flat-square&logo=vercel&logoColor=white)

<br />

<img src="docs/screenshot.png" alt="Keep(it) 대시보드 화면" width="900" />

</div>

<br />

## 화면 구성

| 영역 | 내용 |
| --- | --- |
| **히어로** | 이번 달 총 지출 요약, 월 예산 사용률 막대, 남은 금액·기간·하루 권장 지출, 지난달 대비 |
| **카테고리 비중** | 식비·쇼핑·교통·카페 도넛 차트와 금액 범례 |
| **카테고리 예산 카드** | 카테고리별 사용 금액, 사용률, 남은 예산 |
| **월별 지출** | 최근 6개월 필수/선택 지출 누적 막대와 예산선 |
| **요일별 지출 패턴** | 카테고리 × 요일 히트맵 (4단계) |
| **내 결제수단** | 연동된 카드·페이 목록과 동기화 상태 |
| **최근 지출** | 사용처 검색, 결제 상태(승인 완료 / 분류 확인 필요 / 승인 취소) 표 |

## 마이크로 인터랙션

라이브러리 없이 CSS 애니메이션과 `IntersectionObserver`로 구현했습니다.

- **등장** — 히어로 문구와 카드가 순서대로 떠오르고, 예산 막대가 0%부터 차오릅니다
- **스크롤 트리거** — 도넛 차트와 월별 막대는 화면에 들어올 때 재생됩니다
- **카운트업** — 히어로의 총 지출 금액이 0원부터 올라갑니다
- **hover** — 카드 떠오름, 도넛 조각 강조, 막대 하이라이트, 히트맵 점 확대, 표 행 하이라이트
- **피드백** — 버튼 눌림 효과, 키보드 포커스 링, 검색창 포커스 테두리
- 운영체제의 **동작 줄이기**(`prefers-reduced-motion`) 설정을 따릅니다

## 시작하기

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ 로 빌드
```

## 폴더 구조

```
src/
├── App.jsx              # 페이지 레이아웃 (히어로 배경 + 콘텐츠)
├── index.css            # 디자인 토큰, 공통 인터랙션
├── useInView.js         # 화면 진입 감지 훅
├── utils.js             # 금액 포맷 (won)
├── data/mock.js         # 화면에 쓰는 목업 데이터
└── components/
    ├── Gnb / Hero / BudgetBar
    ├── Bento            # 카드 그리드
    ├── CategoryShare / CategoryCards / MonthlySpending
    ├── WeekdayPattern / PaymentMethods / RecentSpending
    └── CountUp          # 숫자 카운트업
```

> 모든 데이터는 `src/data/mock.js`의 목업 데이터입니다. 레이아웃은 1440px 데스크톱 기준입니다.
