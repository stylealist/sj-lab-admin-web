import React from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

/**
 * 서비스 상태판 — Eureka 등록 인스턴스 및 경량 HTTP 응답 시간 표시.
 */
function ServicesPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const summary = (data && data.summary) || {};
  const items = (data && data.items) || [];

  const statusMeta = (item) => {
    if (item.status === "UP") return { text: "정상 가동", tone: "ok" };
    if (item.status === "DEGRADED") return { text: "응답 주의", tone: "warn" };
    if (!item.required) return { text: "미기동(선택)", tone: "neutral" };
    return { text: "응답 없음", tone: "danger" };
  };

  return (
    <div style={wrapStyle}>
      <div style={topRowStyle(isPhone)}>
        <div>
          <h2 style={pageTitleStyle}>서비스 상태판</h2>
          <p style={hint}>
            Eureka 서비스 레지스트리에 등록된 백엔드 서버와 인스턴스 응답 시간을 점검합니다(15초 캐시).
            {data && data.checked_at ? ` · 점검 시각 ${data.checked_at}` : ""}
          </p>
        </div>
        <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
          {loading ? "점검 중..." : "↻ 지금 다시 점검"}
        </button>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}

      <div style={kpiGridStyle(isPhone)}>
        <div style={kpiCardStyle}>
          <span style={label}>전체 대상</span>
          <strong style={kpiNumStyle}>{formatNumber(summary.total)}</strong>
        </div>
        <div style={kpiCardStyle}>
          <span style={label}>정상 가동</span>
          <strong style={{ ...kpiNumStyle, color: colors.ok }}>{formatNumber(summary.up)}</strong>
        </div>
        <div style={kpiCardStyle}>
          <span style={label}>필수 중단</span>
          <strong style={{ ...kpiNumStyle, color: Number(summary.down) > 0 ? colors.danger : colors.text }}>
            {formatNumber(summary.down)}
          </strong>
        </div>
        <div style={kpiCardStyle}>
          <span style={label}>선택 미기동</span>
          <strong style={{ ...kpiNumStyle, color: colors.textSoft }}>
            {formatNumber(summary.optional_down)}
          </strong>
        </div>
      </div>

      <div style={serviceGridStyle(isPhone)}>
        {items.map((item) => {
          const st = statusMeta(item);
          const instances = item.instances || [];
          return (
            <div key={item.service_id} style={serviceCardStyle}>
              <div style={cardHeadStyle}>
                <div style={{ minWidth: 0 }}>
                  <div style={serviceLabelStyle}>{item.label}</div>
                  <div style={serviceIdStyle}>{item.service_id}</div>
                </div>
                <span style={badgeStyle(st.tone)}>{st.text}</span>
              </div>

              <div style={metaGridStyle}>
                <div>
                  <div style={label}>구분</div>
                  <div style={metaValStyle}>
                    {item.group} {item.required ? "· 필수" : "· 선택"}
                  </div>
                </div>
                <div>
                  <div style={label}>인스턴스</div>
                  <div style={metaValStyle}>{formatNumber(item.instance_count)}대</div>
                </div>
                <div>
                  <div style={label}>응답 시간</div>
                  <div style={metaValStyle}>
                    {item.elapsed_ms != null ? `${formatNumber(item.elapsed_ms)}ms` : "-"}
                  </div>
                </div>
              </div>

              <div style={noteStyle}>{item.note || "-"}</div>

              {instances.length > 0 && (
                <div style={instListStyle}>
                  {instances.map((inst, idx) => (
                    <div key={inst.instance_id || idx} style={instRowStyle}>
                      <code style={codeStyle}>
                        {inst.port == null ? inst.host : `${inst.host}:${inst.port}`}
                      </code>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!loading && items.length === 0 && !error && (
        <div style={emptyStyle}>표시할 서비스 상태 정보가 없습니다.</div>
      )}
    </div>
  );
}

export default ServicesPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const topRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.75rem",
});

const pageTitleStyle = {
  fontSize: "1.3rem",
  fontWeight: 700,
  color: colors.text,
  marginBottom: "0.2rem",
};

const kpiGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
  gap: "0.75rem",
});

const kpiCardStyle = {
  ...card,
  padding: "0.95rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
};

const kpiNumStyle = {
  fontSize: "1.55rem",
  fontWeight: 700,
  color: colors.text,
  fontVariantNumeric: "tabular-nums",
};

const serviceGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))",
  gap: "0.9rem",
});

const serviceCardStyle = {
  ...card,
  padding: "1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
};

const cardHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "0.6rem",
};

const serviceLabelStyle = { ...sectionTitle, fontSize: "1rem" };

const serviceIdStyle = {
  fontSize: "0.74rem",
  color: colors.textFaint,
  fontFamily: '"SFMono-Regular", Consolas, monospace',
  marginTop: "0.15rem",
  overflowWrap: "anywhere",
};

const metaGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "0.5rem",
  padding: "0.65rem 0.75rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
};

const metaValStyle = {
  fontSize: "0.84rem",
  fontWeight: 600,
  color: colors.text,
  marginTop: "0.15rem",
  fontVariantNumeric: "tabular-nums",
};

const noteStyle = { fontSize: "0.8rem", color: colors.textSoft };

const instListStyle = { display: "flex", flexDirection: "column", gap: "0.3rem" };

const instRowStyle = {
  padding: "0.35rem 0.6rem",
  borderRadius: "8px",
  background: "rgba(11, 20, 36, 0.34)",
  border: `1px solid ${colors.line}`,
  overflowWrap: "anywhere",
};

const codeStyle = { fontSize: "0.75rem", color: colors.accent };

const errorBoxStyle = {
  padding: "0.85rem 1rem",
  borderRadius: "10px",
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
  color: colors.danger,
  fontSize: "0.86rem",
};

const emptyStyle = {
  ...card,
  padding: "2rem",
  textAlign: "center",
  color: colors.textFaint,
};
