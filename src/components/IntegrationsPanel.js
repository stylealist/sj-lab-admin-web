import React from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, StatTile } from "./ui";

/**
 * 외부 연동 상태(2026-12-23, 관리자 후보 3번). GET /admin/integrations 한 번으로 그린다.
 * TMAP · 카카오 · 공공데이터포털 · QFieldCloud 처럼 키를 들고 밖을 부르는 곳마다 오늘 호출 · 실패 · 우리 쪽 하루 한도 · 마지막 성공과
 * 실패 이유 · 막힘을 보여 준다. 서버가 서비스마다 메모리에 센 기록을 모은 것이라 서버를 다시 띄우면 0 부터다.
 * "서비스 상태" 탭은 우리 서버 · 우리 사이트가 살아 있는지를 보고, 이 탭은 우리 서버가 부르는 바깥 서비스를 본다(대상이 달라 따로 둔다).
 * 키 · 주소 · 사람 정보가 없어 둘러보기도 같은 화면이다.
 */
const STATE = {
  OK: "정상",
  IDLE: "아직 안 부름",
  OFF: "꺼짐",
  BLOCKED: "잠시 멈춤",
  KEY_ERROR: "키 오류",
  QUOTA: "상대 한도 초과",
  PARTIAL: "일부 서버만 키",
  CAP_REACHED: "하루 한도 다 씀",
  CAP_NEAR: "한도 가까움",
  DEGRADED: "실패 잦음",
};

const SERVICE_STATUS = {
  OK: { text: "받음", tone: "ok" },
  PARTIAL: { text: "일부만", tone: "warn" },
  DOWN: { text: "못 받음", tone: "danger" },
  OLD_VERSION: { text: "배포 전 판", tone: "warn" },
  NOT_REGISTERED: { text: "떠 있지 않음", tone: "neutral" },
};

function IntegrationsPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const items = (data && data.items) || [];
  const services = (data && data.services) || [];
  const alerts = (data && data.alerts) || [];
  const summary = (data && data.summary) || {};
  const notCovered = (data && data.not_covered) || [];
  const problems = Number(summary.danger || 0) + Number(summary.warn || 0);

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="외부 연동"
        description="우리 서버가 키를 들고 부르는 바깥 서비스(TMAP · 카카오 · 공공데이터포털 · QFieldCloud)가 응답하는지, 오늘 얼마나 썼는지 봅니다. 서버가 실제로 부른 결과를 센 것이라 따로 시험 호출을 보내지 않습니다."
        meta={data && data.checked_at ? `받은 시각 ${data.checked_at}` : null}
        actions={
          <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
            {loading ? "받는 중..." : "↻ 다시 받기"}
          </button>
        }
      />

      {error && <div style={errorBoxStyle}>{error}</div>}
      {!data && loading && <div style={loadingBoxStyle}>서비스마다 기록을 받는 중입니다...</div>}

      {data && (
        <>
          <AlertList alerts={alerts} total={summary.total} />

          <div style={tileGridStyle(isPhone)}>
            <StatTile
              label="정상 연동"
              value={formatNumber(summary.ok)}
              unit={`/ ${formatNumber(summary.total)}`}
              sub={`아직 안 부름 ${formatNumber(summary.idle)} · 꺼짐 ${formatNumber(summary.off)}`}
              tone={problems ? "warn" : "ok"}
            />
            <StatTile
              label="문제 있는 연동"
              value={formatNumber(problems)}
              unit="곳"
              sub={`위험 ${formatNumber(summary.danger)} · 주의 ${formatNumber(summary.warn)}`}
              tone={summary.danger ? "danger" : summary.warn ? "warn" : "ok"}
            />
            <StatTile label="오늘 호출" value={formatNumber(summary.calls_today)} unit="번" sub="자정(한국 시각)에 0 으로 돌아갑니다" tone="accent" />
            <StatTile
              label="오늘 실패"
              value={formatNumber(summary.fail_today)}
              unit="번"
              sub="키 · 한도 · 상대 서버 오류 · 시간 초과만 셉니다"
              tone={summary.fail_today ? "warn" : "ok"}
            />
          </div>

          <section style={sourceBoxStyle}>
            <h3 style={smallTitleStyle}>기록을 받은 서버</h3>
            <div style={sourceListStyle(isPhone)}>
              {services.map((s) => {
                const st = SERVICE_STATUS[s.status] || { text: s.status, tone: "neutral" };
                return (
                  <div key={s.service_id} style={sourceRowStyle}>
                    <div style={sourceHeadStyle}>
                      <span style={sourceNameStyle}>{s.label}</span>
                      <span style={badgeStyle(st.tone)}>{st.text}</span>
                    </div>
                    <span style={hint}>{s.note}</span>
                    {s.counting_since && <span style={hint}>{s.counting_since} 부터 센 값</span>}
                  </div>
                );
              })}
            </div>
          </section>

          {services.map((s) => {
            const list = items.filter((it) => it.service_id === s.service_id);
            if (!list.length) return null;
            return (
              <section key={s.service_id} style={groupStyle}>
                <h3 style={groupTitleStyle}>{s.label}</h3>
                <div style={cardGridStyle(isPhone)}>
                  {list.map((it) => (
                    <ProviderCard key={`${it.service_id}-${it.id}`} item={it} />
                  ))}
                </div>
              </section>
            );
          })}

          <div style={noteBoxStyle}>
            서버마다 메모리에 센 값이라 서버를 다시 띄우면 0 부터 셉니다. 그래서 "아직 안 부름" 은 문제가 아닙니다. 우리 쪽 하루 한도는 무료 한도를
            넘지 않게 서버가 스스로 멈추는 선이고, 서버가 여러 대면 가장 많이 쓴 서버의 수로 견줍니다.
            {notCovered.map((n) => (
              <span key={n.label}>
                {" "}
                {n.label}: {n.note}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function AlertList({ alerts, total }) {
  if (!alerts.length) {
    return (
      <div style={okBoxStyle}>
        <span style={badgeStyle("ok")}>정상</span>
        <span>{total ? "모든 연동이 키 오류 없이 응답하고 있습니다." : "기록을 보낸 연동이 없습니다."}</span>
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

function ProviderCard({ item }) {
  const tone = item.tone || "neutral";
  const cap = item.daily_cap;
  const capRatio = cap ? Math.min(1, Number(item.cap_peak || 0) / cap) : null;
  const errors = Object.entries(item.errors_today || {});
  return (
    <section style={providerCardStyle(tone)}>
      <div style={headStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={titleStyle}>{item.label}</div>
          <div style={vendorStyle}>{item.vendor}</div>
        </div>
        <span style={badgeStyle(tone)}>{STATE[item.state] || item.state}</span>
      </div>
      <div style={purposeStyle}>{item.purpose}</div>
      {tone !== "ok" && <div style={messageStyle(tone)}>{item.note}</div>}

      <dl style={factsStyle}>
        <Fact name="오늘 호출" value={`${formatNumber(item.calls_today)}번`} />
        <Fact
          name="성공 · 실패"
          value={`${formatNumber(item.ok_today)} · ${formatNumber(item.fail_today)}`}
          tone={item.fail_today > 0 ? "warn" : null}
        />
        <Fact name="평균 응답" value={item.avg_ms_today == null ? "-" : `${formatNumber(item.avg_ms_today)}ms`} />
        <Fact name="마지막 성공" value={shortTime(item.last_ok_at) || "-"} />
        <Fact
          name="마지막 실패"
          value={
            item.last_error_at
              ? `${shortTime(item.last_error_at)} · ${item.last_error_text}${item.last_http_status ? ` (${item.last_http_status})` : ""}`
              : "-"
          }
          tone={item.last_error_at ? "warn" : null}
        />
        <Fact name="서버가 뜬 뒤 합계" value={`${formatNumber(item.calls_total)}번 · 실패 ${formatNumber(item.fail_total)}`} />
      </dl>

      {errors.length > 0 && (
        <div style={chipRowStyle}>
          <span style={hint}>오늘 실패 이유</span>
          {errors.map(([code, n]) => (
            <span key={code} style={errChipStyle}>
              {CODE_TEXT[code] || code} {formatNumber(n)}
            </span>
          ))}
        </div>
      )}

      <div style={capBoxStyle}>
        {cap ? (
          <>
            <div style={capHeadStyle}>
              <span>우리 쪽 하루 한도</span>
              <span style={capNumStyle}>
                {formatNumber(item.cap_peak)} / {formatNumber(cap)}
              </span>
            </div>
            <div style={capTrackStyle} role="meter" aria-valuemin={0} aria-valuemax={cap} aria-valuenow={item.cap_peak} aria-label="하루 한도 사용량">
              <div style={capFillStyle(capRatio)} />
            </div>
          </>
        ) : (
          <span style={hint}>우리 쪽 하루 한도 없음</span>
        )}
        {item.blocked_until && (
          <span style={blockedStyle}>
            {item.blocked_until.slice(11, 16)} 까지 부르지 않음({CODE_TEXT[item.blocked_code] || item.blocked_code})
          </span>
        )}
        {item.instances > 1 && (
          <span style={hint}>
            서버 {formatNumber(item.instances)}대 중 키 있음 {formatNumber(item.configured_instances)}대
          </span>
        )}
      </div>
    </section>
  );
}

const CODE_TEXT = {
  KEY_REJECTED: "키 거절",
  CONFIG_ERROR: "앱 설정",
  QUOTA_EXCEEDED: "한도 초과",
  UPSTREAM_ERROR: "상대 서버 오류",
  TIMEOUT: "시간 초과",
  NETWORK_ERROR: "연결 실패",
};

function Fact({ name, value, tone }) {
  return (
    <div style={factStyle}>
      <dt style={factNameStyle}>{name}</dt>
      <dd style={{ ...factValueStyle, color: tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : colors.text }}>{value}</dd>
    </div>
  );
}

/** "2026-12-23 09:15:00" → "12-23 09:15" */
function shortTime(s) {
  return s && s.length >= 16 ? s.slice(5, 16) : s;
}

export default IntegrationsPanel;

const toneLine = (tone) => (tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : tone === "ok" ? colors.ok : colors.lineStrong);

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const tileGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
  gap: "0.75rem",
});

const sourceBoxStyle = { ...card, padding: "0.9rem 1.05rem", display: "flex", flexDirection: "column", gap: "0.6rem" };
const smallTitleStyle = { ...sectionTitle, margin: 0, fontSize: "0.95rem" };
const sourceListStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "repeat(3, minmax(0, 1fr))",
  gap: "0.6rem",
});
const sourceRowStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.25rem",
  padding: "0.6rem 0.75rem",
  borderRadius: "8px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  minWidth: 0,
};
const sourceHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" };
const sourceNameStyle = { fontWeight: 700, fontSize: "0.88rem", color: colors.text };

const groupStyle = { display: "flex", flexDirection: "column", gap: "0.6rem" };
const groupTitleStyle = { ...sectionTitle, margin: 0, fontSize: "1.02rem" };

const cardGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "repeat(auto-fill, minmax(300px, 1fr))",
  gap: "0.9rem",
  alignItems: "stretch",
});

const providerCardStyle = (tone) => ({
  ...card,
  padding: "1.05rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.65rem",
  minWidth: 0,
  borderTop: `3px solid ${toneLine(tone)}`,
});

const headStyle = { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" };
const titleStyle = { ...sectionTitle, margin: 0 };
const vendorStyle = { fontSize: "0.74rem", color: colors.textFaint, marginTop: "0.1rem" };
const purposeStyle = { fontSize: "0.8rem", color: colors.textSoft, lineHeight: 1.5 };

const messageStyle = (tone) => ({
  padding: "0.55rem 0.75rem",
  borderRadius: "8px",
  fontSize: "0.8rem",
  lineHeight: 1.55,
  color: colors.text,
  background: tone === "danger" ? colors.dangerSoft : tone === "warn" ? colors.warnSoft : colors.raised,
  border: `1px solid ${tone === "danger" ? colors.dangerLine : tone === "warn" ? colors.warnLine : colors.line}`,
});

const factsStyle = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.55rem 0.8rem", margin: 0 };
const factStyle = { display: "flex", flexDirection: "column", gap: "0.1rem", minWidth: 0 };
const factNameStyle = { fontSize: "0.72rem", color: colors.textFaint };
const factValueStyle = { margin: 0, fontSize: "0.84rem", fontWeight: 600, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" };

const chipRowStyle = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem" };
const errChipStyle = {
  fontSize: "0.74rem",
  padding: "0.15rem 0.5rem",
  borderRadius: "999px",
  background: colors.warnSoft,
  border: `1px solid ${colors.warnLine}`,
  color: colors.textSoft,
};

// 한도 칸은 카드 아래쪽에 붙여, 높이를 맞춘 카드끼리 같은 자리에 오게 한다.
const capBoxStyle = { display: "flex", flexDirection: "column", gap: "0.35rem", marginTop: "auto" };
const capHeadStyle = { display: "flex", justifyContent: "space-between", fontSize: "0.74rem", color: colors.textFaint };
const capNumStyle = { fontVariantNumeric: "tabular-nums", color: colors.textSoft };
const capTrackStyle = { height: "8px", borderRadius: "4px", background: colors.raised, border: `1px solid ${colors.line}`, overflow: "hidden" };
const capFillStyle = (ratio) => ({
  width: `${Math.round((ratio || 0) * 100)}%`,
  minWidth: ratio > 0 ? "4px" : 0,
  height: "100%",
  borderRadius: "4px",
  background: ratio >= 1 ? colors.danger : ratio >= 0.8 ? colors.warn : colors.accentBar,
});
const blockedStyle = { fontSize: "0.78rem", color: colors.warn };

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

const noteBoxStyle = {
  padding: "0.7rem 0.9rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.8rem",
  lineHeight: 1.6,
};
const errorBoxStyle = { ...alertRowBase, background: colors.dangerSoft, border: `1px solid ${colors.dangerLine}` };
const loadingBoxStyle = { ...noteBoxStyle, textAlign: "center", padding: "1.4rem" };
