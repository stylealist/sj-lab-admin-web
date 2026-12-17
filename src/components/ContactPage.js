import React from "react";
import { badgeStyle, card, colors, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

const LOG_URL = "https://claude.ai/artifact/HhEYu2UmxSko5h8uef7hB9";

const REPOS = [
  ["sj-lab", "https://github.com/stylealist/sj-lab", "플랫폼 소개 및 총괄 기준 저장소"],
  ["sj-lab-hub", "https://github.com/stylealist/sj-lab-hub", "통합 랜딩 허브"],
  ["sj-lab-admin", "https://github.com/stylealist/sj-lab-admin", "이 화면이 호출하는 관리자 조회 서버"],
  ["sj-lab-admin-web", "https://github.com/stylealist/sj-lab-admin-web", "이 화면 (관리자 페이지)"],
  ["sj-lab-estate", "https://github.com/stylealist/sj-lab-estate", "임장 노트 조회 서버"],
  ["sj-lab-estate-web", "https://github.com/stylealist/sj-lab-estate-web", "임장 노트 화면"],
  ["sj-lab-mapservice", "https://github.com/stylealist/sj-lab-mapservice", "시설물 관리 지도 화면"],
  ["sj-lab-openapi-web", "https://github.com/stylealist/sj-lab-openapi-web", "OpenAPI 활용 페이지"],
  ["sj-lab-apigateway", "https://github.com/stylealist/sj-lab-apigateway", "API 게이트웨이"],
  ["sj-lab-k8s-manifests", "https://github.com/stylealist/sj-lab-k8s-manifests", "Kubernetes Helm 배포 차트"],
];

const PLATFORM = [
  ["SJ-LAB 허브", "https://sj-lab.co.kr", "전체 서비스 첫 화면"],
  ["임장 노트", "https://sj-lab.co.kr/estate/", "아파트 임장 기록 · 비교"],
  ["시설물 관리 지도", "https://sj-lab.co.kr/map/", "현장 조사 · 지도 · 내업 처리"],
  ["OpenAPI 센터", "https://sj-lab.co.kr/openapi/", "공개 API 목록 · 키 발급 · 실행"],
  ["Eureka", "https://eureka.sj-lab.co.kr", "마이크로서비스 등록 현황"],
  ["ArgoCD", "https://argo.sj-lab.co.kr", "GitOps 배포 현황"],
  ["Jenkins", "https://jenkins.sj-lab.co.kr", "빌드 · 배포 파이프라인"],
  ["Kubernetes Dashboard", "https://dashboard.sj-lab.co.kr", "클러스터 리소스 모니터링"],
];

function ContactPage() {
  const isPhone = useIsPhone();

  return (
    <div style={wrapStyle}>
      <section style={heroStyle}>
        <span style={badgeStyle("brand")}>SJ-LAB 개발 · 운영</span>
        <h2 style={heroTitleStyle}>저장소 · 문의</h2>
        <p style={heroLeadStyle}>
          SJ-LAB 관리자 페이지의 소스 코드와 플랫폼 운영 도구 주소입니다.
          운영 중 이상 징후나 개선 제안은 이메일로 편하게 알려 주세요.
        </p>
        <div style={actionRowStyle}>
          <a style={heroLinkStyle} href={LOG_URL} target="_blank" rel="noopener noreferrer">
            개발 변경 로그 보기 ↗
          </a>
          <a style={heroLinkStyle} href="mailto:stylealist@gmail.com">
            stylealist@gmail.com
          </a>
        </div>
      </section>

      <div style={gridStyle(isPhone)}>
        <section style={{ ...panelStyle, gridColumn: isPhone ? "auto" : "1 / -1" }}>
          <h3 style={sectionTitle}>GitHub 저장소</h3>
          <p style={hint}>저장소마다 구조와 실행 방법이 담긴 README 가 있습니다.</p>
          <ul style={listStyle}>
            {REPOS.map(([name, url, note]) => (
              <li key={url} style={rowStyle(isPhone)}>
                <a style={linkStyle} href={url} target="_blank" rel="noopener noreferrer">
                  stylealist/{name} ↗
                </a>
                <span style={noteStyle}>{note}</span>
              </li>
            ))}
          </ul>
        </section>

        <section style={{ ...panelStyle, gridColumn: isPhone ? "auto" : "1 / -1" }}>
          <h3 style={sectionTitle}>플랫폼 · 운영 도구 주소</h3>
          <ul style={listStyle}>
            {PLATFORM.map(([name, url, note]) => (
              <li key={url} style={rowStyle(isPhone)}>
                <a style={linkStyle} href={url} target="_blank" rel="noopener noreferrer">
                  {name} ↗
                </a>
                <span style={noteStyle}>{note}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default ContactPage;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const heroStyle = {
  background: "linear-gradient(135deg, #1b3159 0%, #243b6b 55%, #312e81 100%)",
  border: `1px solid ${colors.brandLine}`,
  borderRadius: "16px",
  padding: "1.5rem",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.7rem",
};

const heroTitleStyle = { fontSize: "1.35rem", fontWeight: 700, color: colors.text };
const heroLeadStyle = { fontSize: "0.9rem", lineHeight: 1.65, color: colors.textSoft };
const actionRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.6rem", marginTop: "0.2rem" };

const heroLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "0.45rem 0.9rem",
  borderRadius: "999px",
  background: "rgba(255, 255, 255, 0.12)",
  border: "1px solid rgba(255, 255, 255, 0.24)",
  color: "#ffffff",
  fontSize: "0.84rem",
  fontWeight: 500,
  textDecoration: "none",
};

const gridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "1fr" : "repeat(2, minmax(0, 1fr))",
  gap: "1rem",
});

const panelStyle = {
  ...card,
  padding: "1.2rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
};

const listStyle = { listStyle: "none", display: "flex", flexDirection: "column", gap: "0.5rem" };

const rowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.3rem",
  padding: "0.62rem 0.85rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
});

const linkStyle = {
  color: colors.accent,
  fontWeight: 600,
  fontSize: "0.86rem",
  textDecoration: "none",
  overflowWrap: "anywhere",
};

const noteStyle = { color: colors.textFaint, fontSize: "0.8rem" };
