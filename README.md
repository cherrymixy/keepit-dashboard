<img src="docs/cover.png" alt="Keep(it) — 이번 달 얼마 썼는지 한눈에. 개인 소비 관리 대시보드 웹 서비스" width="100%" />

<div align="center">

# Keep(it)

**이번 달 용돈, 어디에 썼는지 한눈에.**<br />
카드를 연결하면 지출이 모이고, 예산까지 알아서 챙겨 주는 대학생 소비 관리 서비스

[![Live](https://img.shields.io/badge/키핏_써보기-keepit--xi.vercel.app-7fa3d4?style=for-the-badge&logo=vercel&logoColor=white)](https://keepit-xi.vercel.app)

![JavaScript](https://img.shields.io/badge/Vanilla_JS-1d2433?style=flat-square&logo=javascript&logoColor=F7DF1E)
![Supabase](https://img.shields.io/badge/Supabase-1d2433?style=flat-square&logo=supabase&logoColor=3FCF8E)
![Kakao](https://img.shields.io/badge/Kakao_Local-1d2433?style=flat-square&logo=kakao&logoColor=FFCD00)
![CODEF](https://img.shields.io/badge/CODEF_Sandbox-1d2433?style=flat-square)
![Vercel](https://img.shields.io/badge/Vercel-1d2433?style=flat-square&logo=vercel&logoColor=white)

<br />

<img src="docs/screenshot.png" alt="키핏 대시보드. 이번 달 지출, 예산 사용률, 카테고리 비중, 최근 지출을 한 화면에 보여 준다" width="900" />

</div>

<br />

> [!NOTE]
> **데모 버전입니다.** 카드를 연결하면 실제 결제 내역 대신 가상 카드와 디자인과 대학생 기준의 예시 지출이 들어옵니다.

## 이런 걸 할 수 있어요

- **카드 연결** — 카드사를 고르면 최근 두 달 지출이 한 번에 들어옵니다
- **자동 분류** — 미분류 지출은 사용처 이름으로 업종을 찾아 카테고리를 채웁니다
- **예산 관리** — 카테고리별 예산과 남은 기간에 맞춘 하루 권장 지출을 보여 줍니다
- **리포트** — 지난달 같은 기간, 같은 학교 평균과 비교하고 PDF로 저장합니다
- **알림** — 예산을 많이 썼거나 분류가 필요한 지출이 생기면 알려 줍니다

## 화면

<table>
  <tr>
    <td width="50%"><img src="docs/link.png" alt="결제수단 추가 팝업에서 카드사를 고르는 화면" /><br /><b>결제수단</b> · 카드사를 골라 연결</td>
    <td width="50%"><img src="docs/expenses.png" alt="12월 지출 57건을 카테고리별로 나눠 보는 지출 내역 화면" /><br /><b>지출 내역</b> · 검색, 자동 분류, 내보내기</td>
  </tr>
  <tr>
    <td><img src="docs/budget.png" alt="카테고리별 예산과 사용률을 보여 주는 예산 관리 화면" /><br /><b>예산 관리</b> · 남은 금액과 하루 권장 지출</td>
    <td><img src="docs/report.png" alt="지난달과 카테고리별 지출을 비교하는 리포트 화면" /><br /><b>리포트</b> · 지난달, 같은 학교 평균과 비교</td>
  </tr>
</table>

## 어떻게 동작하나요

```mermaid
flowchart LR
  A["브라우저<br/>HTML · CSS · JS"] -->|로그인 · 조회 · 저장| B[("Supabase<br/>Auth · Postgres")]
  A -->|카드 연결 · 동기화| C["Edge Function<br/>card-link"]
  A -->|자동 분류| D["Edge Function<br/>classify"]
  C --> E["CODEF 샌드박스<br/>카드 목록"]
  D --> F["카카오 로컬<br/>업종 검색"]
  C --> B
  D --> B
```

| API | 쓰는 곳 | 참고 |
| --- | --- | --- |
| **Supabase** | 로그인, 데이터베이스, 서버 함수 | 모든 테이블에 RLS를 걸어 본인 데이터만 읽고 씁니다 |
| **CODEF 샌드박스** | 카드사 연결, 카드 목록 | 샌드박스는 승인내역을 가려서 보내므로 지출은 예시 데이터로 채웁니다 |
| **카카오 로컬** | 사용처 → 업종 → 카테고리 | 사용처 이름만 보내고, 확실하지 않으면 미분류로 남깁니다 |

카카오 API 키는 브라우저에 내려보내지 않고 Edge Function Secrets에 보관합니다.

## 마이크로 인터랙션

애니메이션 라이브러리 없이 CSS와 `IntersectionObserver`로 만들었습니다.

- **카운트업** — 총 지출 금액이 0원부터 올라갑니다
- **스크롤 트리거** — 도넛 차트와 월별 막대는 화면에 들어올 때 재생됩니다
- **화면 전환** — 페이지를 옮길 때 자연스럽게 사라지고 나타납니다
- **동작 줄이기** — 운영체제의 `prefers-reduced-motion` 설정을 따릅니다

## 시작하기

패키지 설치나 빌드 과정이 없습니다. Node.js와 Python 3만 있으면 바로 실행됩니다.

```bash
git clone https://github.com/cherrymixy/keepit-dashboard.git
cd keepit-dashboard
npm run dev      # http://127.0.0.1:5173/index.html
```

<details>
<summary><b>내 Supabase 프로젝트로 바꾸기</b></summary>

<br />

1. `supabase/migrations/`의 SQL을 파일 이름 순서대로 적용합니다
2. `db.js`의 프로젝트 URL과 publishable key를 내 것으로 바꿉니다
3. `supabase/functions/`의 `card-link`, `classify`를 배포합니다
4. Edge Function Secrets에 `KAKAO_REST_API_KEY`를 등록합니다

</details>

<details>
<summary><b>테스트</b></summary>

<br />

```bash
node --test supabase/functions/card-link/approvals.test.mjs supabase/functions/classify/places.test.mjs
```

</details>

## 폴더 구조

```
├── *.html                  # 화면별 페이지
├── common.css · common.js  # 공통 스타일, 내비게이션, 화면 전환
├── db.js                   # Supabase 연결, 공통 UI
├── assets/                 # 아이콘
├── docs/                   # README 이미지
└── supabase/
    ├── migrations/         # DB 스키마, RLS, 알림
    └── functions/          # card-link(CODEF), classify(카카오 로컬)
```

<sub>레이아웃은 1440px 데스크톱 기준입니다.</sub>
