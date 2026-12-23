import React from "react";
import { badgeStyle, card, colors, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

const FEATURES = [
  {
    title: "서비스 상태",
    desc: "서버 쪽 서비스마다 카드 한 장에 Eureka 응답 시간과 함께, 쿠버네티스에서 읽은 지금 떠 있는 판(이미지 태그) · 가동 시간 · 다시 시작한 횟수 · 마지막으로 꺼진 이유(메모리 초과 등) · 메모리 사용량을 보여 줍니다. 아래에서는 사이트 다섯 곳의 첫 화면을 5분마다 받아 제 화면이 뜨는지, 스크립트 파일이 있는지, 마지막 배포 시각과 https 인증서 남은 날을 확인합니다. 응답이 없거나 배포가 멈추거나 메모리가 한도에 가깝거나 사이트가 다른 화면으로 뜨면 맨 위에 함께 경고합니다.",
  },
  {
    title: "외부 연동",
    desc: "우리 서버가 키를 들고 부르는 바깥 서비스(TMAP · 카카오 · 공공데이터포털 · QFieldCloud)마다 오늘 몇 번 불렀고 몇 번 실패했는지, 마지막 성공과 실패 이유, 우리 쪽 하루 한도를 얼마나 썼는지 보여 줍니다. 키가 거절되거나 한도에 가까우면 맨 위에 경고합니다.",
  },
  {
    title: "시설물 보수",
    desc: "현장조사 앱에서 보수 필요로 올라온 시설물이 내업에서 어디까지 처리됐는지 상태별 · 지역별 · 월별로 보고, 계획일을 넘기거나 오래 기다린 보수를 경고합니다.",
  },
  {
    title: "DB 상태",
    desc: "운영 DB 의 크기와 큰 표, 계정별 연결 수, 지금 도는 쿼리와 잠금 대기, 캐시 적중률을 보고 연결이 차거나 쿼리가 오래 돌면 경고합니다.",
  },
  {
    title: "회원 현황",
    desc: "임장 노트(member 스키마)에 기록을 남긴 활동 회원의 관심 단지, 임장 기록, 임장 계획, 카카오 알림 연결 상태를 모아 봅니다.",
  },
  {
    title: "API 관리",
    desc: "발급된 공개 API 키 현황과 최근 7 · 14 · 30일 호출량 추세, API별 오류율과 평균 응답 시간을 확인하고, 계정마다 하루 한도를 바꾸거나 호출을 멈춥니다.",
  },
  {
    title: "수집 현황",
    desc: "부동산 실거래와 주변시설 11종, 현장조사 통합 뷰의 표별 적재 건수와 최근 수집 시각을 보고, 그 아래 수집 달력에서 실거래 표 여덟 개를 거래 연월마다 세어 빠진 달 · 유난히 적게 들어온 달 · 멈춘 수집을 경고합니다. 달력 칸에서 그 달 거래를 데이터 관리로 바로 엽니다.",
  },
];

const PRINCIPLES = [
  "조회는 읽기 전용 커넥션(readOnly)으로만 열어, 관리자 화면에서 실수로 운영 데이터가 변경되는 일을 원천 차단합니다. 쓰기는 접속 기록 표 하나에 추가만 하는 작은 연결을 따로 둡니다.",
  "접속 기록은 아이디와 IP 를 남기되 관리자만 원래 값을 봅니다. 방문자 수는 그날만 쓰는 익명 값으로 따로 셉니다.",
  "QFieldCloud 조직(Organizations)에서 admin 역할인 계정만 전체 값을 봅니다. 그 밖의 로그인 계정은 둘러보기 모드로, 회원 아이디 · 관심 단지 · API 키 · 내부 주소를 서버에서 가린 값만 받습니다.",
  "카카오톡 갱신 토큰과 API 키 해시 같은 민감 컬럼은 SQL 단계에서 아예 조회하지 않습니다.",
  "아직 생성되지 않았거나 권한이 없는 표는 오류(502) 대신 미연동 상태로 표시해 다른 항목 조회를 방해하지 않습니다.",
];

const STACK = [
  ["화면", "React 18 · Webpack 5 · Babel · 인라인 스타일 · 인라인 SVG 차트"],
  ["서버", "Java 17 · Spring Boot 3.3.2 · Spring Cloud Eureka · MyBatis 3.0.3"],
  ["인증 · 권한", "sj-lab-authserver SSO (JWT) + QFieldCloud 조직 admin 역할 확인"],
  ["배포", "Helm(sj-lab-k8s-manifests) · Jenkins CI · ArgoCD · Nginx 정적 서빙(/admin/)"],
];

function AboutPage() {
  const isPhone = useIsPhone();

  return (
    <div style={wrapStyle}>
      <section style={heroStyle}>
        <span style={badgeStyle("brand")}>SJ-LAB Operations</span>
        <h2 style={heroTitleStyle}>흩어진 운영 지표를 한곳에 모은 관리자 페이지</h2>
        <p style={heroLeadStyle}>
          서비스와 DB 가 정상인지, 회원이 얼마나 활동하는지, 공개 API 가 얼마나 쓰이는지, 배치 수집이 잘 돌고 있는지를
          매번 DB 와 여러 도구를 따로 열어 확인하던 불편을 없애기 위해 만들었습니다.
        </p>
      </section>

      <section style={sectionCardStyle}>
        <h3 style={sectionTitle}>제공 기능</h3>
        <div style={featureGridStyle(isPhone)}>
          {FEATURES.map((f) => (
            <div key={f.title} style={featureItemStyle}>
              <div style={featureTitleStyle}>{f.title}</div>
              <p style={hint}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={sectionCardStyle}>
        <h3 style={sectionTitle}>안전 설계 원칙</h3>
        <ul style={listStyle}>
          {PRINCIPLES.map((line) => (
            <li key={line} style={listItemStyle}>
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section style={sectionCardStyle}>
        <h3 style={sectionTitle}>기술 구성</h3>
        <div style={stackListStyle}>
          {STACK.map(([k, v]) => (
            <div key={k} style={stackRowStyle(isPhone)}>
              <span style={stackKeyStyle}>{k}</span>
              <span style={stackValStyle}>{v}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default AboutPage;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const heroStyle = {
  background: "linear-gradient(135deg, #1b3159 0%, #243b6b 55%, #312e81 100%)",
  border: `1px solid ${colors.brandLine}`,
  borderRadius: "16px",
  padding: "1.6rem 1.5rem",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.7rem",
};

const heroTitleStyle = { fontSize: "1.35rem", fontWeight: 700, color: colors.text, lineHeight: 1.35 };
const heroLeadStyle = { fontSize: "0.92rem", lineHeight: 1.65, color: colors.textSoft, maxWidth: "46rem" };

const sectionCardStyle = {
  ...card,
  padding: "1.25rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.9rem",
};

const featureGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "1fr" : "repeat(2, minmax(0, 1fr))",
  gap: "0.85rem",
});

const featureItemStyle = {
  padding: "0.95rem 1rem",
  borderRadius: "12px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  display: "flex",
  flexDirection: "column",
  gap: "0.35rem",
};

const featureTitleStyle = { fontSize: "0.95rem", fontWeight: 600, color: colors.text };

const listStyle = {
  listStyle: "disc",
  paddingLeft: "1.25rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
};

const listItemStyle = { fontSize: "0.88rem", lineHeight: 1.6, color: colors.textSoft };

const stackListStyle = { display: "flex", flexDirection: "column", gap: "0.5rem" };

const stackRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  gap: isPhone ? "0.2rem" : "1rem",
  padding: "0.65rem 0.85rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
});

const stackKeyStyle = {
  minWidth: "96px",
  fontSize: "0.82rem",
  fontWeight: 600,
  color: colors.brandLight,
};

const stackValStyle = { fontSize: "0.86rem", color: colors.textSoft, overflowWrap: "anywhere" };
