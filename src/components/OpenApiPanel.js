import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatNumber, updateOpenApiPolicy } from "../api";
import { badgeStyle, card, chip, chipOn, colors, ghostButton, hint, label, primaryButton, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader } from "./ui";

const DAY_OPTIONS = [7, 14, 30];

/**
 * API 관리(2026-12-23 "API 사용량" 에서 이름 바꿈) — 키 현황 · 일별 호출량 SVG 차트(외부 라이브러리 없음) · API별 통계 ·
 * 키 목록 · 계정별 하루 한도 · 호출 정지.
 */
function OpenApiPanel({ data, days, onChangeDays, loading, error, onRefresh, isTour }) {
  const isPhone = useIsPhone();
  // 계정 정지 · 하루 한도(2026-12-22). 정책 표가 있고 관리자일 때만 "관리" 버튼을 그린다.
  const [editing, setEditing] = useState(null);
  // "관리" 를 누를 때마다 늘린다. 같은 계정을 다시 눌러도 관리 상자로 스크롤한다.
  const [editTick, setEditTick] = useState(0);
  const canManage = Boolean(data && data.policy_ready && !data.masked && !isTour);
  const ready = data && data.ready;
  const summary = (data && data.summary) || {};
  const daily = (data && data.daily) || [];
  const byApi = (data && data.by_api) || [];
  const keys = (data && data.keys) || [];

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="API 관리"
        description="공개 API 키 발급 현황과 일별 호출량·오류율·평균 응답 시간을 보고, 키 목록의 “관리” 로 계정마다 하루 한도를 바꾸거나 호출을 멈춥니다."
        meta={data && data.checked_at ? `조회 시각 ${data.checked_at}` : null}
        actions={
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
        }
      />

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
                      {canManage && <th style={thStyle}>관리</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((k) => {
                      const active = k.use_yn === "y";
                      const suspended = active && k.suspended;
                      const quota = k.effective_quota != null ? k.effective_quota : k.daily_quota;
                      return (
                        <tr key={k.key_id} style={trStyle}>
                          <td style={tdStrongStyle}>{k.owner_username}</td>
                          <td style={tdMonoStyle}>{k.key_prefix}...</td>
                          <td style={tdStyle}>{k.label || "-"}</td>
                          <td style={tdStyle}>
                            <span
                              style={badgeStyle(suspended ? "danger" : active ? "ok" : "neutral")}
                              title={suspended && k.suspend_reason ? "사유: " + k.suspend_reason : undefined}
                            >
                              {suspended ? "정지" : active ? "사용 중" : "폐기됨"}
                            </span>
                          </td>
                          <td style={tdRightStyle}>
                            {formatNumber(k.today_calls)} / {formatNumber(quota)}
                            {active && k.policy_quota != null && <span style={customQuotaStyle}>직접</span>}
                          </td>
                          <td style={tdRightStyle}>{formatNumber(k.period_calls)}</td>
                          <td style={tdMonoStyle}>{k.last_used_at || "-"}</td>
                          {canManage && (
                            <td style={tdStyle}>
                              {active ? (
                                <button
                                  type="button"
                                  style={manageButtonStyle(editing && editing.owner_username === k.owner_username)}
                                  onClick={() => {
                                    setEditing(k);
                                    setEditTick((t) => t + 1);
                                  }}
                                >
                                  관리
                                </button>
                              ) : (
                                <span style={{ color: colors.textFaint }}>-</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {data && !data.policy_ready && !data.masked && keys.length > 0 && (
              <p style={hint}>
                계정 정지 · 하루 한도 바꾸기는 정책 표(api.openapi_account_policy)를 만든 뒤에 켜집니다
                (sj-lab/db/api/openapi_account_policy.sql).
              </p>
            )}
            {canManage && editing && (
              <PolicyEditor
                key={editing.owner_username}
                row={editing}
                scrollToken={editTick}
                onClose={() => setEditing(null)}
                onSaved={() => {
                  setEditing(null);
                  onRefresh();
                }}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * 한 계정의 정지 · 하루 한도. 공개 API 서버가 호출마다 읽으므로 저장하면 바로 걸린다.
 * 정책은 키가 아니라 계정에 붙어서, 주인이 키를 버리고 새로 받아도 그대로 따라간다.
 */
function PolicyEditor({ row, scrollToken, onClose, onSaved }) {
  // 관리 상자는 긴 키 목록 아래에 열려 화면 밖일 때가 많다 — 열 때마다 상자가 보이도록 내려 준다.
  const boxRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [scrollToken]);
  const [quota, setQuota] = useState(row.policy_quota != null ? String(row.policy_quota) : "");
  const [suspended, setSuspended] = useState(Boolean(row.suspended));
  const [reason, setReason] = useState(row.suspend_reason || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const save = async (reset) => {
    if (suspended && !reset && !window.confirm(row.owner_username + " 계정의 OpenAPI 호출을 멈출까요? 키로 불러도 403 이 됩니다.")) {
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await updateOpenApiPolicy(
        reset
          ? { owner_username: row.owner_username, daily_quota: null, suspended: false }
          : { owner_username: row.owner_username, daily_quota: quota.trim() === "" ? null : quota, suspended, reason }
      );
      onSaved();
    } catch (err) {
      setMessage(err.message || "저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={boxRef} style={editorStyle}>
      <div style={editorHeadStyle}>
        <span style={sectionTitle}>{row.owner_username} 계정 관리</span>
        <button type="button" style={ghostButton} onClick={onClose} disabled={saving}>
          닫기
        </button>
      </div>
      <p style={hint}>
        키가 아니라 계정에 적습니다. 주인이 키를 버리고 새로 받아도 정지와 한도가 그대로 따라갑니다.
        {row.policy_updated_at ? ` 마지막으로 바꾼 때 ${row.policy_updated_at}.` : ""}
      </p>
      <div style={editorRowStyle}>
        <label style={editorFieldStyle}>
          <span style={editorLabelStyle}>하루 한도 (비우면 기본 {formatNumber(row.daily_quota)}회)</span>
          <input
            type="number"
            min="0"
            max="1000000"
            inputMode="numeric"
            style={editorInputStyle}
            value={quota}
            placeholder={String(row.daily_quota || 1000)}
            onChange={(e) => setQuota(e.target.value)}
          />
        </label>
        <label style={editorCheckStyle}>
          <input type="checkbox" checked={suspended} onChange={(e) => setSuspended(e.target.checked)} />
          <span>호출 정지</span>
        </label>
      </div>
      {suspended && (
        <label style={editorFieldStyle}>
          <span style={editorLabelStyle}>정지 사유 (본인이 403 응답에서 봅니다, 200자까지)</span>
          <input
            type="text"
            maxLength={200}
            style={editorInputStyle}
            value={reason}
            placeholder="예) 짧은 시간에 너무 많이 불러 잠시 멈춥니다."
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      )}
      {message && <div style={errorBoxStyle}>{message}</div>}
      <div style={editorActionsStyle}>
        {(row.policy_quota != null || row.suspended) && (
          <button type="button" style={ghostButton} onClick={() => save(true)} disabled={saving}>
            기본값으로 되돌리기
          </button>
        )}
        <button type="button" style={primaryButton} onClick={() => save(false)} disabled={saving}>
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>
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

const customQuotaStyle = {
  marginLeft: "0.4rem",
  padding: "0.05rem 0.4rem",
  borderRadius: "999px",
  fontSize: "0.7rem",
  color: colors.brandLight,
  border: `1px solid ${colors.brandLine}`,
};
const manageButtonStyle = (on) => ({
  ...ghostButton,
  padding: "0.25rem 0.65rem",
  fontSize: "0.76rem",
  border: `1px solid ${on ? colors.brandLight : colors.line}`,
  color: on ? "#ffffff" : colors.textSoft,
});
// scrollMarginTop: 스크롤해 올 때 위쪽 헤더(60px 안팎)에 가리지 않게 띄운다.
const editorStyle = {
  scrollMarginTop: "76px",
  padding: "1rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.brandLine}`,
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
};
const editorHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" };
const editorRowStyle = { display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "0.75rem 1.25rem" };
const editorFieldStyle = { display: "flex", flexDirection: "column", gap: "0.3rem", flex: "1 1 14rem", maxWidth: "26rem", minWidth: 0 };
const editorLabelStyle = { fontSize: "0.76rem", fontWeight: 600, color: colors.textFaint };
const editorInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "0.5rem 0.6rem",
  borderRadius: "8px",
  border: `1px solid ${colors.line}`,
  background: colors.raisedSolid,
  color: colors.text,
  fontFamily: "inherit",
  fontSize: "0.86rem",
  colorScheme: "dark",
};
const editorCheckStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.45rem",
  padding: "0.5rem 0",
  fontSize: "0.86rem",
  color: colors.text,
  cursor: "pointer",
};
const editorActionsStyle = { display: "flex", justifyContent: "flex-end", gap: "0.5rem", flexWrap: "wrap" };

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
