import React, { useState } from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, StatTile } from "./ui";

/**
 * DB 상태판(2026-12-23, 관리자 후보 1번).
 * GET /admin/db 한 번으로 그린다. 크기는 통계로 어림한 값이고(실제 파일 크기를 재면 60초가 걸린다),
 * 다른 계정의 쿼리는 서버 계정에 pg_read_all_stats 권한이 있어야 보인다(activity.scope).
 * 둘러보기에서는 서버가 계정 · 프로그램 이름 · 쿼리 글을 가려서 준다(화면은 그대로 그린다).
 */
function DbPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const ready = data && data.ready;
  const size = (data && data.size) || {};
  const conn = (data && data.connections) || {};
  const activity = (data && data.activity) || {};
  const stats = (data && data.stats) || {};
  const server = (data && data.server) || {};
  const alerts = (data && data.alerts) || [];
  const tables = (data && data.tables) || [];
  const schemas = size.schemas || [];
  const accounts = conn.by_account || [];
  const states = conn.by_state || [];
  const items = activity.items || [];

  const connTone = conn.used_pct == null ? "neutral" : conn.used_pct >= 90 ? "danger" : conn.used_pct >= 80 ? "warn" : "ok";
  const hitTone = stats.cache_hit_pct == null ? "neutral" : stats.cache_hit_pct < 95 ? "warn" : "ok";
  const busyCount = items.filter((it) => it.state === "active").length;

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="DB 상태"
        description="운영 DB(PostgreSQL)의 크기 · 연결 수 · 지금 도는 쿼리 · 캐시 적중률입니다. 30초 담아 두고 2분마다 뒤에서 다시 읽습니다."
        meta={data && data.checked_at ? `기준 시각 ${data.checked_at}` : null}
        actions={
          <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
            {loading ? "조회 중..." : "↻ 지금 다시 조회"}
          </button>
        }
      />

      {error && <div style={errorBoxStyle}>{error}</div>}
      {!data && loading && <div style={loadingBoxStyle}>DB 상태를 읽는 중입니다...</div>}
      {data && !ready && <div style={warnBoxStyle}>{data.message || "DB 상태를 읽지 못했습니다."}</div>}

      {ready && (
        <>
          <AlertList alerts={alerts} />

          <div style={tileGridStyle(isPhone)}>
            <StatTile
              label="DB 크기 (어림)"
              value={formatBytes(size.total_bytes)}
              sub={`표 ${formatNumber(size.table_count)}개 · 통계로 어림한 값`}
              tone="accent"
            />
            <StatTile
              label="연결"
              value={formatNumber(conn.used)}
              unit={conn.usable_connections ? `/ ${formatNumber(conn.usable_connections)}` : null}
              sub={conn.used_pct == null ? "최대 연결 수를 읽지 못했습니다" : `사용 ${conn.used_pct}% · 80% 넘으면 주의`}
              tone={connTone}
            />
            <StatTile
              label="캐시 적중률"
              value={stats.cache_hit_pct == null ? "-" : stats.cache_hit_pct.toFixed(2)}
              unit={stats.cache_hit_pct == null ? null : "%"}
              sub="메모리에서 바로 읽은 비율 · 95% 아래면 주의"
              tone={hitTone}
            />
            <StatTile
              label="지금 도는 쿼리"
              value={formatNumber(busyCount)}
              unit="개"
              sub={`잠금 대기 ${formatNumber(activity.lock_waits || 0)} · ${activity.scope === "all" ? "모든 계정" : "관리자 서버 계정만"}`}
              tone={activity.lock_waits > 0 || activity.long_running > 0 ? "warn" : "ok"}
            />
          </div>

          <div style={twoColStyle(isPhone)}>
            <section style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>연결</span>
                <span style={hint}>계정 · 프로그램별 연결 수</span>
              </div>
              <ConnMeter conn={conn} tone={connTone} />
              {states.length > 0 && (
                <div style={stateRowStyle}>
                  {states.map((s) => (
                    <span key={s.state} style={badgeStyle(s.state === "active" ? "brand" : "neutral")}>
                      {stateLabel(s.state)} {formatNumber(s.count)}
                    </span>
                  ))}
                </div>
              )}
              <BarList
                rows={accounts.map((a) => ({
                  key: `${a.usename}|${a.application_name}`,
                  title: a.usename + (a.is_self ? " (관리자 서버 계정)" : ""),
                  sub: a.application_name || "이름 없음",
                  value: a.count,
                  text: `${formatNumber(a.count)}개`,
                }))}
                emptyText="연결이 없습니다."
              />
              {conn.system_processes > 0 && (
                <span style={hint}>DB 자체 프로세스(자동 정리 등) {formatNumber(conn.system_processes)}개는 세지 않았습니다.</span>
              )}
            </section>

            <section style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>스키마별 크기</span>
                <span style={hint}>표 + 색인 + 큰 값 저장소(TOAST)</span>
              </div>
              <BarList
                rows={schemas.map((s) => ({
                  key: s.schema_name,
                  title: s.schema_name,
                  sub: `표 ${formatNumber(s.table_count)}개 · 약 ${formatCompactRows(s.est_rows)}줄`,
                  value: s.total_bytes,
                  text: formatBytes(s.total_bytes),
                }))}
                emptyText="크기를 읽지 못했습니다."
              />
            </section>
          </div>

          <section style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>지금 도는 쿼리 ({formatNumber(items.length)}개)</span>
              <span style={hint}>쉬고 있지 않은 연결을 오래된 순서로 20개까지 보여 줍니다</span>
            </div>
            {activity.scope !== "all" && (
              <div style={noteBoxStyle}>
                다른 계정의 쿼리는 서버 계정에 <code style={codeStyle}>pg_read_all_stats</code> 권한이 있어야 보입니다.
                지금은 관리자 서버 계정 자신의 연결만 보입니다. 권한 스크립트는{" "}
                <code style={codeStyle}>sj-lab/db/admin/admin_grant_read_all_stats.sql</code> 이고 실행은 DB 담당자가 합니다.
              </div>
            )}
            {items.length === 0 ? (
              <div style={emptyStyle}>지금 도는 쿼리가 없습니다.</div>
            ) : isPhone ? (
              <div style={cardListStyle}>
                {items.map((it) => (
                  <div key={it.pid} style={mobileCardStyle}>
                    <div style={mobileHeadStyle}>
                      <span style={badgeStyle(stateTone(it))}>{stateLabel(it.state)}</span>
                      <strong style={durStyle}>{formatDuration(it.state === "active" ? it.running_sec : it.xact_sec || it.running_sec)}</strong>
                    </div>
                    <span style={mobileMetaStyle}>
                      {it.usename} · {it.application_name || "이름 없음"} · pid {it.pid}
                      {it.wait_event ? ` · 기다림 ${it.wait_event}` : ""}
                    </span>
                    {it.query && <code style={queryStyle}>{it.query}</code>}
                  </div>
                ))}
              </div>
            ) : (
              <div style={tableWrapStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>상태</th>
                      <th style={thRightStyle}>걸린 시간</th>
                      <th style={thStyle}>계정 · 프로그램</th>
                      <th style={thStyle}>기다림</th>
                      <th style={thStyle}>쿼리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => (
                      <tr key={it.pid} style={trStyle}>
                        <td style={tdStyle}>
                          <span style={badgeStyle(stateTone(it))}>{stateLabel(it.state)}</span>
                          {it.blocked && <span style={{ ...badgeStyle("danger"), marginLeft: "0.3rem" }}>잠금 대기</span>}
                        </td>
                        <td style={tdRightStyle}>
                          {formatDuration(it.state === "active" ? it.running_sec : it.xact_sec || it.running_sec)}
                        </td>
                        <td style={tdStyle}>
                          <div style={cellTitleStyle}>{it.usename}</div>
                          <span style={cellSubStyle}>{it.application_name || "이름 없음"} · pid {it.pid}</span>
                        </td>
                        <td style={tdStyle}>{it.wait_event ? `${it.wait_event_type} · ${it.wait_event}` : "-"}</td>
                        <td style={tdQueryStyle}>
                          <code style={queryStyle}>{it.query || "-"}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>큰 표 {formatNumber(tables.length)}개</span>
              <span style={hint}>정리 대기는 지워졌지만 아직 정리(VACUUM)되지 않은 줄의 비율입니다</span>
            </div>
            {isPhone ? (
              <div style={cardListStyle}>
                {tables.map((t) => (
                  <div key={`${t.schema_name}.${t.table_name}`} style={mobileCardStyle}>
                    <div style={mobileHeadStyle}>
                      <code style={tableNameStyle}>
                        {t.schema_name}.{t.table_name}
                      </code>
                      <strong style={durStyle}>{formatBytes(t.total_bytes)}</strong>
                    </div>
                    <span style={mobileMetaStyle}>
                      약 {formatCompactRows(t.est_rows)}줄 · 색인 {formatBytes(t.index_bytes)} · 정리 대기{" "}
                      {t.dead_pct == null ? "-" : `${t.dead_pct}%`}
                    </span>
                    <span style={mobileMetaStyle}>마지막 정리 {t.last_vacuum_at || "-"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={tableWrapStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>표</th>
                      <th style={thRightStyle}>줄 수(어림)</th>
                      <th style={thRightStyle}>전체</th>
                      <th style={thRightStyle}>표</th>
                      <th style={thRightStyle}>색인</th>
                      <th style={thRightStyle}>정리 대기</th>
                      <th style={thStyle}>마지막 정리</th>
                      <th style={thStyle}>마지막 통계 갱신</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tables.map((t) => (
                      <tr key={`${t.schema_name}.${t.table_name}`} style={trStyle}>
                        <td style={tdStyle}>
                          <code style={tableNameStyle}>
                            {t.schema_name}.{t.table_name}
                          </code>
                        </td>
                        <td style={tdRightStyle}>{t.est_rows == null ? "-" : formatNumber(t.est_rows)}</td>
                        <td style={tdRightStyle}>{formatBytes(t.total_bytes)}</td>
                        <td style={tdNumSoftStyle}>{formatBytes(t.table_bytes)}</td>
                        <td style={tdNumSoftStyle}>{formatBytes(t.index_bytes)}</td>
                        <td style={tdNumSoftStyle}>
                          {t.dead_pct == null ? "-" : t.needs_vacuum ? (
                            <span style={badgeStyle("warn")}>{t.dead_pct}%</span>
                          ) : (
                            `${t.dead_pct}%`
                          )}
                        </td>
                        <td style={tdMonoStyle}>{t.last_vacuum_at || "-"}</td>
                        <td style={tdMonoStyle}>{t.last_analyze_at || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>서버 · 누적 통계</span>
              <span style={hint}>
                누적 값은 {stats.stats_reset_at ? `${stats.stats_reset_at} 이후` : "통계를 마지막으로 초기화한 뒤(또는 DB 를 켠 뒤)"}의 합계입니다
              </span>
            </div>
            <div style={factGridStyle(isPhone)}>
              <Fact title="버전" value={server.version ? `PostgreSQL ${String(server.version).split(" ")[0]}` : "-"} />
              <Fact
                title="DB 를 켠 시각"
                value={server.started_at || "-"}
                sub={server.uptime_hours == null ? null : `${formatUptime(server.uptime_hours)} 동안 켜져 있음`}
              />
              <Fact
                title="처리한 트랜잭션"
                value={formatNumber(stats.commits)}
                sub={stats.rollback_pct == null ? null : `되돌림 ${formatNumber(stats.rollbacks)}건 (${stats.rollback_pct}%)`}
              />
              <Fact title="교착(deadlock)" value={`${formatNumber(stats.deadlocks)}건`} />
              <Fact
                title="임시 파일"
                value={`${formatNumber(stats.temp_files)}개`}
                sub={`${formatBytes(stats.temp_bytes)} · 메모리가 모자라 디스크에 쓴 정렬 · 묶음`}
              />
              <Fact
                title="느린 쿼리 순위"
                value={data.slow_query_ready ? "켜짐" : "꺼짐"}
                sub={data.slow_query_ready ? "pg_stat_statements" : "pg_stat_statements 확장이 없습니다(설치는 DB 담당자)"}
              />
            </div>
            {(data.extensions || []).length > 0 && (
              <span style={hint}>설치된 확장: {(data.extensions || []).join(" · ")}</span>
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
        <span>연결 · 잠금 · 캐시 · 정리 대기에서 눈여겨볼 일이 없습니다.</span>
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

/** 연결 사용량 막대. 80% · 90% 자리에 눈금을 둔다. */
function ConnMeter({ conn, tone }) {
  if (conn.used_pct == null) return null;
  const pct = Math.min(100, Math.max(0, conn.used_pct));
  const fill = tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : colors.ok;
  return (
    <div style={meterWrapStyle}>
      <div style={meterTrackStyle} role="img" aria-label={`연결 ${conn.used} / ${conn.usable_connections}, ${conn.used_pct}%`}>
        <div style={{ ...meterFillStyle, width: `${pct}%`, background: fill }} />
        <span style={{ ...meterTickStyle, left: "80%" }} aria-hidden="true" />
        <span style={{ ...meterTickStyle, left: "90%" }} aria-hidden="true" />
      </div>
      <div style={meterLabelRowStyle}>
        <span>
          {formatNumber(conn.used)} / {formatNumber(conn.usable_connections)} ({conn.used_pct}%)
        </span>
        <span>
          최대 {formatNumber(conn.max_connections)} · 관리용 예약 {formatNumber(conn.reserved_connections)}
        </span>
      </div>
    </div>
  );
}

/** 이름 + 가로 막대 + 값. 한 가지 색(크기)만 쓴다. */
function BarList({ rows, emptyText }) {
  const [hoverKey, setHoverKey] = useState(null);
  if (!rows.length) return <div style={emptyStyle}>{emptyText}</div>;
  const max = Math.max(...rows.map((r) => Number(r.value) || 0), 1);
  return (
    <div style={barListStyle}>
      {rows.map((r) => (
        <div
          key={r.key}
          style={barRowStyle(hoverKey === r.key)}
          onMouseEnter={() => setHoverKey(r.key)}
          onMouseLeave={() => setHoverKey(null)}
          title={`${r.title} · ${r.text}`}
        >
          <div style={barTextRowStyle}>
            <span style={barTitleStyle}>
              {r.title}
              {r.sub && <span style={barSubStyle}> {r.sub}</span>}
            </span>
            <strong style={barValueStyle}>{r.text}</strong>
          </div>
          <div style={barTrackStyle}>
            <div style={{ ...barFillStyle, width: `${Math.max(1.5, (100 * (Number(r.value) || 0)) / max)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Fact({ title, value, sub }) {
  return (
    <div style={factStyle}>
      <span style={label}>{title}</span>
      <strong style={factValueStyle}>{value}</strong>
      {sub && <span style={factSubStyle}>{sub}</span>}
    </div>
  );
}

function stateLabel(state) {
  if (state === "active") return "도는 중";
  if (state === "idle") return "쉬는 중";
  if (state === "idle in transaction") return "트랜잭션 연 채 멈춤";
  if (state === "idle in transaction (aborted)") return "오류 난 트랜잭션";
  if (state === "unknown") return "상태 확인 불가";
  return state || "-";
}

function stateTone(it) {
  if (it.blocked) return "danger";
  if (it.state === "active") return it.running_sec >= 60 ? "warn" : "brand";
  if (it.state && it.state.startsWith("idle in transaction")) return it.xact_sec >= 300 ? "warn" : "neutral";
  return "neutral";
}

export function formatBytes(value) {
  const n = Number(value);
  if (value == null || !Number.isFinite(n)) return "-";
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}

function formatCompactRows(value) {
  const n = Number(value);
  if (value == null || !Number.isFinite(n)) return "-";
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)}억`;
  if (n >= 1e4) return `${(n / 1e4).toFixed(n >= 1e6 ? 0 : 1)}만`;
  return n.toLocaleString("ko-KR");
}

function formatDuration(sec) {
  const s = Number(sec);
  if (!Number.isFinite(s)) return "-";
  if (s < 1) return "1초 미만";
  if (s < 60) return `${Math.round(s)}초`;
  if (s < 3600) return `${Math.floor(s / 60)}분 ${Math.round(s % 60)}초`;
  return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
}

function formatUptime(hours) {
  const h = Number(hours);
  if (!Number.isFinite(h)) return "-";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}분`;
  if (h < 48) {
    const whole = Math.floor(h);
    const min = Math.round((h - whole) * 60);
    return min > 0 ? `${whole}시간 ${min}분` : `${whole}시간`;
  }
  return `${Math.floor(h / 24)}일`;
}

export default DbPanel;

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
  alignItems: "start",
});

const panelCardStyle = {
  ...card,
  padding: "1.15rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.85rem",
  minWidth: 0,
};

const panelHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.4rem",
};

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
};

const warnRowStyle = { ...alertRowBase, background: colors.warnSoft, border: `1px solid ${colors.warnLine}` };
const dangerRowStyle = { ...alertRowBase, background: colors.dangerSoft, border: `1px solid ${colors.dangerLine}` };
const okBoxStyle = { ...alertRowBase, alignItems: "center", background: colors.okSoft, border: `1px solid ${colors.okLine}` };

const meterWrapStyle = { display: "flex", flexDirection: "column", gap: "0.4rem" };

const meterTrackStyle = {
  position: "relative",
  height: "12px",
  borderRadius: "6px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  overflow: "hidden",
};

const meterFillStyle = { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: "6px" };

const meterTickStyle = {
  position: "absolute",
  top: 0,
  bottom: 0,
  width: "2px",
  background: colors.surface,
};

const meterLabelRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: "0.3rem",
  fontSize: "0.78rem",
  color: colors.textFaint,
  fontVariantNumeric: "tabular-nums",
};

const stateRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.35rem" };

const barListStyle = { display: "flex", flexDirection: "column", gap: "0.2rem" };

const barRowStyle = (hover) => ({
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
  padding: "0.45rem 0.5rem",
  borderRadius: "8px",
  background: hover ? colors.raised : "transparent",
});

const barTextRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "0.6rem",
  minWidth: 0,
};

const barTitleStyle = {
  fontSize: "0.84rem",
  color: colors.text,
  fontWeight: 600,
  minWidth: 0,
  overflowWrap: "anywhere",
};

const barSubStyle = { fontSize: "0.76rem", color: colors.textFaint, fontWeight: 400 };

const barValueStyle = {
  fontSize: "0.84rem",
  color: colors.text,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
};

const barTrackStyle = { height: "6px", borderRadius: "3px", background: colors.raised };
const barFillStyle = { height: "100%", borderRadius: "3px", background: colors.accent };

const noteBoxStyle = {
  padding: "0.7rem 0.9rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.8rem",
  lineHeight: 1.6,
  overflowWrap: "anywhere",
};

const emptyStyle = {
  padding: "1.1rem",
  textAlign: "center",
  color: colors.textFaint,
  fontSize: "0.84rem",
  borderRadius: "10px",
  background: colors.raised,
};

const tableWrapStyle = { width: "100%", overflowX: "auto" };
const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "760px", fontSize: "0.84rem" };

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
const tdStyle = { padding: "0.6rem 0.7rem", color: colors.textSoft, whiteSpace: "nowrap", verticalAlign: "top" };
const tdRightStyle = { ...tdStyle, textAlign: "right", fontWeight: 600, color: colors.text, fontVariantNumeric: "tabular-nums" };
const tdNumSoftStyle = { ...tdStyle, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const tdMonoStyle = { ...tdStyle, fontSize: "0.78rem", color: colors.textFaint, fontFamily: '"SFMono-Regular", Consolas, monospace' };
const tdQueryStyle = { ...tdStyle, whiteSpace: "normal", minWidth: "280px", width: "50%" };

const cellTitleStyle = { color: colors.text, fontWeight: 600 };
const cellSubStyle = { color: colors.textFaint, fontSize: "0.76rem" };

const codeStyle = { color: colors.accent, fontSize: "0.78rem" };
const tableNameStyle = { color: colors.accent, fontSize: "0.8rem", overflowWrap: "anywhere" };

const queryStyle = {
  display: "block",
  fontFamily: '"SFMono-Regular", Consolas, monospace',
  fontSize: "0.76rem",
  lineHeight: 1.5,
  color: colors.textSoft,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  maxHeight: "6.2em",
  overflow: "hidden",
};

const cardListStyle = { display: "flex", flexDirection: "column", gap: "0.55rem" };

const mobileCardStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.35rem",
  padding: "0.75rem 0.85rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  minWidth: 0,
};

const mobileHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", minWidth: 0 };
const mobileMetaStyle = { fontSize: "0.78rem", color: colors.textFaint, overflowWrap: "anywhere" };
const durStyle = { fontSize: "0.88rem", color: colors.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };

const factGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(3, minmax(0, 1fr))",
  gap: "0.65rem",
});

const factStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.25rem",
  padding: "0.7rem 0.85rem",
  borderRadius: "10px",
  background: colors.raised,
  minWidth: 0,
};

const factValueStyle = { fontSize: "1rem", color: colors.text, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" };
const factSubStyle = { fontSize: "0.76rem", color: colors.textFaint, lineHeight: 1.5 };

const loadingBoxStyle = {
  padding: "1.4rem",
  textAlign: "center",
  borderRadius: "12px",
  background: colors.surface,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.9rem",
};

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
