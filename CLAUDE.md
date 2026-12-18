# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

sj-lab 저장소를 넘나드는 작업의 총괄 기준 저장소는 `C:\developer\workspace\sj-lab` 입니다.
전체 구조·API 계약은 그 저장소의 `docs/system-architecture.md`, 로컬 포트·기동 순서는
`docs/dev-environment.md` 를 따릅니다.

## 이 사이트의 역할

SJ-LAB 플랫폼 **관리자 페이지**입니다. React 18 + Webpack 5 + Babel 구성으로
`sj-lab-estate-web` · `sj-lab-openapi-web` 과 같은 스펙을 따릅니다.
운영은 `sj-lab.co.kr/admin/`, 로컬은 `http://localhost:4300` 입니다.

데이터는 `sj-lab-admin`(Spring Boot) 의 `/admin/**` 를 호출해 받습니다.

## 명령어

```powershell
npm start        # webpack-dev-server (포트 4300, /admin -> localhost:8100 프록시)
npm run build    # production 번들 생성 (build/)
```

백엔드(`sj-lab-admin`)를 게이트웨이 없이 직접 가리킬 때는 `ADMIN_PROXY_TARGET=http://localhost:8130 npm start` 를 씁니다.

## 반드시 지킬 것

- **구성은 `sj-lab-estate-web` 과 같게 유지합니다.** 라우터 없음, CSS 파일 없음, 스타일은 파일 하단의 인라인 `xxxStyle` 객체 + `src/theme.js` 토큰.
- **색은 `src/theme.js` 에서만 가져옵니다.** 시설물 · API 센터 · SJ 임장 노트의 공통 딥 네이비(`#0b1424 → #142440 → #1b3159`)를 바탕으로 하고, 허브 '관리' 그룹의 딥 인디고(`#4f46e5` · `#a5b4fc`)를 시그니처 포인트로 씁니다.
- **인라인 스타일에서 `border` 와 `borderColor` 를 섞지 말 것.** 덮어쓸 때는 항상 `border` 한 줄로 씁니다.
- **차트는 외부 라이브러리를 쓰지 않습니다.** `OpenApiPanel.js` 의 일별 호출량 차트는 `ResizeObserver` 기반 인라인 SVG(1=1px)입니다.
- **배포 확인 표식 `<meta name="sj-lab-site" content="admin" />` 를 지우지 말 것** (`public/index.html`). Jenkins 잡과 `scripts/check-prod-sites.ps1` 이 이 줄로 배포 성공을 판별합니다.
- **로그인 게이트는 `public/index.html` 인라인 스크립트**입니다. 허브·지도·API 센터·임장 노트와 같은 코드이므로 한쪽을 고치면 나머지도 함께 고칩니다.
- **모바일 + 데스크톱 대응(경계 760px, `src/useIsPhone.js`)**: 360 · 390 · 430 · 768 · 1500 폭에서 가로 넘침(`scrollWidth > clientWidth`) 0건, 콘솔 오류 0건을 확인합니다.

## README 유지 규칙

기능·화면·환경 설정이 바뀌면 같은 작업에서 `README.md` 도 함께 갱신합니다.

## 둘러보기 모드 (2026-12-18)

- 관리자가 아닌 로그인 계정은 `GET /admin/me` 가 `view_mode: "tour"` 로 답하고, 화면은 403 대신 대시보드를 열고 `TourBanner` 띠를 붙인다. 헤더에는 `둘러보기` 표시가 붙는다.
- **가리는 일은 서버(`sj-lab-admin` 의 `TourMasker`)가 한다.** 화면에서 따로 가리지 말 것 — 화면만 가리면 API 를 직접 부를 때 원본이 나간다. 화면은 서버가 준 값(`회원 01` · `(가림)` · 포트 없는 인스턴스)을 그대로 그리기만 한다.
- 새로 고침 버튼은 그대로 두지만 둘러보기에서는 서버가 캐시를 준다(안내 띠에 적어 둠).

## 접속 기록 (2026-12-18)

로그인 확인 코드가 사이트를 열 때 한 번 `sj-lab-admin` 의 `POST /admin/visits` 로 알린다(관리자 페이지 "접속 현황" 탭).
보내는 것은 사이트 이름(`site`) · 주소 경로 · 폰 여부뿐이고, 결과와 상관없이 화면에는 영향이 없다.

- **같은 코드가 다섯 사이트(허브 · 지도 · 임장 노트 · API 센터 · 관리자)에 있다.** 보내는 `site` 값과 로컬 주소만 다르다 — 한쪽을 고치면 나머지도 고칠 것.
- **`DOMContentLoaded` 뒤에 보낸다.** 이 코드는 `<meta name="viewport">` 보다 먼저 돌아, 그 시점에는 폰도 폭을 980px 로 봐서 폰 여부가 늘 거짓이었다(2026-12-18 실측).
- 경로에는 쿼리 · 해시를 싣지 않는다(해시에 출입증이 실려 오는 순간이 있다). 서버도 한 번 더 잘라 낸다.
- 이 사이트에는 **"접속 현황" 탭(`VisitsPanel.js`)** 이 있고 `GET /admin/visits?days=` 를 읽는다. `identity_ready` 면 "누가 들어왔나"(`people`, 아이디 + IP 묶음) · "최근 접속"(`recent`, 접어 둠) 표가 뜨고, `mine` 인 줄에 "내 IP" 를 붙여 "내 IP 빼고" 로 거를 수 있다. 화면에서 기록을 지우는 기능은 없다(2026-12-18 사용자 요청으로 만들었다가 같은 날 없앴다). 폰에서는 두 표를 줄마다 세워 보여 준다(옆으로 밀면 IP 가 화면 밖에 숨는다). 종합 화면에도 다섯 번째 카드로 오늘 열람 · 방문자가 뜬다.
- 차트 날짜 이름은 **끝(오늘)에서부터** 띄워 센다. 앞에서 세고 마지막을 따로 붙이면 폰에서 두 날짜가 겹친다(2026-12-18 실측).
- **아이디 옆에 "관리자 / 일반계정" 을 붙인다**(2026-12-18 사용자 요청). 로그인 확인 코드의 `SjLabAuth.isOrgAdmin()` 이
  출입증(JWT) 안의 `qfc_org_admin` 을 **서명 확인 없이 읽기만** 한다 — 화면 표시에만 쓰고 권한 판단에 쓰지 말 것(권한은 서버가 정한다).
  이 사이트는 헤더 표시를 `/admin/me` 의 `is_admin` 으로 정한다(전에는 노란 "둘러보기", 지금은 밝은 청록 "일반계정"). 안내 띠(`TourBanner`)의 "둘러보기 모드" 이름은 그대로다. 로그인 서버 배포 전에 받은 출입증에는 그 값이 없어 "일반계정" 으로 보인다(다시 로그인하면 맞춰진다).
  모양(관리자 = 남색, 일반계정 = 밝은 청록)은 다섯 사이트가 같다. 일반계정은 처음에 회청색이었는데 헤더 바탕에 묻혀 안 보여(같은 날 사용자 지적) 청록(`#ccfbf1` 글자 · `rgba(94, 234, 212, 0.6)` 테두리)으로 바꿨다.
- **접속 현황은 폰 · 데스크톱을 가르지 않는다**(2026-12-18 사용자 요청: "웹에서 연 비율하고 폰에서 연 비율은 중요하지 않아"). 폰 비율 카드 · 기기 막대 · 표의 폰 칸 · 최근 접속의 기기 칸을 뺐고 "열람" 이라는 말 대신 "접속" 으로 적는다. 서버 응답의 `mobile_*` 값과 DB 의 `is_mobile` 은 그대로 남아 있다(화면만 안 쓴다).
- **접속 현황은 로그인 화면 본 수도 보여 주지 않는다**(같은 날 사용자 요청: "로그인 화면도 제거해줘"). 위 카드 · "로그인" 카드 · 표의 칸을 뺐고 위 카드는 둘이다. 서버 응답의 `*_login_*` 값은 그대로다. "누가 들어왔나" 의 '로그인 전' 줄(로그인 화면만 본 IP)은 남아 있다.
- **표는 420px 에서 세로로 스크롤한다**(`TABLE_MAX_HEIGHT`, 같은 날 사용자 요청). 머리줄은 `position: sticky` 로 위에 붙이고 바탕은 불투명한 `colors.surfaceSolid` 다(반투명이면 스크롤한 줄이 비친다). 폰 목록도 같은 높이다.
