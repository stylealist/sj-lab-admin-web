import React from "react";
import { formatCompactNumber, formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

/**
 * 종합 대시보드 — 서비스 상태 · 회원 현황 · OpenAPI 사용량 · 배치 상태 핵심 지표 한눈에 보기.
 */
function OverviewPanel({ data, loading, error, onRefresh, onNavigate }) {
  const isPhone = useIsPhone();
  const services = (data && data.services) || {};
  const members = (data && data.members) || {};
  const openapi = (data && data.openapi) || {};
  const batches = (data && data.batches) || {};
  const visits = (data && data.visits) || {};

  const downRequired = Number(services.down || 0);
  const serviceTone = !data ? "neutral" : downRequired > 0 ? "danger" : "ok";
  const serviceStateText = !data ? "확인 중" : downRequired > 0 ? `필수 ${downRequired}건 중단` : "필수 정상";

  const cards = [
    {
      id: "services",
      title: "서비스 상태판",
      badge: serviceStateText,
      tone: serviceTone,
      accent: colors.ok,
      primaryValue: data ? `${formatNumber(services.up)} / ${formatNumber(services.total)}` : "-",
      primaryUnit: "서비스 가동",
      metrics: [
        { k: "필수 중단", v: data ? `${formatNumber(services.down)}건` : "-" },
        { k: "선택 미기동", v: data ? `${formatNumber(services.optional_down)}건` : "-" },
        { k: "Eureka 연동", v: services.discovery_ready ? "연결됨" : "대기" },
      ],
    },
    {
      id: "members",
      title: "회원 현황",
      badge: data ? (data.members_ready ? "조회 가능" : "DB 미연동") : "확인 중",
      tone: data ? (data.members_ready ? "brand" : "warn") : "neutral",
      accent: colors.brandLight,
      primaryValue: data && data.members_ready ? formatNumber(members.active_users) : "-",
      primaryUnit: "활동 회원",
      metrics: [
        { k: "관심 단지", v: data && data.members_ready ? `${formatNumber(members.favorite_count)}건` : "-" },
        { k: "임장 기록", v: data && data.members_ready ? `${formatNumber(members.review_count)}건` : "-" },
        { k: "카카오 알림", v: data && data.members_ready ? `${formatNumber(members.kakao_linked_count)}명` : "-" },
      ],
    },
    {
      id: "openapi",
      title: "OpenAPI 사용량",
      badge: data ? (data.openapi_ready ? "최근 14일" : "DB 미연동") : "확인 중",
      tone: data ? (data.openapi_ready ? "ok" : "warn") : "neutral",
      accent: colors.accent,
      primaryValue: data && data.openapi_ready ? formatNumber(openapi.today_calls) : "-",
      primaryUnit: "오늘 호출",
      metrics: [
        { k: "활성 API 키", v: data && data.openapi_ready ? `${formatNumber(openapi.active_keys)}개` : "-" },
        { k: "14일 호출", v: data && data.openapi_ready ? `${formatNumber(openapi.period_calls)}건` : "-" },
        { k: "평균 응답", v: data && data.openapi_ready ? `${formatNumber(openapi.avg_elapsed_ms)}ms` : "-" },
      ],
    },
    {
      id: "batches",
      title: "배치 적재 현황",
      badge: data ? (data.batches_ready ? `${formatNumber(batches.ok_tables)}개 정상` : "DB 미연동") : "확인 중",
      tone: data ? (data.batches_ready ? "ok" : "warn") : "neutral",
      accent: colors.teal,
      primaryValue: data && data.batches_ready ? formatCompactNumber(batches.total_rows) : "-",
      primaryUnit: "총 적재 행",
      metrics: [
        { k: "정상 표", v: data && data.batches_ready ? `${formatNumber(batches.ok_tables)}개` : "-" },
        { k: "빈 표(0건)", v: data && data.batches_ready ? `${formatNumber(batches.empty_tables)}개` : "-" },
        { k: "권한/미생성", v: data && data.batches_ready ? `${formatNumber(batches.unavailable_tables)}개` : "-" },
      ],
    },
    {
      id: "visits",
      title: "접속 현황",
      badge: data ? (data.visits_ready ? "최근 7일" : "기록 표 없음") : "확인 중",
      tone: data ? (data.visits_ready ? "ok" : "warn") : "neutral",
      accent: colors.warn,
      primaryValue: data && data.visits_ready ? formatNumber(visits.today_views) : "-",
      primaryUnit: "오늘 페이지 열람",
      metrics: [
        { k: "오늘 방문자", v: data && data.visits_ready ? `${formatNumber(visits.today_visitors)}명` : "-" },
        { k: "7일 열람", v: data && data.visits_ready ? `${formatNumber(visits.period_views)}회` : "-" },
        { k: "폰 비율", v: data && data.visits_ready ? `${visits.mobile_rate || 0}%` : "-" },
      ],
    },
  ];

  return (
    <div style={wrapStyle}>
      <div style={topRowStyle(isPhone)}>
        <div>
          <h2 style={pageTitleStyle}>플랫폼 운영 종합 현황</h2>
          <p style={hint}>
            서비스 가동, 회원 활동, 공개 API 사용량, 공공데이터 배치 상태를 한 화면에서 확인합니다.
            {data && data.checked_at ? ` · 기준 시각 ${data.checked_at}` : ""}
          </p>
        </div>
        <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
          {loading ? "갱신 중..." : "↻ 전체 다시 확인"}
        </button>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}

      <div style={gridStyle(isPhone)}>
        {cards.map((item) => (
          <div key={item.id} style={summaryCardStyle}>
            <div style={{ ...accentBarStyle, background: item.accent }} />
            <div style={cardHeaderStyle}>
              <span style={sectionTitle}>{item.title}</span>
              <span style={badgeStyle(item.tone)}>{item.badge}</span>
            </div>

            <div style={primaryRowStyle}>
              <strong style={primaryValueStyle}>{item.primaryValue}</strong>
              <span style={primaryUnitStyle}>{item.primaryUnit}</span>
            </div>

            <div style={metricListStyle}>
              {item.metrics.map((m) => (
                <div key={m.k} style={metricRowStyle}>
                  <span style={label}>{m.k}</span>
                  <strong style={metricValStyle}>{m.v}</strong>
                </div>
              ))}
            </div>

            <div style={cardFooterStyle}>
              <button type="button" style={detailBtnStyle} onClick={() => onNavigate(item.id)}>
                상세 보기 →
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={noticeCardStyle}>
        <div style={noticeTitleStyle}>운영 안전 원칙 (읽기 전용)</div>
        <p style={hint}>
          관리자 서버(sj-lab-admin)는 조회 DB 연결을 읽기 전용(readOnly)으로 열고, 카카오 토큰이나 API 키 해시 같은 민감 컬럼은 조회하지 않습니다.
          유일하게 쓰는 곳은 접속 기록 표(stats.site_visit) 하나이며, 계정과 IP 는 저장하지 않습니다.
          아직 생성되지 않았거나 현재 계정에 권한이 없는 표는 오류 대신 미연동 상태로 표시됩니다.
        </p>
      </div>
    </div>
  );
}

export default OverviewPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.25rem" };

const topRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.75rem",
});

const pageTitleStyle = {
  fontSize: "1.35rem",
  fontWeight: 700,
  color: colors.text,
  letterSpacing: "-0.02em",
  marginBottom: "0.25rem",
};

const gridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "1fr" : "repeat(auto-fill, minmax(280px, 1fr))",
  gap: "1rem",
});

const summaryCardStyle = {
  ...card,
  padding: "1.25rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.95rem",
  position: "relative",
  overflow: "hidden",
};

const accentBarStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  height: "3px",
};

const cardHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0.5rem",
};

const primaryRowStyle = {
  display: "flex",
  alignItems: "baseline",
  gap: "0.45rem",
  flexWrap: "nowrap",
  minWidth: 0,
};

const primaryValueStyle = {
  fontSize: "1.75rem",
  fontWeight: 700,
  color: colors.text,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
};

const primaryUnitStyle = {
  fontSize: "0.8rem",
  color: colors.textFaint,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const metricListStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.45rem",
  padding: "0.75rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
};

const metricRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0.5rem",
};

const metricValStyle = {
  fontSize: "0.86rem",
  color: colors.text,
  fontWeight: 600,
  fontVariantNumeric: "tabular-nums",
};

const cardFooterStyle = {
  marginTop: "auto",
  display: "flex",
  justifyContent: "flex-end",
};

const detailBtnStyle = {
  ...ghostButton,
  fontSize: "0.8rem",
  padding: "0.38rem 0.78rem",
  color: colors.brandLight,
  border: `1px solid ${colors.brandLine}`,
  background: colors.brandSoft,
};

const noticeCardStyle = {
  ...card,
  padding: "1.05rem 1.25rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.35rem",
};

const noticeTitleStyle = {
  fontSize: "0.88rem",
  fontWeight: 600,
  color: colors.brandLight,
};

const errorBoxStyle = {
  padding: "0.85rem 1rem",
  borderRadius: "10px",
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
  color: colors.danger,
  fontSize: "0.86rem",
};
