import React, { useMemo, useState } from "react";
import { formatCompactNumber, formatNumber } from "../api";
import { badgeStyle, card, chip, chipOn, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

const DOMAIN_FILTERS = ["전체", "부동산", "지도 · 주변시설", "현장 시설물"];

/**
 * 배치 적재 현황 — 수집 표별 행 수(대용량은 추정치), 최근 적재 시각, 정상/빈 표/권한없음 상태.
 */
function BatchesPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const [domain, setDomain] = useState("전체");

  const ready = data && data.ready;
  const summary = (data && data.summary) || {};
  const items = (data && data.items) || [];

  const filtered = useMemo(() => {
    if (domain === "전체") return items;
    return items.filter((item) => item.domain === domain);
  }, [items, domain]);

  const statusMeta = (status) => {
    if (status === "OK") return { text: "정상", tone: "ok" };
    if (status === "EMPTY") return { text: "자료 0건", tone: "warn" };
    if (status === "ERROR") return { text: "조회 오류", tone: "danger" };
    return { text: "미연동/권한없음", tone: "neutral" };
  };

  return (
    <div style={wrapStyle}>
      <div style={topRowStyle(isPhone)}>
        <div>
          <h2 style={pageTitleStyle}>배치 적재 현황</h2>
          <p style={hint}>
            공공데이터 수집 배치(sj-lab-scheduler)와 현장 동기화(sj-qfieldsync)가 쌓아 둔 표별 적재 상태입니다(60초 캐시).
            {data && data.checked_at ? ` · 기준 시각 ${data.checked_at}` : ""}
          </p>
        </div>
        <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
          {loading ? "조회 중..." : "↻ 지금 다시 조회"}
        </button>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}

      {data && !ready && (
        <div style={warnBoxStyle}>
          {data.message || "배치 상태를 조회할 수 없습니다. DB 연결 설정을 확인해 주세요."}
        </div>
      )}

      {ready && (
        <>
          <div style={kpiGridStyle(isPhone)}>
            <KpiCard title="총 적재 행(추정 포함)" value={formatCompactNumber(summary.total_rows)} accent={colors.teal} />
            <KpiCard title="정상 표" value={`${formatNumber(summary.ok_tables)}개`} accent={colors.ok} />
            <KpiCard title="자료 0건" value={`${formatNumber(summary.empty_tables)}개`} accent={colors.warn} />
            <KpiCard title="미연동 · 권한없음" value={`${formatNumber(summary.unavailable_tables)}개`} accent={colors.textSoft} />
          </div>

          <div style={filterRowStyle}>
            {DOMAIN_FILTERS.map((d) => (
              <button key={d} type="button" style={domain === d ? chipOn : chip} onClick={() => setDomain(d)}>
                {d}
              </button>
            ))}
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>수집 표별 상태 ({formatNumber(filtered.length)}개)</span>
              <span style={hint}>대용량 실거래 표(2,100만 건)는 통계 추정치(reltuples)로 빠르게 표시합니다</span>
            </div>
            <div style={tableWrapStyle}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>영역</th>
                    <th style={thStyle}>항목 / 표 이름</th>
                    <th style={thStyle}>수집 출처</th>
                    <th style={thStyle}>상태</th>
                    <th style={thRightStyle}>건수</th>
                    <th style={thStyle}>최근 적재 시각</th>
                    <th style={thStyle}>비고</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const st = statusMeta(item.status);
                    return (
                      <tr key={item.table_name} style={trStyle}>
                        <td style={tdStyle}>{item.domain}</td>
                        <td style={tdStyle}>
                          <div style={itemLabelStyle}>{item.label}</div>
                          <code style={codeStyle}>{item.table_name}</code>
                        </td>
                        <td style={tdStyle}>{item.source}</td>
                        <td style={tdStyle}>
                          <span style={badgeStyle(st.tone)}>{st.text}</span>
                        </td>
                        <td style={tdRightStyle}>
                          {item.status === "UNAVAILABLE" || item.status === "ERROR"
                            ? "-"
                            : `${item.estimated ? "약 " : ""}${formatNumber(item.row_count)}`}
                        </td>
                        <td style={tdMonoStyle}>{item.last_updated_at || "-"}</td>
                        <td style={tdNoteStyle}>{item.note || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({ title, value, accent }) {
  return (
    <div style={kpiCardStyle}>
      <span style={label}>{title}</span>
      <strong style={{ ...kpiNumStyle, color: accent || colors.text }}>{value}</strong>
    </div>
  );
}

export default BatchesPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const topRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.75rem",
});

const pageTitleStyle = { fontSize: "1.3rem", fontWeight: 700, color: colors.text, marginBottom: "0.2rem" };

const kpiGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
  gap: "0.75rem",
});

const kpiCardStyle = {
  ...card,
  padding: "0.95rem 1.05rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
};

const kpiNumStyle = { fontSize: "1.5rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" };

const filterRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.45rem" };

const panelCardStyle = {
  ...card,
  padding: "1.15rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.85rem",
};

const panelHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.4rem",
};

const tableWrapStyle = { width: "100%", overflowX: "auto" };

const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "700px", fontSize: "0.84rem" };

const thStyle = {
  textAlign: "left",
  padding: "0.62rem 0.7rem",
  borderBottom: `1px solid ${colors.lineStrong}`,
  color: colors.textFaint,
  fontSize: "0.76rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

const thRightStyle = { ...thStyle, textAlign: "right" };
const trStyle = { borderBottom: `1px solid ${colors.line}` };
const tdStyle = { padding: "0.65rem 0.7rem", color: colors.textSoft, whiteSpace: "nowrap", verticalAlign: "middle" };
const tdRightStyle = { ...tdStyle, textAlign: "right", fontWeight: 600, color: colors.text, fontVariantNumeric: "tabular-nums" };
const tdMonoStyle = {
  ...tdStyle,
  fontSize: "0.78rem",
  color: colors.textFaint,
  fontFamily: '"SFMono-Regular", Consolas, monospace',
};
const tdNoteStyle = { ...tdStyle, whiteSpace: "normal", minWidth: "160px", fontSize: "0.8rem" };

const itemLabelStyle = { color: colors.text, fontWeight: 600, fontSize: "0.86rem" };
const codeStyle = { color: colors.accent, fontSize: "0.74rem" };

const errorBoxStyle = {
  padding: "0.85rem 1rem",
  borderRadius: "10px",
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
  color: colors.danger,
  fontSize: "0.86rem",
};

const warnBoxStyle = {
  padding: "0.95rem 1.1rem",
  borderRadius: "10px",
  background: colors.warnSoft,
  border: `1px solid ${colors.warnLine}`,
  color: colors.warn,
  fontSize: "0.86rem",
};
