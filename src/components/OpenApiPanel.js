import React, { useLayoutEffect, useRef, useState } from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, chip, chipOn, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

const DAY_OPTIONS = [7, 14, 30];

/**
 * OpenAPI 사용량 — 키 현황 · 일별 호출량 SVG 차트(외부 라이브러리 없음) · API별 통계 · 키 목록.
 */
function OpenApiPanel({ data, days, onChangeDays, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const ready = data && data.ready;
  const summary = (data && data.summary) || {};
  const daily = (data && data.daily) || [];
  const byApi = (data && data.by_api) || [];
  const keys = (data && data.keys) || [];

  return (
    <div style={wrapStyle}>
      <div style={topRowStyle(isPhone)}>
        <div>
          <h2 style={pageTitleStyle}>OpenAPI 사용량</h2>
          <p style={hint}>
            공개 API 키 발급 현황과 일별 호출량·오류율·평균 응답 시간을 확인합니다(api 스키마 조회 전용).
            {data && data.checked_at ? ` · 조회 시각 ${data.checked_at}` : ""}
          </p>
        </div>
        <div style={controlsStyle}>
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              style={days === d ? chipOn : chip}
              onClick={() => onChangeDays(d)}
            >
              최근 {d}일
            </button>
          ))}
          <button type="button" style={ghostButton} onClick={onRefresh} disabled={loading}>
            {loading ? "조회 중..." : "↻ 새로고침"}
          </button>
        </div>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}

      {data && !ready && (
        <div style={warnBoxStyle}>
          {data.message || "OpenAPI 사용량 데이터를 조회할 수 없습니다."}
        </div>
      )}

      {ready && (
        <>
          <div style={kpiGridStyle(isPhone)}>
            <KpiCard title="활성 API 키" value={`${formatNumber(summary.active_keys)}개`} sub={`전체 ${formatNumber(summary.total_keys)}개`} accent={colors.brandLight} />
            <KpiCard title="오늘 호출" value={formatNumber(summary.today_calls)} sub={`보유자 ${formatNumber(summary.owner_count)}명`} accent={colors.accent} />
            <KpiCard title={`최근 ${days}일 호출`} value={formatNumber(summary.period_calls)} sub={`오류 ${formatNumber(summary.error_calls)}건 (${summary.error_rate || 0}%)`} accent={colors.teal} />
            <KpiCard title="평균 응답 시간" value={`${formatNumber(summary.avg_elapsed_ms)}ms`} sub={`폐기 키 ${formatNumber(summary.revoked_keys)}개`} accent={colors.ok} />
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>일별 호출량 추세 (최근 {days}일)</span>
              <span style={hint}>막대: 전체 호출 · 붉은 표시: 오류(4xx/5xx)</span>
            </div>
            <DailyUsageChart rows={daily} />
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>API별 호출 순위</span>
              <span style={hint}>최근 {days}일 기준 · 상위 50개</span>
            </div>
            {byApi.length === 0 ? (
              <p style={emptyTextStyle}>선택 기간에 호출 기록이 없습니다.</p>
            ) : (
              <div style={tableWrapStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>API ID</th>
                      <th style={thRightStyle}>호출 수</th>
                      <th style={thRightStyle}>오류 수</th>
                      <th style={thRightStyle}>평균 응답</th>
                      <th style={thStyle}>마지막 호출</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byApi.map((row) => (
                      <tr key={row.api_id} style={trStyle}>
                        <td style={tdStrongStyle}>
                          <code style={codeStyle}>{row.api_id}</code>
                        </td>
                        <td style={tdRightStyle}>{formatNumber(row.call_count)}</td>
                        <td style={{ ...tdRightStyle, color: Number(row.error_count) > 0 ? colors.danger : colors.textSoft }}>
                          {formatNumber(row.error_count)}
                        </td>
                        <td style={tdRightStyle}>{formatNumber(row.avg_elapsed_ms)}ms</td>
                        <td style={tdMonoStyle}>{row.last_called_at || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>발급된 API 키 목록 ({formatNumber(keys.length)}개)</span>
              <span style={hint}>
                {data && data.masked
                  ? "둘러보기 모드라 키 주인 · 접두사 · 이름을 가렸습니다"
                  : "보안을 위해 앞자리 접두사(key_prefix)만 표시합니다"}
              </span>
            </div>
            {keys.length === 0 ? (
              <p style={emptyTextStyle}>발급된 API 키가 없습니다.</p>
            ) : (
              <div style={tableWrapStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>소유자</th>
                      <th style={thStyle}>키 접두사</th>
                      <th style={thStyle}>이름</th>
                      <th style={thStyle}>상태</th>
                      <th style={thRightStyle}>오늘 / 한도</th>
                      <th style={thRightStyle}>{days}일 호출</th>
                      <th style={thStyle}>최근 사용</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((k) => {
                      const active = k.use_yn === "y";
                      return (
                        <tr key={k.key_id} style={trStyle}>
                          <td style={tdStrongStyle}>{k.owner_username}</td>
                          <td style={tdMonoStyle}>{k.key_prefix}...</td>
                          <td style={tdStyle}>{k.label || "-"}</td>
                          <td style={tdStyle}>
                            <span style={badgeStyle(active ? "ok" : "neutral")}>
                              {active ? "사용 중" : "폐기됨"}
                            </span>
                          </td>
                          <td style={tdRightStyle}>
                            {formatNumber(k.today_calls)} / {formatNumber(k.daily_quota)}
                          </td>
                          <td style={tdRightStyle}>{formatNumber(k.period_calls)}</td>
                          <td style={tdMonoStyle}>{k.last_used_at || "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * 인라인 SVG 일별 막대 차트 — sj-lab-estate-web 의 TrendChart 와 같이
 * 외부 라이브러리 없이 ResizeObserver 로 실제 폭을 재서 1=1px 로 그린다.
 */
function DailyUsageChart({ rows }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(640);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const measure = () => {
      const next = Math.max(260, Math.floor(el.getBoundingClientRect().width));
      setWidth(next);
    };
    measure();
    if (typeof ResizeObserver !== "function") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!rows || rows.length === 0) {
    return <p style={emptyTextStyle}>일별 호출 기록이 없습니다.</p>;
  }

  const height = 210;
  const padLeft = 42;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 34;
  const plotW = Math.max(120, width - padLeft - padRight);
  const plotH = height - padTop - padBottom;

  const maxCalls = Math.max(1, ...rows.map((r) => Number(r.call_count || 0)));
  const slotW = plotW / rows.length;
  const barW = Math.max(6, Math.min(28, slotW * 0.62));
  const labelEvery = Math.max(1, Math.ceil(52 / Math.max(1, slotW)));

  const yTicks = [0, Math.ceil(maxCalls / 2), maxCalls];

  return (
    <div ref={wrapRef} style={{ width: "100%", minWidth: 0 }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="일별 OpenAPI 호출량 차트">
        {yTicks.map((tick, idx) => {
          const y = padTop + plotH - (tick / maxCalls) * plotH;
          return (
            <g key={`${tick}-${idx}`}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke={colors.line} strokeDasharray="3 3" />
              <text x={padLeft - 6} y={y + 4} textAnchor="end" fontSize="11" fill={colors.textFaint}>
                {formatNumber(tick)}
              </text>
            </g>
          );
        })}

        {rows.map((row, idx) => {
          const calls = Number(row.call_count || 0);
          const errs = Number(row.error_count || 0);
          const barH = (calls / maxCalls) * plotH;
          const errH = (errs / maxCalls) * plotH;
          const cx = padLeft + idx * slotW + slotW / 2;
          const x = cx - barW / 2;
          const y = padTop + plotH - barH;
          const dateLabel = String(row.called_date || "").slice(5);
          const showLabel = idx % labelEvery === 0 || idx === rows.length - 1;

          return (
            <g key={row.called_date || idx}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(calls > 0 ? 3 : 0, barH)}
                rx="4"
                fill={colors.accent}
                opacity="0.85"
              >
                <title>
                  {row.called_date}: 호출 {formatNumber(calls)}건 · 오류 {formatNumber(errs)}건 · 평균 {formatNumber(row.avg_elapsed_ms)}ms
                </title>
              </rect>
              {errs > 0 && (
                <rect
                  x={x}
                  y={padTop + plotH - Math.max(3, errH)}
                  width={barW}
                  height={Math.max(3, errH)}
                  rx="3"
                  fill={colors.danger}
                />
              )}
              {showLabel && (
                <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill={colors.textFaint}>
                  {dateLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function KpiCard({ title, value, sub, accent }) {
  return (
    <div style={kpiCardStyle}>
      <span style={label}>{title}</span>
      <strong style={{ ...kpiNumStyle, color: accent || colors.text }}>{value}</strong>
      {sub && <span style={subTextStyle}>{sub}</span>}
    </div>
  );
}

export default OpenApiPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const topRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.75rem",
});

const pageTitleStyle = { fontSize: "1.3rem", fontWeight: 700, color: colors.text, marginBottom: "0.2rem" };

const controlsStyle = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.45rem" };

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
  gap: "0.28rem",
};

const kpiNumStyle = { fontSize: "1.5rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" };
const subTextStyle = { fontSize: "0.76rem", color: colors.textFaint };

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

const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "560px", fontSize: "0.84rem" };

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
const tdStyle = { padding: "0.62rem 0.7rem", color: colors.textSoft, whiteSpace: "nowrap" };
const tdStrongStyle = { ...tdStyle, color: colors.text, fontWeight: 600 };
const tdRightStyle = { ...tdStyle, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const tdMonoStyle = {
  ...tdStyle,
  fontSize: "0.78rem",
  color: colors.textFaint,
  fontFamily: '"SFMono-Regular", Consolas, monospace',
};
const codeStyle = { color: colors.accent, fontSize: "0.8rem" };

const emptyTextStyle = { color: colors.textFaint, fontSize: "0.86rem", padding: "0.5rem 0" };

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
