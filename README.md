# sj-lab-admin-web

SJ-LAB 플랫폼 **관리자 페이지** 프론트엔드입니다.

- **운영 주소**: `https://sj-lab.co.kr/admin/`
- **로컬 포트**: `http://localhost:4300`
- **호출 백엔드**: `sj-lab-admin` (`/admin/**`, 게이트웨이 경유)

## 기술 스택

- React 18 · Webpack 5 · Babel (라우터 없음 · CSS 파일 없음 · 인라인 스타일 + `src/theme.js`)
- 인라인 SVG 차트 (`ResizeObserver` 기반, 외부 차트 라이브러리 미사용)
- 모바일·데스크톱 반응형 (`src/useIsPhone.js`, 경계 760px)

## 화면 구성

| 탭 | 설명 |
|---|---|
| **종합** | 서비스 가동 · 활동 회원 · OpenAPI 호출 · 배치 적재 핵심 지표 요약 |
| **서비스 상태** | Eureka 등록 인스턴스 및 HTTP 응답 시간 점검 |
| **회원 현황** | `member` 스키마 활동 회원 요약 · 회원별 집계 · 최근 활동 타임라인 |
| **API 사용량** | OpenAPI 키 요약 · 7/14/30일 호출량 차트 · API별 순위 · 키 목록 |
| **배치 상태** | 부동산 · 지도/주변시설 · 현장조사 수집 표별 건수 및 최근 적재 시각 |
| **소개 / 저장소 · 문의** | 안전 설계 원칙 · 플랫폼 저장소 및 운영 도구 링크 |

## 권한 동작

1. 페이지 진입 시 `public/index.html` 의 SSO 게이트가 `sj-lab-authserver` 로그인을 확인합니다.
2. 로그인 후 `GET /admin/me` 로 `ADMIN_USERNAMES` 포함 여부를 확인합니다.
3. 허용된 운영자 계정이 아니거나 서버에 목록이 설정되지 않았으면 **403 접근 제한 안내 화면**을 보여 줍니다.

## 로컬 실행 및 빌드

```powershell
npm install
npm start          # http://localhost:4300 (프록시 /admin -> http://localhost:8100)
npm run build      # build/ 정적 산출물 생성
```
