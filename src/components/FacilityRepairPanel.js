import React, { useState } from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, StatTile } from "./ui";

/**
 * 시설물 보수 처리 현황(2026-12-23, 관리자 후보 7번).
 * GET /admin/facility-repairs 한 번으로 그린다. 현장조사에서 "보수 필요" 로 올라온 시설물이 내업에서 어디까지
 * 처리됐는지 본다. 상태 이름은 지도 사이트(시설물 관리)와 같다 — 기록이 없으면 "미완료" 다.
 */
const STATUS = {
  PENDING: { text: "미완료", note: "내업 기록 없음", color: colors.warn, tone: "warn" },
  RECEIVED: { text: "접수", note: "", color: colors.accent, tone: "brand" },
  IN_PROGRESS: { text: "처리중", note: "", color: colors.teal, tone: "brand" },
  HOLD: { text: "보류", note: "", color: colors.neutralBar, tone: "neutral" },
  DONE: { text: "완료", note: "", color: colors.ok, tone: "ok" },
};

const CONDITION = {
  BROKEN: "파손 / 고장",
  MINOR_DAMAGE: "경미한 파손",
  NORMAL: "정상",
  DESTROYED: "철거됨",
  UNKNOWN: "상태 미기재",
};

function FacilityRepairPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const ready = data && data.ready;
  const s = (data && data.summary) || {};
  const alerts = (data && data.alerts) || [];
  const byStatus = (data && data.by_status) || [];
  const byCondition = (data && data.by_condition) || [];
  const byRegion = (data && data.by_region) || [];
  const monthly = (data && data.monthly) || [];
  const items = (data && data.items) || [];

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="시설물 보수"
        description="현장조사 앱에서 보수 필요로 올라온 시설물이 내업에서 어디까지 처리됐는지 봅니다. 5분 담아 두고 10분마다 뒤에서 다시 읽습니다."
        meta={data && data.checked_at ? `기준 시각 ${data.checked_at}` : null}
        actions={
          <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
            {loading ? "조회 중..." : "↻ 지금 다시 조회"}
          </button>
        }
      />

      {error && <div style={dangerRowStyle}>{error}</div>}
      {!data && loading && <div style={noteBoxStyle}>시설물 보수 현황을 읽는 중입니다...</div>}
      {data && !ready && (
        <div style={warnRowStyle}>
          <span style={badgeStyle("warn")}>준비 안 됨</span>
          <span>
            {data.message}
            {data.grant_script && (
              <>
                {" "}권한 스크립트: <code style={codeStyle}>{data.grant_script}</code>
              </>
            )}
          </span>
        </div>
      )}

      {ready && (
        <>
          <AlertList alerts={alerts} />

          <div style={tileGridStyle(isPhone)}>
            <StatTile
              label="보수 필요"
              value={formatNumber(s.repair_required)}
              unit="곳"
              sub={`현장조사 시설물 ${formatNumber(s.total_facilities)}곳 중`}
              tone="accent"
            />
            <StatTile
              label="남은 보수"
              value={formatNumber(s.open)}
              unit="건"
              sub={s.overdue > 0 ? `계획일 넘김 ${formatNumber(s.overdue)}건` : s.oldest_pending_days != null ? `가장 오래된 미완료 ${s.oldest_pending_days}일째` : "완료되지 않은 보수"}
              tone={s.overdue > 0 ? "danger" : s.open > 0 ? "warn" : "ok"}
            />
            <StatTile
              label="완료율"
              value={s.done_pct == null ? "-" : s.done_pct.toFixed(1)}
              unit={s.done_pct == null ? null : "%"}
              sub={`완료 ${formatNumber(s.done)}건 / ${formatNumber(s.listed)}건`}
              tone={s.done_pct == null ? "neutral" : s.done_pct >= 80 ? "ok" : "warn"}
            />
            <StatTile
              label="평균 처리 기간"
              value={s.avg_days_to_done == null ? "-" : formatNumber(s.avg_days_to_done)}
              unit={s.avg_days_to_done == null ? null : "일"}
              sub={s.done_cost_total != null ? `완료 비용 합계 ${formatWon(s.done_cost_total)}` : "보수 요청일부터 완료일까지"}
              tone="neutral"
            />
          </div>

          <section style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>처리 상태</span>
              <span style={hint}>보수 필요 시설물마다 가장 최근 내업 기록의 상태</span>
            </div>
            <StatusBar rows={byStatus} total={s.listed || 0} />
            {byCondition.length > 0 && (
              <div style={chipRowStyle}>
                <span style={hint}>현장 상태</span>
                {byCondition.map((c) => (
                  <span key={c.condition} style={badgeStyle("neutral")}>
                    {CONDITION[c.condition] || c.condition} {formatNumber(c.count)}
                  </span>
                ))}
              </div>
            )}
          </section>

          <div style={twoColStyle(isPhone)}>
            <section style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>지역별</span>
                <span style={hint}>시군구 · 남은 보수 / 전체</span>
              </div>
              <RegionList rows={byRegion} />
            </section>
            <section style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>최근 12개월</span>
                <span style={hint}>보수 요청(현장조사일) · 완료(완료일)</span>
              </div>
              <MonthlyChart rows={monthly} isPhone={isPhone} />
            </section>
          </div>

          <section style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>보수 목록 ({formatNumber(items.length)}건)</span>
              <span style={hint}>계획일 넘긴 것 → 오래 기다린 것 → 완료 순서</span>
            </div>
            {items.length === 0 ? (
              <div style={emptyStyle}>보수 필요로 올라온 시설물이 없습니다.</div>
            ) : isPhone ? (
              <div style={cardListStyle}>
                {items.map((it) => (
                  <RepairCard key={it.total_id} item={it} />
                ))}
              </div>
            ) : (
              <RepairTable items={items} />
            )}
          </section>
        </>
      )}
    </div>
  );
}

function AlertList({ alerts }) {
  if (!alerts.length) {
    return (
      <div style={okBoxStyle}>
        <span style={badgeStyle("ok")}>정상</span>
        <span>계획일을 넘긴 보수나 오래 기다린 보수 요청이 없습니다.</span>
      </div>
    );
  }
  return (
    <div style={alertListStyle}>
      {alerts.map((a, i) => (
        <div key={i} style={a.level === "danger" ? dangerRowStyle : warnRowStyle}>
          <span style={badgeStyle(a.level === "danger" ? "danger" : "warn")}>{a.level === "danger" ? "위험" : "주의"}</span>
          <span>{a.message}</span>
        </div>
      ))}
    </div>
  );
}

/** 상태별 한 줄 막대. 칸마다 2px 틈을 두고, 이름 · 건수는 아래 범례에 글로 적는다(색만으로 구분하지 않는다). */
function StatusBar({ rows, total }) {
  const [hover, setHover] = useState(null);
  const shown = rows.filter((r) => r.count > 0);
  return (
    <div style={statusWrapStyle}>
      {total > 0 ? (
        <div style={statusTrackStyle} role="img" aria-label={rows.map((r) => `${(STATUS[r.status] || {}).text || r.status} ${r.count}건`).join(", ")}>
          {shown.map((r) => (
            <span
              key={r.status}
              title={`${(STATUS[r.status] || {}).text || r.status} ${r.count}건`}
              onMouseEnter={() => setHover(r.status)}
              onMouseLeave={() => setHover(null)}
              style={{
                flex: r.count,
                background: (STATUS[r.status] || {}).color || colors.neutralBar,
                opacity: hover && hover !== r.status ? 0.45 : 1,
                borderRadius: "4px",
                minWidth: "6px",
              }}
            />
          ))}
        </div>
      ) : (
        <div style={emptyStyle}>보수 필요 시설물이 없습니다.</div>
      )}
      <div style={legendStyle}>
        {rows.map((r) => {
          const st = STATUS[r.status] || { text: r.status, color: colors.neutralBar };
          return (
            <span key={r.status} style={legendItemStyle(r.count === 0)}>
              <span style={{ ...legendDotStyle, background: st.color }} aria-hidden="true" />
              {st.text}
              <strong style={legendCountStyle}>{formatNumber(r.count)}</strong>
              {st.note && <span style={legendNoteStyle}>{st.note}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function RegionList({ rows }) {
  if (!rows.length) return <div style={emptyStyle}>보수 필요 시설물이 없습니다.</div>;
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div style={regionListStyle}>
      {rows.slice(0, 12).map((r) => (
        <div key={r.region} style={regionRowStyle}>
          <div style={regionTextRowStyle}>
            <span style={regionNameStyle}>{r.region}</span>
            <span style={regionValueStyle}>
              남은 {formatNumber(r.open)} <span style={regionTotalStyle}>/ {formatNumber(r.count)}</span>
            </span>
          </div>
          <div style={regionTrackStyle}>
            {r.open > 0 && <span style={{ ...regionFillStyle, width: `${(r.open / max) * 100}%`, background: colors.warn }} />}
            {r.done > 0 && <span style={{ ...regionFillStyle, width: `${(r.done / max) * 100}%`, background: colors.ok }} />}
          </div>
        </div>
      ))}
      {rows.length > 12 && <span style={hint}>그 밖에 {formatNumber(rows.length - 12)}곳</span>}
      <div style={legendStyle}>
        <span style={legendItemStyle(false)}>
          <span style={{ ...legendDotStyle, background: colors.warn }} aria-hidden="true" />
          남은 보수
        </span>
        <span style={legendItemStyle(false)}>
          <span style={{ ...legendDotStyle, background: colors.ok }} aria-hidden="true" />
          완료
        </span>
      </div>
    </div>
  );
}

/** 월별 요청 · 완료 막대(두 계열, 한 축). 막대에 손을 대면 그 달 숫자를 보여 준다. */
function MonthlyChart({ rows, isPhone }) {
  const [hover, setHover] = useState(null);
  if (!rows.length) return <div style={emptyStyle}>자료가 없습니다.</div>;
  const top = Math.max(1, ...rows.map((r) => Math.max(r.requested, r.done)));
  // 눈금은 1 · 2 · 5 · 10 … 간격의 고른 수로 둔다(최댓값을 반으로 나누면 0 · 3 · 5 처럼 들쭉날쭉해진다).
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((v) => top / v <= 5) || Math.ceil(top / 5);
  const max = Math.ceil(top / step) * step;
  // 폰에서는 그림 폭을 줄여 글자가 작아지지 않게 한다(viewBox 를 화면 폭에 가깝게).
  const W = isPhone ? 340 : 560;
  const H = isPhone ? 190 : 170;
  const padL = 26;
  const padB = 22;
  const padT = 8;
  const plotH = H - padB - padT;
  const slot = (W - padL) / rows.length;
  const barW = Math.max(4, Math.min(12, slot / 3));
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const y = (v) => padT + plotH - (v / max) * plotH;
  const cur = hover == null ? null : rows[hover];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div style={chartHeadStyle}>
        {cur ? (
          <span>
            <strong style={{ color: colors.text }}>{cur.month}</strong> · 요청 {formatNumber(cur.requested)} · 완료 {formatNumber(cur.done)}
          </span>
        ) : (
          <span>막대에 손을 대면 그 달 숫자가 보입니다</span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }} role="img" aria-label="최근 12개월 보수 요청과 완료 건수">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={colors.line} strokeWidth="1" />
            <text x={padL - 6} y={y(t) + 3.5} fontSize="10" textAnchor="end" fill={colors.textFaint}>
              {t}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const cx = padL + slot * i + slot / 2;
          const hReq = (r.requested / max) * plotH;
          const hDone = (r.done / max) * plotH;
          return (
            <g key={r.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + slot * i} y={padT} width={slot} height={plotH + padB} fill={hover === i ? colors.raised : "transparent"} />
              {r.requested > 0 && <rect x={cx - barW - 1} y={y(r.requested)} width={barW} height={hReq} rx="2" fill={colors.accent} />}
              {r.done > 0 && <rect x={cx + 1} y={y(r.done)} width={barW} height={hDone} rx="2" fill={colors.ok} />}
              {(isPhone ? i % 3 === 2 : i % 2 === 1 || rows.length <= 6) && (
                <text x={cx} y={H - 6} fontSize="10" textAnchor="middle" fill={colors.textFaint}>
                  {Number(r.month.slice(5))}월
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div style={legendStyle}>
        <span style={legendItemStyle(false)}>
          <span style={{ ...legendDotStyle, background: colors.accent }} aria-hidden="true" />
          보수 요청
        </span>
        <span style={legendItemStyle(false)}>
          <span style={{ ...legendDotStyle, background: colors.ok }} aria-hidden="true" />
          완료
        </span>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const st = STATUS[status] || { text: status, tone: "neutral" };
  return <span style={badgeStyle(st.tone)}>{st.text}</span>;
}

function RepairTable({ items }) {
  return (
    <div style={tableWrapStyle}>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>시설</th>
            <th style={thStyle}>지역</th>
            <th style={thStyle}>상태</th>
            <th style={thStyle}>보수 요청</th>
            <th style={thStyle}>계획일</th>
            <th style={thStyle}>완료일</th>
            <th style={thStyle}>처리 부서 · 업체</th>
            <th style={thRightStyle}>비용</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.total_id} style={trStyle}>
              <td style={tdWrapStyle}>
                <div style={cellTitleStyle}>{it.fclt_nm || "(이름 없음)"}</div>
                <div style={cellSubStyle}>
                  {[it.inst_nm, CONDITION[it.facility_condition || "UNKNOWN"]].filter(Boolean).join(" · ")}
                </div>
              </td>
              <td style={tdWrapStyle}>{it.region || <span style={cellSubStyle}>지역 확인 불가</span>}</td>
              <td style={tdStyle}>
                <StatusBadge status={it.work_status} />
              </td>
              <td style={tdStyle}>
                <div>{it.inspected_date || "-"}</div>
                {it.days_open != null && <div style={cellSubStyle}>{formatNumber(it.days_open)}일째</div>}
              </td>
              <td style={tdStyle}>
                <div style={it.overdue ? { color: colors.danger, fontWeight: 600 } : null}>{it.plan_date || "-"}</div>
                {it.overdue && <div style={{ ...cellSubStyle, color: colors.danger }}>{formatNumber(it.overdue_days)}일 넘김</div>}
              </td>
              <td style={tdStyle}>
                <div>{it.complete_date || "-"}</div>
                {it.days_to_done != null && <div style={cellSubStyle}>{formatNumber(it.days_to_done)}일 걸림</div>}
              </td>
              <td style={tdWrapStyle}>{[it.dept_nm, it.vendor_nm].filter(Boolean).join(" · ") || "-"}</td>
              <td style={tdRightStyle}>{it.cost == null ? "-" : formatWon(it.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RepairCard({ item: it }) {
  return (
    <div style={repairCardStyle(it.overdue ? "danger" : it.work_status === "DONE" ? "ok" : "warn")}>
      <div style={repairCardHeadStyle}>
        <span style={cellTitleStyle}>{it.fclt_nm || "(이름 없음)"}</span>
        <StatusBadge status={it.work_status} />
      </div>
      <div style={cellSubStyle}>{[it.region, it.inst_nm].filter(Boolean).join(" · ") || "지역 확인 불가"}</div>
      <dl style={factsStyle}>
        <Fact name="보수 요청" value={`${it.inspected_date || "-"}${it.days_open != null ? ` (${it.days_open}일째)` : ""}`} />
        <Fact name="현장 상태" value={CONDITION[it.facility_condition || "UNKNOWN"]} />
        <Fact name="계획일" value={`${it.plan_date || "-"}${it.overdue ? ` (${it.overdue_days}일 넘김)` : ""}`} danger={it.overdue} />
        <Fact name="완료일" value={`${it.complete_date || "-"}${it.days_to_done != null ? ` (${it.days_to_done}일 걸림)` : ""}`} />
        <Fact name="처리 부서 · 업체" value={[it.dept_nm, it.vendor_nm].filter(Boolean).join(" · ") || "-"} />
        <Fact name="비용" value={it.cost == null ? "-" : formatWon(it.cost)} />
      </dl>
    </div>
  );
}

function Fact({ name, value, danger }) {
  return (
    <div style={factStyle}>
      <dt style={factNameStyle}>{name}</dt>
      <dd style={{ ...factValueStyle, color: danger ? colors.danger : colors.text }}>{value}</dd>
    </div>
  );
}

/** 원 단위 금액 → "150만 원" · "1.2억 원" */
function formatWon(v) {
  if (v == null) return "-";
  const n = Number(v);
  if (n >= 1e8) return `${(n / 1e8).toFixed(n >= 1e9 ? 0 : 1)}억 원`;
  if (n >= 1e4) return `${formatNumber(Math.round(n / 1e4))}만 원`;
  return `${formatNumber(n)}원`;
}

export default FacilityRepairPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };
const tileGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
  gap: "0.75rem",
});
const twoColStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))",
  gap: "1rem",
  alignItems: "stretch",
});
const panelCardStyle = { ...card, padding: "1.15rem", display: "flex", flexDirection: "column", gap: "0.85rem", minWidth: 0 };
const panelHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" };

const alertListStyle = { display: "flex", flexDirection: "column", gap: "0.5rem" };
const alertRowBase = {
  display: "flex",
  alignItems: "flex-start",
  gap: "0.6rem",
  padding: "0.75rem 0.95rem",
  borderRadius: "10px",
  fontSize: "0.86rem",
  lineHeight: 1.55,
  color: colors.text,
  overflowWrap: "anywhere",
};
const warnRowStyle = { ...alertRowBase, background: colors.warnSoft, border: `1px solid ${colors.warnLine}` };
const dangerRowStyle = { ...alertRowBase, background: colors.dangerSoft, border: `1px solid ${colors.dangerLine}` };
const okBoxStyle = { ...alertRowBase, alignItems: "center", background: colors.okSoft, border: `1px solid ${colors.okLine}` };
const noteBoxStyle = {
  padding: "1.2rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.84rem",
  textAlign: "center",
};
const emptyStyle = { padding: "1.1rem", textAlign: "center", color: colors.textFaint, fontSize: "0.84rem", borderRadius: "10px", background: colors.raised };
const codeStyle = { color: colors.accent, fontSize: "0.78rem", overflowWrap: "anywhere" };

const statusWrapStyle = { display: "flex", flexDirection: "column", gap: "0.7rem" };
const statusTrackStyle = { display: "flex", gap: "2px", height: "18px" };
const legendStyle = { display: "flex", flexWrap: "wrap", gap: "0.4rem 1rem" };
const legendItemStyle = (dim) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  fontSize: "0.8rem",
  color: dim ? colors.textFaint : colors.textSoft,
});
const legendDotStyle = { width: "10px", height: "10px", borderRadius: "3px", flex: "0 0 auto" };
const legendCountStyle = { color: colors.text, fontVariantNumeric: "tabular-nums" };
const legendNoteStyle = { fontSize: "0.72rem", color: colors.textFaint };
const chipRowStyle = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem" };

const regionListStyle = { display: "flex", flexDirection: "column", gap: "0.55rem" };
const regionRowStyle = { display: "flex", flexDirection: "column", gap: "0.25rem" };
const regionTextRowStyle = { display: "flex", justifyContent: "space-between", gap: "0.5rem", fontSize: "0.84rem" };
const regionNameStyle = { color: colors.text, fontWeight: 600, overflowWrap: "anywhere" };
const regionValueStyle = { color: colors.text, fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
const regionTotalStyle = { color: colors.textFaint, fontWeight: 400 };
const regionTrackStyle = { display: "flex", gap: "2px", height: "6px", borderRadius: "3px", background: colors.raised };
const regionFillStyle = { height: "100%", borderRadius: "3px" };

const chartHeadStyle = { fontSize: "0.78rem", color: colors.textFaint, minHeight: "1.2em" };

const tableWrapStyle = { width: "100%", overflowX: "auto" };
const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "900px", fontSize: "0.84rem" };
const thStyle = {
  textAlign: "left",
  padding: "0.55rem 0.7rem",
  color: colors.textFaint,
  fontWeight: 600,
  fontSize: "0.76rem",
  borderBottom: `1px solid ${colors.lineStrong}`,
  whiteSpace: "nowrap",
};
const thRightStyle = { ...thStyle, textAlign: "right" };
const trStyle = { borderBottom: `1px solid ${colors.line}` };
const tdStyle = { padding: "0.6rem 0.7rem", color: colors.textSoft, whiteSpace: "nowrap", verticalAlign: "top" };
const tdWrapStyle = { ...tdStyle, whiteSpace: "normal", minWidth: "120px" };
const tdRightStyle = { ...tdStyle, textAlign: "right", color: colors.text, fontWeight: 600, fontVariantNumeric: "tabular-nums" };
const cellTitleStyle = { color: colors.text, fontWeight: 600, overflowWrap: "anywhere" };
const cellSubStyle = { color: colors.textFaint, fontSize: "0.76rem" };

const cardListStyle = { display: "flex", flexDirection: "column", gap: "0.6rem" };
const repairCardStyle = (tone) => ({
  padding: "0.85rem 0.9rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  borderLeft: `3px solid ${tone === "danger" ? colors.danger : tone === "ok" ? colors.ok : colors.warn}`,
  display: "flex",
  flexDirection: "column",
  gap: "0.45rem",
  minWidth: 0,
});
const repairCardHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" };
const factsStyle = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.45rem 0.8rem", margin: 0 };
const factStyle = { display: "flex", flexDirection: "column", gap: "0.1rem", minWidth: 0 };
const factNameStyle = { fontSize: "0.72rem", color: colors.textFaint };
const factValueStyle = { margin: 0, fontSize: "0.82rem", fontWeight: 600, overflowWrap: "anywhere" };
