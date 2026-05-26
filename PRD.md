# SAD Phone Book 제품 요구사항 정의서 (Product Requirement Document - PRD)

본 문서는 Supabase와 Vercel을 연동하여 개발할 **웹 기반의 단순 전화번호 관리 시스템(Phone Book)**의 제품 요구사항을 정의합니다. 로그인이 없는 단순 CRUD 구조로 설계되었습니다.

---

## 1. 제품 개요 (Product Overview)
- **제품명**: SAD Phone Book (Supabase & Vercel 기반 전화번호부)
- **목적**: 회원가입 및 로그인 없이 웹 브라우저에서 연락처 정보를 신속하게 저장, 수정, 삭제, 조회할 수 있는 가볍고 직관적인 전화번호 관리 시스템
- **주요 인프라**:
  - **데이터베이스 (DB)**: **Supabase** (PostgreSQL 호스팅 및 실시간 API 제공)
  - **웹 호스팅/서버**: **Vercel** (서버리스 환경 및 프론트엔드 배포 자동화)

---

## 2. 사용자 시나리오 (User Scenario)
- **시나리오**:
  1. 사용자가 웹 브라우저를 통해 Vercel에 배포된 전화번호부 사이트에 접속한다.
  2. 첫 화면에서 현재 저장된 모든 전화번호 목록을 확인한다.
  3. `[새 연락처 추가]` 버튼을 통해 이름, 전화번호, 이메일, 그룹(가족/친구/직장 등) 정보를 입력하여 저장한다 (DB에 즉시 반영).
  4. 목록에서 수정하고자 하는 연락처를 선택하여 정보를 변경하거나, 불필요한 연락처를 삭제한다.

---

## 3. 기능 사양 (Functional Specifications)

### 3.1. 연락처 CRUD (핵심 기능)
- **[F-01] 연락처 조회 (Read)**
  - 등록된 모든 연락처를 가나다순으로 자동 정렬하여 리스트로 출력.
  - 검색창을 통해 이름 또는 전화번호의 일부 입력 시 실시간 필터링 조회.
- **[F-02] 연락처 등록 (Create)**
  - 입력 필드: 이름(필수), 전화번호(필수), 이메일(선택), 그룹(선택).
  - 저장 시 Supabase DB의 `contacts` 테이블에 즉시 삽입.
- **[F-03] 연락처 수정 (Update)**
  - 목록에서 선택된 연락처의 정보를 수정할 수 있는 모달 또는 폼 제공.
  - 수정 완료 시 Supabase DB에 업데이트 반영 후 리스트 갱신.
- **[F-04] 연락처 삭제 (Delete)**
  - 연락처 카드 혹은 리스트 우측의 `[삭제]` 버튼을 통해 데이터 제거.
  - 실수 방지를 위한 삭제 재확인(Confirm) 모달/팝업 호출 후 DB에서 최종 삭제.

---

## 4. 데이터베이스 및 기술 사양 (Database & Technical Specs)

### 4.1. Supabase 데이터베이스 설계 (`contacts` 테이블)

| 컬럼명 | 데이터 타입 | 제약 조건 | 설명 |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` (또는 `uuid`) | Primary Key, Generated Always | 각 연락처의 고유 식별자 |
| `name` | `text` | Not Null | 연락처 소유자 이름 |
| `phone` | `text` | Not Null | 전화번호 (중복 방지 유효성 검사 적용 가능) |
| `email` | `text` | Nullable | 이메일 주소 |
| `group_name`| `text` | Nullable | 연락처 그룹 (예: 가족, 친구, 직장, 미지정 등) |
| `created_at`| `timestamptz` | Default: `now()` | 생성 일시 |

> [!IMPORTANT]
> **로그인 및 RLS(Row Level Security) 설정**:
> 로그인이 필요하지 않은 공용 주소록 형식이므로, Supabase의 `contacts` 테이블에 대한 Row Level Security(RLS)를 비활성화하거나, 익명 사용자(`anon` role)가 모든 CRUD 권한(Select, Insert, Update, Delete)을 갖도록 Policy를 설정해야 합니다.

### 4.2. 기술 스택 (Tech Stack)
- **Frontend**: HTML5, Vanilla JavaScript, CSS3 (또는 Vite + React를 활용한 단일 페이지 애플리케이션)
- **Backend & DB**: Supabase JS Client (`@supabase/supabase-js`)
- **Hosting**: Vercel

---

## 5. UI/UX 디자인 가이드라인 (UI/UX Design Guidelines)

- **레이아웃**: 
  - 화면 중앙에 전화번호부 목록이 표시되는 깔끔하고 집중도 높은 **대시보드형 1페이지 레이아웃**.
  - 모바일에서도 한 손으로 편하게 터치하여 다룰 수 있는 반응형 그리드/리스트 뷰.
- **스타일**:
  - 현대적이고 세련된 테마 (Harmonious Indigo/Slate 계열 색상 사용).
  - 마이크로 인터랙션: 호버(Hover) 효과, 입력창 포커스 효과, 부드러운 버튼 트랜지션.

---

## 6. 성공 지표 및 검증 계획 (Key Metrics & Validation)
- **기능 작동 검증**:
  - 웹 화면에서 입력한 데이터가 Supabase 대시보드 테이블 뷰에 실시간으로 반영되는지 확인.
  - 수정 및 삭제 동작 시 에러 없이 DB에 데이터 갱신/삭제가 일어나는지 확인.
  - Vercel 배포 후 도메인 접속 시 동작 여부 확인.
