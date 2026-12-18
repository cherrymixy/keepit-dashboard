<img src="docs/cover.png" alt="Keep(it) — 이번 달 얼마 썼는지 한눈에. 개인 소비 관리 대시보드 웹 서비스" width="100%" />

<div align="center">

# Keep(it) Dashboard

**이번 달 얼마 썼는지, 한눈에.**
예산·카테고리·결제수단을 한 화면에 모은 개인 소비 관리 대시보드

[![Live](https://img.shields.io/badge/Live-keepit--xi.vercel.app-7fa3d4?style=for-the-badge&logo=vercel&logoColor=white)](https://keepit-xi.vercel.app)

![HTML](https://img.shields.io/badge/HTML·CSS·JS-1d2433?style=flat-square&logo=html5&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-1d2433?style=flat-square&logo=supabase&logoColor=3FCF8E)
![Vercel](https://img.shields.io/badge/Vercel-1d2433?style=flat-square&logo=vercel&logoColor=white)

<br />

<img src="docs/screenshot.png" alt="Keep(it) 대시보드 화면" width="900" />

</div>

<br />

## 화면 구성

| 화면 | 내용 |
| --- | --- |
| **로그인** | 이메일·비밀번호 로그인, 회원가입, 비밀번호 재설정 |
| **대시보드** | 이번 달 지출과 예산, 카테고리 비중, 월별 지출, 요일별 패턴, 최근 지출 |
| **지출 내역** | 검색·필터, 직접 추가, 자동 분류, 내보내기 |
| **예산 관리 · 리포트** | 월 예산 설정과 월별 지출 분석 |
| **결제수단** | 카드사 연결과 동기화, 직접 등록 |
| **알림 · 검색 · 마이페이지** | 예산 알림, 지출 검색, 카테고리와 계정 관리 |

## 연결한 API

- **Supabase** — 로그인, 데이터베이스(RLS), Edge Functions
- **CODEF 샌드박스** — 카드 연결. 데모용이라 가상 카드와 예시 지출이 들어옵니다
- **카카오 로컬** — 사용처 이름으로 업종을 찾아 미분류 지출을 자동 분류

## 마이크로 인터랙션

라이브러리 없이 CSS 애니메이션과 `IntersectionObserver`로 구현했습니다.

- **등장** — 히어로 문구와 카드가 순서대로 떠오르고, 예산 막대가 0%부터 차오릅니다
- **스크롤 트리거** — 도넛 차트와 월별 막대는 화면에 들어올 때 재생됩니다
- **카운트업** — 히어로의 총 지출 금액이 0원부터 올라갑니다
- **hover** — 카드 떠오름, 도넛 조각 강조, 막대 하이라이트, 히트맵 점 확대, 표 행 하이라이트
- **피드백** — 버튼 눌림 효과, 키보드 포커스 링, 검색창 포커스 테두리
- 운영체제의 **동작 줄이기**(`prefers-reduced-motion`) 설정을 따릅니다

## 시작하기

빌드 과정이 없는 정적 사이트입니다.

```bash
npm run dev      # http://127.0.0.1:5173/index.html
node --test supabase/functions/card-link/approvals.test.mjs supabase/functions/classify/places.test.mjs
```

자동 분류에는 Supabase Edge Function Secrets에 `KAKAO_REST_API_KEY`가 필요합니다.

## 폴더 구조

```
*.html                   # 화면별 페이지
common.css / common.js   # 공통 스타일, 내비게이션, 화면 전환
db.js                    # Supabase 연결과 공통 UI
supabase/migrations/     # DB 스키마
supabase/functions/      # card-link(CODEF), classify(카카오 로컬)
```

> 레이아웃은 1440px 데스크톱 기준입니다.
