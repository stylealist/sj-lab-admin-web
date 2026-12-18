import React, { useLayoutEffect, useRef, useState } from "react";
import { formatNumber } from "../api";
import { card, chip, chipOn, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";

const DAY_OPTIONS = [7, 14, 30];

/**
 * 사이트 접속 현황(2026-12-18) — 다섯 사이트의 로그인 확인 코드가 사이트를 열 때 한 번 보내는 기록.
 * 방문자 수는 그날만 쓰는 익명 값으로 센다(서버 sj-lab-admin VisitRecorder) — "방문자" 는 하루 단위이고
 * 기간 값은 일별 방문자의 합이다. 아이디 · IP 칸이 있으면(identity_ready) "누가 들어왔나" 와
 * "최근 접속" 목록이 함께 온다. 화면에서 지우는 기능은 없다(2026-12-18 사용자 요청). 일반계정은 서버가 가려 보낸다.
 */
function VisitsPanel({ data, days, onChangeDays, loading, error, onRefresh, isTour }) {
  const isPhone = useIsPhone();
  const ready = data && data.ready;
  const summary = (data && data.summary) || {};
  const daily = (data && data.daily) || [];
  const bySite = (data && data.by_site) || [];
  const signedSites = bySite.filter((row) => row.site !== "login");
  const loginRow = bySite.find((row) => row.site === "login");

  return (
    <div style={wrapStyle}>
      <div style={topRowStyle(isPhone)}>
        <div>
          <h2 style={pageTitleStyle}>접속 현황</h2>
          <p style={hint}>
            허브 · 지도 · 임장 노트 · API 센터 · 관리자 페이지를 연 횟수와 방문자 수입니다. 로그인한 사람은
            아이디와 IP를, 로그인 화면만 본 사람은 IP를 남깁니다.
            {data && data.checked_at ? ` · 조회 시각 ${data.checked_at}` : ""}
          </p>
        </div>
        <div style={controlsStyle}>
          {DAY_OPTIONS.map((d) => (
            <button key={d} type="button" style={days === d ? chipOn : chip} onClick={() => onChangeDays(d)}>
              최근 {d}일
            </button>
          ))}
          <button type="button" style={ghostButton} onClick={onRefresh} disabled={loading}>
            {loading ? "조회 중..." : "↻ 새로고침"}
          </button>
        </div>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}

      {data && !ready && <div style={warnBoxStyle}>{data.message || "접속 기록을 조회할 수 없습니다."}</div>}

      {ready && (
        <>
          <div style={kpiGridStyle(isPhone)}>
            <KpiCard title="오늘 페이지 열람" value={formatNumber(summary.today_views)} sub={`오늘 방문자 ${formatNumber(summary.today_visitors)}명`} accent={colors.accent} />
            <KpiCard title={`최근 ${days}일 열람`} value={formatNumber(summary.period_views)} sub={`일별 방문자 합 ${formatNumber(summary.period_visitor_days)}명`} accent={colors.teal} />
            <KpiCard title="폰에서 연 비율" value={`${summary.mobile_rate || 0}%`} sub={`폰 ${formatNumber(summary.period_mobile_views)} · 데스크톱 ${formatNumber(summary.period_desktop_views)}`} accent={colors.brandLight} />
            <KpiCard title="로그인 화면 본 수" value={formatNumber(summary.period_login_views)} sub={`오늘 ${formatNumber(summary.today_login_views)}회 · 최근 ${days}일`} accent={colors.warn} />
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>일별 추세 (최근 {days}일)</span>
              <span style={legendRowStyle}>
                <LegendItem color={colors.accent} text="페이지 열람" />
                <LegendItem color={colors.teal} text="방문자" />
              </span>
            </div>
            <DailyVisitChart rows={daily} />
          </div>

          <div style={twoColStyle(isPhone)}>
            <div style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>사이트별 열람</span>
                <span style={hint}>최근 {days}일</span>
              </div>
              <SiteBars rows={signedSites} />
            </div>

            <div style={panelCardStyle}>
              <div style={panelHeadStyle}>
                <span style={sectionTitle}>기기와 로그인</span>
                <span style={hint}>최근 {days}일</span>
              </div>
              <DeviceBar mobile={Number(summary.period_mobile_views || 0)} desktop={Number(summary.period_desktop_views || 0)} />
              <div style={funnelStyle}>
                <FunnelRow title="로그인 화면을 본 수" value={summary.period_login_views} sub={`하루 단위 방문자 합 ${formatNumber(summary.period_login_visitor_days)}명`} />
                <FunnelRow title="로그인한 뒤 사이트를 연 방문자" value={summary.period_visitor_days} sub="하루 단위 방문자 합" />
              </div>
              <p style={noteStyle}>
                로그인 화면은 폼이 실제로 보일 때만 셉니다. 이미 로그인해 있어 바로 넘어간 경우는 세지 않습니다.
                {loginRow ? ` 마지막으로 본 시각 ${loginRow.last_at || "-"}.` : ""}
              </p>
            </div>
          </div>

          {data.identity_ready ? (
            <>
              <PeopleCard rows={data.people || []} days={days} viewerIp={data.viewer_ip} isTour={isTour} isPhone={isPhone} />
              <RecentCard rows={data.recent || []} isPhone={isPhone} />
            </>
          ) : (
            <div style={warnBoxStyle}>
              아이디 · IP 칸이 아직 없어 누가 들어왔는지는 보이지 않습니다. sj-lab/db/stats/stats_site_visit_identity.sql 을
              실행하면 그때부터 함께 남습니다(재시작 필요 없음).
            </div>
          )}

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>표로 보기</span>
              <span style={hint}>
                {summary.first_date ? `기록 시작 ${summary.first_date}` : "아직 쌓인 기록이 없습니다"}
              </span>
            </div>
            <div style={tableWrapStyle}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>날짜</th>
                    <th style={thRightStyle}>페이지 열람</th>
                    <th style={thRightStyle}>방문자</th>
                    <th style={thRightStyle}>폰 열람</th>
                    <th style={thRightStyle}>로그인 화면</th>
                  </tr>
                </thead>
                <tbody>
                  {[...daily].reverse().map((row) => (
                    <tr key={row.visit_date} style={trStyle}>
                      <td style={tdMonoStyle}>{row.visit_date}</td>
                      <td style={tdRightStyle}>{formatNumber(row.views)}</td>
                      <td style={tdRightStyle}>{formatNumber(row.visitors)}</td>
                      <td style={tdRightStyle}>{formatNumber(row.mobile_views)}</td>
                      <td style={tdRightStyle}>{formatNumber(row.login_views)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** 누가 들어왔나: 아이디 + IP 묶음별. 내 IP 와 같은 줄은 "내 IP" 로 표시하고 빼고 볼 수 있다. */
function PeopleCard({ rows, days, viewerIp, isTour, isPhone }) {
  const [externalOnly, setExternalOnly] = useState(false);
  const shown = externalOnly ? rows.filter((row) => !row.mine) : rows;
  const mineCount = rows.filter((row) => row.mine).length;
  return (
    <div style={panelCardStyle}>
      <div style={panelHeadStyle}>
        <span style={sectionTitle}>누가 들어왔나 (최근 {days}일)</span>
        <span style={controlsStyle}>
          <button type="button" style={externalOnly ? chip : chipOn} onClick={() => setExternalOnly(false)}>
            전체 {formatNumber(rows.length)}
          </button>
          <button type="button" style={externalOnly ? chipOn : chip} onClick={() => setExternalOnly(true)}>
            내 IP 빼고 {formatNumber(rows.length - mineCount)}
          </button>
        </span>
      </div>
      <p style={noteStyle}>
        로그인한 사람은 아이디와 IP를 함께 묶어 셉니다. 체험용 계정 demo 를 여러 사람이 같이 쓰기 때문입니다.
        {viewerIp ? ` 지금 보고 있는 곳의 IP는 ${viewerIp} 입니다.` : ""}
        {isTour ? " 일반계정 화면이라 아이디는 가명으로, IP는 앞 두 자리만 보입니다." : ""}
      </p>
      {shown.length === 0 ? (
        <div style={emptyTextStyle}>이 기간에 남은 기록이 없습니다.</div>
      ) : isPhone ? (
        // 폰에서는 표를 옆으로 밀면 IP 가 화면 밖에 숨는다 — 줄마다 세워 보여 준다.
        <div style={phoneListStyle}>
          {shown.map((row, idx) => (
            <div key={`${row.username || ""}|${row.client_ip || ""}|${idx}`} style={phoneItemStyle}>
              <div style={phoneLineStyle}>
                <span style={phoneNameStyle}>{row.username ? row.username : <span style={mutedStyle}>로그인 전</span>}</span>
                <span style={phoneNumStyle}>
                  {formatNumber(row.views)}회 · {formatNumber(row.days)}일
                </span>
              </div>
              <div style={phoneIpStyle}>
                {row.client_ip || "-"}
                {row.mine && <span style={mineBadgeStyle}>내 IP</span>}
              </div>
              <div style={phoneSubStyle}>
                {(row.site_labels || []).join(" · ")}
                {row.used_mobile ? " · 폰" : ""} · 마지막 {row.last_at || "-"}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={tableWrapStyle}>
          <table style={peopleTableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>아이디</th>
                <th style={thStyle}>IP</th>
                <th style={thRightStyle}>열람</th>
                <th style={thRightStyle}>들어온 날</th>
                <th style={thStyle}>연 곳</th>
                <th style={thStyle}>마지막</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row, idx) => (
                <tr key={`${row.username || ""}|${row.client_ip || ""}|${idx}`} style={trStyle}>
                  <td style={tdStyle}>
                    {row.username ? row.username : <span style={mutedStyle}>로그인 전</span>}
                  </td>
                  <td style={tdMonoStyle}>
                    {row.client_ip || "-"}
                    {row.mine && <span style={mineBadgeStyle}>내 IP</span>}
                  </td>
                  <td style={tdRightStyle}>{formatNumber(row.views)}</td>
                  <td style={tdRightStyle}>{formatNumber(row.days)}일</td>
                  <td style={tdWrapStyle}>
                    {(row.site_labels || []).join(" · ")}
                    {row.used_mobile ? " · 폰" : ""}
                  </td>
                  <td style={tdMonoStyle}>{row.last_at || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** 최근 접속 건별 100건 — 길어서 접어 둔다. */
function RecentCard({ rows, isPhone }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={panelCardStyle}>
      <div style={panelHeadStyle}>
        <span style={sectionTitle}>최근 접속 {formatNumber(rows.length)}건</span>
        <button type="button" style={ghostButton} onClick={() => setOpen((v) => !v)}>
          {open ? "접기" : "펼치기"}
        </button>
      </div>
      {open &&
        (rows.length === 0 ? (
          <div style={emptyTextStyle}>아직 쌓인 기록이 없습니다.</div>
        ) : isPhone ? (
          <div style={phoneListStyle}>
            {rows.map((row, idx) => (
              <div key={`${row.visited_at}|${idx}`} style={phoneItemStyle}>
                <div style={phoneLineStyle}>
                  <span style={phoneNameStyle}>{row.username ? row.username : <span style={mutedStyle}>로그인 전</span>}</span>
                  <span style={phoneNumStyle}>{row.label || row.site}</span>
                </div>
                <div style={phoneIpStyle}>
                  {row.client_ip || "-"}
                  {row.mine && <span style={mineBadgeStyle}>내 IP</span>}
                </div>
                <div style={phoneSubStyle}>
                  {row.visited_at} · {row.is_mobile ? "폰" : "데스크톱"}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={tableWrapStyle}>
            <table style={peopleTableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>시각</th>
                  <th style={thStyle}>사이트</th>
                  <th style={thStyle}>아이디</th>
                  <th style={thStyle}>IP</th>
                  <th style={thStyle}>기기</th>
                  <th style={thStyle}>경로</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.visited_at}|${idx}`} style={trStyle}>
                    <td style={tdMonoStyle}>{row.visited_at}</td>
                    <td style={tdStyle}>{row.label || row.site}</td>
                    <td style={tdStyle}>{row.username ? row.username : <span style={mutedStyle}>-</span>}</td>
                    <td style={tdMonoStyle}>
                      {row.client_ip || "-"}
                      {row.mine && <span style={mineBadgeStyle}>내 IP</span>}
                    </td>
                    <td style={tdStyle}>{row.is_mobile ? "폰" : "데스크톱"}</td>
                    <td style={tdMonoStyle}>{row.path || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </div>
  );
}

/** 일별 열람(막대) + 방문자(막대 안쪽의 좁은 막대). 두 값 모두 "건수" 라 축 하나를 함께 쓴다. */
function DailyVisitChart({ rows }) {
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
    return <p style={emptyTextStyle}>일별 기록이 없습니다.</p>;
  }

  const height = 210;
  const padLeft = 42;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 34;
  const plotW = Math.max(120, width - padLeft - padRight);
  const plotH = height - padTop - padBottom;
  const maxViews = Math.max(1, ...rows.map((r) => Number(r.views || 0)));
  const slotW = plotW / rows.length;
  const barW = Math.max(6, Math.min(28, slotW * 0.62));
  const innerW = Math.max(3, barW * 0.45);
  const labelEvery = Math.max(1, Math.ceil(52 / Math.max(1, slotW)));
  const yTicks = [0, Math.ceil(maxViews / 2), maxViews];
  const baseY = padTop + plotH;

  return (
    <div ref={wrapRef} style={{ width: "100%", minWidth: 0 }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="일별 페이지 열람과 방문자 차트">
        {yTicks.map((tick, idx) => {
          const y = baseY - (tick / maxViews) * plotH;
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
          const views = Number(row.views || 0);
          const visitors = Number(row.visitors || 0);
          const viewH = (views / maxViews) * plotH;
          const visitH = (visitors / maxViews) * plotH;
          const cx = padLeft + idx * slotW + slotW / 2;
          // 끝(오늘)에서부터 띄워 센다. 앞에서 세고 마지막을 따로 붙이면 폰에서 두 날짜가 겹친다(2026-12-18 실측).
          const showLabel = (rows.length - 1 - idx) % labelEvery === 0;
          return (
            <g key={row.visit_date || idx}>
              <title>
                {row.visit_date}: 열람 {formatNumber(views)}회 · 방문자 {formatNumber(visitors)}명 · 폰 {formatNumber(row.mobile_views)}회 · 로그인 화면 {formatNumber(row.login_views)}회
              </title>
              {/* 마우스를 올릴 자리는 막대보다 넓게 */}
              <rect x={padLeft + idx * slotW} y={padTop} width={slotW} height={plotH} fill="transparent" />
              {views > 0 && (
                <rect x={cx - barW / 2} y={baseY - Math.max(3, viewH)} width={barW} height={Math.max(3, viewH)} rx="4" fill={colors.accent} opacity="0.85" />
              )}
              {visitors > 0 && (
                <rect
                  x={cx - innerW / 2}
                  y={baseY - Math.max(3, visitH)}
                  width={innerW}
                  height={Math.max(3, visitH)}
                  rx="2"
                  fill={colors.teal}
                  stroke={colors.surfaceSolid}
                  strokeWidth="2"
                />
              )}
              {showLabel && (
                <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill={colors.textFaint}>
                  {String(row.visit_date || "").slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function SiteBars({ rows }) {
  if (!rows || rows.length === 0) {
    return <p style={emptyTextStyle}>선택 기간에 기록이 없습니다.</p>;
  }
  const max = Math.max(1, ...rows.map((r) => Number(r.views || 0)));
  const total = rows.reduce((sum, r) => sum + Number(r.views || 0), 0);
  return (
    <div style={siteListStyle}>
      {rows.map((row) => {
        const views = Number(row.views || 0);
        const share = total > 0 ? Math.round((views * 1000) / total) / 10 : 0;
        return (
          <div key={row.site} style={siteRowStyle} title={`${row.label}: 열람 ${formatNumber(views)}회 · 방문자 합 ${formatNumber(row.visitor_days)}명 · 폰 ${formatNumber(row.mobile_views)}회`}>
            <div style={siteHeadStyle}>
              <span style={siteNameStyle}>{row.label}</span>
              <span style={siteNumStyle}>
                {formatNumber(views)}회 · {share}%
              </span>
            </div>
            <div style={trackStyle}>
              <div style={{ ...fillStyle, width: `${Math.max(2, (views / max) * 100)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DeviceBar({ mobile, desktop }) {
  const total = mobile + desktop;
  if (total === 0) {
    return <p style={emptyTextStyle}>기기 기록이 없습니다.</p>;
  }
  const mobilePct = Math.round((mobile * 1000) / total) / 10;
  const desktopPct = Math.round((1000 - mobilePct * 10)) / 10;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <div style={deviceTrackStyle} role="img" aria-label={`폰 ${mobilePct}% 데스크톱 ${desktopPct}%`}>
        {mobile > 0 && <div style={{ ...deviceSegStyle, width: `${mobilePct}%`, background: colors.brandLight }} title={`폰 ${formatNumber(mobile)}회`} />}
        {desktop > 0 && <div style={{ ...deviceSegStyle, width: `${desktopPct}%`, background: colors.accent }} title={`데스크톱 ${formatNumber(desktop)}회`} />}
      </div>
      <span style={legendRowStyle}>
        <LegendItem color={colors.brandLight} text={`폰 ${mobilePct}% (${formatNumber(mobile)}회)`} />
        <LegendItem color={colors.accent} text={`데스크톱 ${desktopPct}% (${formatNumber(desktop)}회)`} />
      </span>
    </div>
  );
}

function FunnelRow({ title, value, sub }) {
  return (
    <div style={funnelRowStyle}>
      <span style={label}>{title}</span>
      <strong style={funnelNumStyle}>{formatNumber(value)}</strong>
      <span style={subTextStyle}>{sub}</span>
    </div>
  );
}

function LegendItem({ color, text }) {
  return (
    <span style={legendItemStyle}>
      <span style={{ ...legendSwatchStyle, background: color }} />
      {text}
    </span>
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

export default VisitsPanel;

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

const kpiCardStyle = { ...card, padding: "0.95rem 1.05rem", display: "flex", flexDirection: "column", gap: "0.28rem", minWidth: 0 };
const kpiNumStyle = { fontSize: "1.5rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" };
const subTextStyle = { fontSize: "0.76rem", color: colors.textFaint, wordBreak: "keep-all", overflowWrap: "anywhere" };

const panelCardStyle = { ...card, padding: "1.15rem", display: "flex", flexDirection: "column", gap: "0.85rem", minWidth: 0 };
const panelHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" };

const twoColStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))",
  gap: "1.15rem",
});

const legendRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.8rem" };
const legendItemStyle = { display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.78rem", color: colors.textSoft };
const legendSwatchStyle = { width: "10px", height: "10px", borderRadius: "3px", display: "inline-block" };

const siteListStyle = { display: "flex", flexDirection: "column", gap: "0.7rem" };
const siteRowStyle = { display: "flex", flexDirection: "column", gap: "0.3rem" };
const siteHeadStyle = { display: "flex", justifyContent: "space-between", gap: "0.5rem", fontSize: "0.84rem" };
const siteNameStyle = { color: colors.text, fontWeight: 600 };
const siteNumStyle = { color: colors.textSoft, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
const trackStyle = { height: "8px", borderRadius: "999px", background: colors.raised, overflow: "hidden" };
const fillStyle = { height: "100%", borderRadius: "999px", background: colors.accent };

const deviceTrackStyle = { display: "flex", gap: "2px", height: "14px", borderRadius: "999px", overflow: "hidden", background: colors.raised };
const deviceSegStyle = { height: "100%" };

const funnelStyle = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.6rem" };
const funnelRowStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.2rem",
  padding: "0.7rem 0.8rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  minWidth: 0,
};
const funnelNumStyle = { fontSize: "1.25rem", fontWeight: 700, color: colors.text, fontVariantNumeric: "tabular-nums" };
const noteStyle = { fontSize: "0.78rem", color: colors.textFaint, lineHeight: 1.6, wordBreak: "keep-all", overflowWrap: "anywhere" };

const tableWrapStyle = { width: "100%", overflowX: "auto" };
const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "460px", fontSize: "0.84rem" };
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
const tdStyle = { padding: "0.55rem 0.7rem", color: colors.textSoft, whiteSpace: "nowrap" };
const tdRightStyle = { ...tdStyle, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const tdMonoStyle = { ...tdStyle, fontSize: "0.78rem", color: colors.textFaint, fontFamily: '"SFMono-Regular", Consolas, monospace' };

const phoneListStyle = { display: "flex", flexDirection: "column" };
const phoneItemStyle = { padding: "0.65rem 0.1rem", borderBottom: `1px solid ${colors.line}`, display: "flex", flexDirection: "column", gap: "0.22rem", minWidth: 0 };
const phoneLineStyle = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.6rem" };
const phoneNameStyle = { color: colors.text, fontWeight: 600, fontSize: "0.88rem", overflowWrap: "anywhere" };
const phoneNumStyle = { color: colors.textSoft, fontSize: "0.8rem", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
const phoneIpStyle = { color: colors.textSoft, fontSize: "0.8rem", fontFamily: '"SFMono-Regular", Consolas, monospace', overflowWrap: "anywhere" };
const phoneSubStyle = { color: colors.textFaint, fontSize: "0.76rem", lineHeight: 1.5, wordBreak: "keep-all", overflowWrap: "anywhere" };
const peopleTableStyle = { ...tableStyle, minWidth: "620px" };
const tdWrapStyle = { ...tdStyle, whiteSpace: "normal", wordBreak: "keep-all", minWidth: "150px" };
const mutedStyle = { color: colors.textFaint };
const mineBadgeStyle = {
  marginLeft: "0.4rem",
  padding: "0.05rem 0.4rem",
  borderRadius: "999px",
  fontSize: "0.7rem",
  fontFamily: "inherit",
  color: colors.teal,
  background: colors.tealSoft,
  border: `1px solid ${colors.tealBar}`,
};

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
  color: colors.textSoft,
  fontSize: "0.86rem",
  lineHeight: 1.6,
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
};
