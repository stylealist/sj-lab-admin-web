import React, { useState } from "react";
import { formatCompactNumber, formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, StatTile, StatusDot, toneColor } from "./ui";

/**
 * 운영 대시보드(2026-12-22 개편).
 * 위에서 아래로 ① 지금 괜찮은가(상태 띠) ② 핵심 숫자 다섯 개 ③ 영역별 세부 ④ 운영 원칙 순서로 읽는다.
 * 값은 모두 GET /admin/overview 한 번으로 받는다(새 API 없음).
 */
function OverviewPanel({ data, loading, error, onRefresh, onNavigate }) {
  const isPhone = useIsPhone();
  const services = (data && data.services) || {};
  const members = (data && data.members) || {};
  const openapi = (data && data.openapi) || {};
  const batches = (data && data.batches) || {};
  const visits = (data && data.visits) || {};

  const membersReady = !!(data && data.members_ready);
  const openapiReady = !!(data && data.openapi_ready);
  const batchesReady = !!(data && data.batches_ready);
  const visitsReady = !!(data && data.visits_ready);

  const down = Number(services.down || 0);
  const health = !data
    ? { tone: "neutral", title: "상태를 확인하는 중입니다", sub: "잠시만 기다려 주세요." }
    : down > 0
      ? { tone: "danger", title: `필수 서비스 ${formatNumber(down)}개가 응답하지 않습니다`, sub: "서비스 상태 화면에서 어느 서버인지 확인해 주세요." }
      : { tone: "ok", title: "필수 서비스가 모두 정상입니다", sub: `가동 ${formatNumber(services.up)} / ${formatNumber(services.total)} · 선택 서비스 미기동 ${formatNumber(services.optional_down)}개` };

  const sources = [
    { k: "Eureka", ok: !!services.discovery_ready, okText: "연결됨", badText: "대기" },
    { k: "회원 DB", ok: membersReady, okText: "연결됨", badText: "미연동" },
    { k: "API DB", ok: openapiReady, okText: "연결됨", badText: "미연동" },
    { k: "배치 DB", ok: batchesReady, okText: "연결됨", badText: "미연동" },
    { k: "접속 기록", ok: visitsReady, okText: "쌓는 중", badText: "표 없음" },
  ];

  const dash = (ready, value) => (data && ready ? value : "-");
  const visitDays = formatNumber(visits.days || 7);

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="운영 대시보드"
        description="서비스 가동, 사이트 접속, 회원 활동, 공개 API 사용량, 수집 배치를 한 화면에서 확인합니다."
        meta={data && data.checked_at ? `기준 시각 ${data.checked_at}` : null}
        actions={
          <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
            {loading ? "확인 중..." : "↻ 전체 다시 확인"}
          </button>
        }
      />

      {error && <div style={errorBoxStyle}>{error}</div>}

      <section style={healthStyle(health.tone, isPhone)} aria-live="polite">
        <div style={healthMainStyle}>
          <span style={healthIconStyle(health.tone)} aria-hidden="true">
            {health.tone === "danger" ? "!" : health.tone === "ok" ? "✓" : "…"}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={healthTitleStyle}>{health.title}</div>
            <div style={healthSubStyle}>{health.sub}</div>
          </div>
        </div>
        <div style={sourceListStyle(isPhone)}>
          {sources.map((s) => (
            <span key={s.k} style={sourceChipStyle}>
              <span style={sourceKeyStyle}>{s.k}</span>
              <StatusDot tone={!data ? "neutral" : s.ok ? "ok" : "warn"} text={!data ? "-" : s.ok ? s.okText : s.badText} />
            </span>
          ))}
        </div>
      </section>

      <div style={tileGridStyle(isPhone)}>
        <StatTile
          label="서비스 가동"
          value={data ? `${formatNumber(services.up)} / ${formatNumber(services.total)}` : "-"}
          sub={data ? `필수 중단 ${formatNumber(services.down)}개` : " "}
          tone={!data ? "neutral" : down > 0 ? "danger" : "ok"}
          onClick={() => onNavigate("services")}
        />
        <StatTile
          label="오늘 접속"
          value={dash(visitsReady, formatNumber(visits.today_views))}
          unit={data && visitsReady ? "회" : null}
          sub={data && visitsReady ? `오늘 방문자 ${formatNumber(visits.today_visitors)}명` : "접속 기록 표 없음"}
          tone="accent"
          onClick={() => onNavigate("visits")}
        />
        <StatTile
          label="오늘 API 호출"
          value={dash(openapiReady, formatNumber(openapi.today_calls))}
          unit={data && openapiReady ? "건" : null}
          sub={data && openapiReady ? `활성 키 ${formatNumber(openapi.active_keys)}개` : "API DB 미연동"}
          tone="brand"
          onClick={() => onNavigate("openapi")}
        />
        <StatTile
          label="활동 회원"
          value={dash(membersReady, formatNumber(members.active_users))}
          unit={data && membersReady ? "명" : null}
          sub={data && membersReady ? `카카오 알림 연결 ${formatNumber(members.kakao_linked_count)}명` : "회원 DB 미연동"}
          tone="teal"
          onClick={() => onNavigate("members")}
        />
        <StatTile
          label="수집 데이터"
          value={dash(batchesReady, formatCompactNumber(batches.total_rows))}
          unit={data && batchesReady ? "행" : null}
          sub={data && batchesReady ? `표 ${formatNumber(batches.total_tables)}개 중 정상 ${formatNumber(batches.ok_tables)}개` : "배치 DB 미연동"}
          tone={!data || !batchesReady ? "neutral" : Number(batches.unavailable_tables) > 0 || Number(batches.empty_tables) > 0 ? "warn" : "ok"}
          onClick={() => onNavigate("batches")}
          wide={isPhone}
        />
      </div>

      <div style={detailGridStyle(isPhone)}>
        <DetailCard
          title="서비스 가동"
          badge={!data ? "확인 중" : down > 0 ? `필수 ${formatNumber(down)}개 중단` : "필수 정상"}
          tone={!data ? "neutral" : down > 0 ? "danger" : "ok"}
          onMore={() => onNavigate("services")}
        >
          <SegmentBar
            ready={!!data}
            parts={[
              { key: "정상 가동", value: Number(services.up || 0), tone: "ok" },
              { key: "필수 중단", value: Number(services.down || 0), tone: "danger" },
              { key: "선택 미기동", value: Number(services.optional_down || 0), tone: "neutral" },
            ]}
            unit="개"
          />
          <MetricRows
            rows={[
              { k: "등록 대상", v: data ? `${formatNumber(services.total)}개` : "-" },
              { k: "Eureka 연동", v: !data ? "-" : services.discovery_ready ? "연결됨" : "대기" },
            ]}
          />
        </DetailCard>

        <DetailCard
          title="수집 배치"
          badge={!data ? "확인 중" : batchesReady ? `표 ${formatNumber(batches.total_tables)}개` : "DB 미연동"}
          tone={!data ? "neutral" : batchesReady ? "ok" : "warn"}
          onMore={() => onNavigate("batches")}
        >
          <SegmentBar
            ready={!!data && batchesReady}
            parts={[
              { key: "정상", value: Number(batches.ok_tables || 0), tone: "ok" },
              { key: "자료 0건", value: Number(batches.empty_tables || 0), tone: "warn" },
              { key: "미연동 · 권한 없음", value: Number(batches.unavailable_tables || 0), tone: "neutral" },
            ]}
            unit="개"
          />
          <MetricRows rows={[{ k: "총 적재 행(추정 포함)", v: dash(batchesReady, `${formatNumber(batches.total_rows)}행`) }]} />
        </DetailCard>

        <DetailCard
          title="사이트 접속"
          badge={!data ? "확인 중" : visitsReady ? `최근 ${visitDays}일` : "기록 표 없음"}
          tone={!data ? "neutral" : visitsReady ? "ok" : "warn"}
          onMore={() => onNavigate("visits")}
        >
          <MetricRows
            rows={[
              { k: "오늘 접속", v: dash(visitsReady, `${formatNumber(visits.today_views)}회`) },
              { k: "오늘 방문자", v: dash(visitsReady, `${formatNumber(visits.today_visitors)}명`) },
              { k: `최근 ${visitDays}일 접속`, v: dash(visitsReady, `${formatNumber(visits.period_views)}회`) },
              { k: `최근 ${visitDays}일 방문자(일별 합)`, v: dash(visitsReady, `${formatNumber(visits.period_visitor_days)}명`) },
            ]}
          />
        </DetailCard>

        <DetailCard
          title="공개 API"
          badge={!data ? "확인 중" : openapiReady ? "최근 14일" : "DB 미연동"}
          tone={!data ? "neutral" : openapiReady ? "ok" : "warn"}
          onMore={() => onNavigate("openapi")}
        >
          <MetricRows
            rows={[
              { k: "오늘 호출", v: dash(openapiReady, `${formatNumber(openapi.today_calls)}건`) },
              { k: "14일 호출", v: dash(openapiReady, `${formatNumber(openapi.period_calls)}건`) },
              { k: "활성 API 키", v: dash(openapiReady, `${formatNumber(openapi.active_keys)}개`) },
              { k: "평균 응답", v: dash(openapiReady, `${formatNumber(openapi.avg_elapsed_ms)}ms`) },
            ]}
          />
        </DetailCard>

        <DetailCard
          title="회원 활동"
          badge={!data ? "확인 중" : membersReady ? "임장 노트" : "DB 미연동"}
          tone={!data ? "neutral" : membersReady ? "brand" : "warn"}
          onMore={() => onNavigate("members")}
        >
          <MetricRows
            rows={[
              { k: "활동 회원", v: dash(membersReady, `${formatNumber(members.active_users)}명`) },
              { k: "관심 단지", v: dash(membersReady, `${formatNumber(members.favorite_count)}건`) },
              { k: "임장 기록", v: dash(membersReady, `${formatNumber(members.review_count)}건`) },
              { k: "카카오 알림 연결", v: dash(membersReady, `${formatNumber(members.kakao_linked_count)}명`) },
            ]}
          />
        </DetailCard>

        <div style={noticeCardStyle}>
          <div style={noticeTitleStyle}>운영 안전 원칙</div>
          <ul style={noticeListStyle}>
            <li>관리자 서버(sj-lab-admin)는 조회 DB 연결을 읽기 전용으로 엽니다.</li>
            <li>카카오 토큰이나 API 키 해시 같은 민감한 칸은 읽지 않습니다.</li>
            <li>쓰는 곳은 접속 기록 표(stats.site_visit) 하나이고, 아이디와 IP 는 관리자만 봅니다.</li>
            <li>아직 없거나 권한이 없는 표는 오류 대신 미연동으로 표시합니다.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function DetailCard({ title, badge, tone, onMore, children }) {
  const [hover, setHover] = useState(false);
  return (
    <section style={detailCardStyle}>
      <div style={detailHeadStyle}>
        <div style={detailTitleRowStyle}>
          <h3 style={detailTitleStyle}>{title}</h3>
          <span style={badgeStyle(tone)}>{badge}</span>
        </div>
        <button
          type="button"
          style={hover ? { ...moreButtonStyle, color: "#ffffff" } : moreButtonStyle}
          onClick={onMore}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
        >
          자세히 →
        </button>
      </div>
      <div style={detailBodyStyle}>{children}</div>
    </section>
  );
}

function MetricRows({ rows }) {
  return (
    <dl style={metricListStyle}>
      {rows.map((row, idx) => (
        <div key={row.k} style={idx === 0 ? metricRowFirstStyle : metricRowStyle}>
          <dt style={metricKeyStyle}>{row.k}</dt>
          <dd style={metricValStyle}>{row.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 한 줄 막대(전체 중 몇 개가 어떤 상태인가) + 아래 범례. 숫자는 범례 글자로도 적는다. */
function SegmentBar({ ready, parts, unit }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  return (
    <div style={segWrapStyle}>
      <div style={segTrackStyle} role="img" aria-label={parts.map((p) => `${p.key} ${p.value}${unit}`).join(", ")}>
        {ready && total > 0
          ? shown.map((p) => (
              <span key={p.key} style={{ ...segPartStyle, flexGrow: p.value, background: toneColor(p.tone) }} />
            ))
          : null}
      </div>
      <div style={segLegendStyle}>
        {parts.map((p) => (
          <span key={p.key} style={segLegendItemStyle}>
            <span style={{ ...segSwatchStyle, background: toneColor(p.tone) }} aria-hidden="true" />
            {p.key}
            <strong style={segLegendValStyle}>{ready ? `${formatNumber(p.value)}${unit}` : "-"}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

export default OverviewPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.1rem" };

const healthStyle = (tone, isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  alignItems: isPhone ? "stretch" : "center",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: isPhone ? "0.85rem" : "0.85rem 1.25rem",
  padding: isPhone ? "0.95rem" : "1rem 1.2rem",
  borderRadius: "12px",
  background: tone === "danger" ? colors.dangerSoft : tone === "ok" ? colors.okSoft : colors.surface,
  border: `1px solid ${tone === "danger" ? colors.dangerLine : tone === "ok" ? colors.okLine : colors.line}`,
});

// 칩 묶음과 나란히 설 자리가 모자라면(태블릿) 칩이 아래 줄로 내려간다 — 제목이 두 줄로 끊기지 않게.
const healthMainStyle = { display: "flex", alignItems: "center", gap: "0.85rem", minWidth: 0, flex: "1 1 24rem" };

const healthIconStyle = (tone) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "36px",
  height: "36px",
  borderRadius: "50%",
  flexShrink: 0,
  fontSize: "1.05rem",
  fontWeight: 800,
  color: tone === "danger" ? "#450a0a" : tone === "ok" ? "#022c22" : colors.textSoft,
  background: tone === "danger" ? colors.danger : tone === "ok" ? colors.ok : colors.raised,
});

const healthTitleStyle = { fontSize: "1.02rem", fontWeight: 700, color: colors.text, wordBreak: "keep-all" };

const healthSubStyle = { marginTop: "0.15rem", fontSize: "0.82rem", color: colors.textSoft, wordBreak: "keep-all" };

const sourceListStyle = (isPhone) => ({
  display: isPhone ? "grid" : "flex",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : undefined,
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: "0.4rem",
  flex: isPhone ? undefined : "1 1 26rem",
});

const sourceChipStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  padding: "0.32rem 0.6rem",
  borderRadius: "8px",
  background: "rgba(11, 20, 36, 0.45)",
  border: `1px solid ${colors.line}`,
  fontSize: "0.76rem",
  color: colors.textSoft,
  whiteSpace: "nowrap",
};

const sourceKeyStyle = { color: colors.textFaint, fontWeight: 600 };

const tileGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fit, minmax(176px, 1fr))",
  gap: isPhone ? "0.6rem" : "0.8rem",
});

const detailGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "1fr" : "repeat(auto-fit, minmax(340px, 1fr))",
  gap: isPhone ? "0.75rem" : "0.9rem",
  alignItems: "stretch",
});

const detailCardStyle = { ...card, display: "flex", flexDirection: "column", minWidth: 0 };

const detailHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0.5rem",
  padding: "0.8rem 1rem",
  borderBottom: `1px solid ${colors.line}`,
};

const detailTitleRowStyle = { display: "flex", alignItems: "center", gap: "0.5rem", minWidth: 0, flexWrap: "wrap" };

const detailTitleStyle = { fontSize: "0.95rem", fontWeight: 700, color: colors.text };

const moreButtonStyle = {
  flexShrink: 0,
  padding: "0.25rem 0.4rem",
  border: "none",
  borderRadius: "6px",
  background: "transparent",
  color: colors.brandLight,
  fontSize: "0.8rem",
  fontWeight: 600,
  fontFamily: "inherit",
  cursor: "pointer",
};

const detailBodyStyle = { display: "flex", flexDirection: "column", gap: "0.85rem", padding: "0.9rem 1rem 1rem" };

const metricListStyle = { display: "flex", flexDirection: "column", margin: 0 };

const metricRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "0.75rem",
  padding: "0.5rem 0",
  borderTop: `1px solid ${colors.line}`,
};

const metricRowFirstStyle = { ...metricRowStyle, borderTop: "none", paddingTop: 0 };

const metricKeyStyle = { fontSize: "0.84rem", color: colors.textFaint, minWidth: 0 };

const metricValStyle = {
  margin: 0,
  fontSize: "0.92rem",
  fontWeight: 600,
  color: colors.text,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
};

const segWrapStyle = { display: "flex", flexDirection: "column", gap: "0.55rem" };

const segTrackStyle = {
  display: "flex",
  gap: "2px",
  height: "10px",
  borderRadius: "5px",
  overflow: "hidden",
  background: colors.raised,
};

const segPartStyle = { flexBasis: 0, minWidth: "4px" };

const segLegendStyle = { display: "flex", flexWrap: "wrap", gap: "0.35rem 0.9rem" };

const segLegendItemStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  fontSize: "0.8rem",
  color: colors.textFaint,
  whiteSpace: "nowrap",
};

const segSwatchStyle = { width: "9px", height: "9px", borderRadius: "2px", flexShrink: 0 };

const segLegendValStyle = { color: colors.text, fontWeight: 600, fontVariantNumeric: "tabular-nums" };

const noticeCardStyle = {
  ...card,
  background: "transparent",
  border: `1px dashed ${colors.lineStrong}`,
  padding: "0.95rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
};

const noticeTitleStyle = { fontSize: "0.88rem", fontWeight: 700, color: colors.brandLight };

const noticeListStyle = {
  ...hint,
  fontSize: "0.8rem",
  paddingLeft: "1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.2rem",
  wordBreak: "keep-all",
};

const errorBoxStyle = {
  padding: "0.85rem 1rem",
  borderRadius: "10px",
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
  color: colors.danger,
  fontSize: "0.86rem",
};
