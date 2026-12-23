import React from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { formatBytes } from "./DbPanel";
import { PageHeader, StatTile } from "./ui";

/**
 * 운영 사이트 점검(2026-12-23, 관리자 후보 2번).
 * GET /admin/sites 한 번으로 그린다. 서버가 다섯 정적 사이트의 첫 화면을 받아 표식 · 스크립트 파일 ·
 * 마지막 배포 시각 · https 인증서를 본다(판단은 sj-lab/scripts/check-prod-sites.ps1 과 같다).
 * 공개 주소만 다루므로 둘러보기도 같은 화면이다.
 * 2026-12-23 부터 따로 된 탭이 아니라 "서비스 상태" 탭(ServicesPanel) 아래쪽 칸이다(embedded). 둘 다 "지금 살아 있나 ·
 * 응답 몇 ms · 언제 배포됐나" 를 보는 화면이라 한 곳에 둔다(사용자 지적 "서비스상태랑 사이트점검도 겹치는거 아니야?").
 * embedded 면 경고 목록 · 새로 고침 버튼을 그리지 않는다 — 경고는 위쪽 목록에 함께 모이고 버튼은 위쪽 하나가 셋을 다시 부른다.
 */
const STATUS = {
  OK: { text: "정상", tone: "ok" },
  NOT_FOUND: { text: "404", tone: "danger" },
  HTTP_ERROR: { text: "오류 응답", tone: "danger" },
  HUB_FALLBACK: { text: "허브 화면이 나옴", tone: "danger" },
  MARKER_MISSING: { text: "다른 화면", tone: "warn" },
  ASSET_MISSING: { text: "스크립트 없음", tone: "danger" },
  UNREACHABLE: { text: "응답 없음", tone: "danger" },
};

function SitesPanel({ data, loading, error, onRefresh, embedded }) {
  const isPhone = useIsPhone();
  const items = (data && data.items) || [];
  const alerts = (data && data.alerts) || [];
  const summary = (data && data.summary) || {};
  const allOk = summary.total > 0 && summary.ok === summary.total;
  const certTone = summary.cert_days_left == null ? "neutral" : summary.cert_days_left < 7 ? "danger" : summary.cert_days_left < 21 ? "warn" : "ok";

  return (
    <div style={wrapStyle}>
      {embedded ? (
        <div>
          <h3 style={embedTitleStyle}>운영 사이트(화면)</h3>
          <p style={embedDescStyle}>
            다섯 사이트의 첫 화면을 받아 제 화면이 뜨는지, 스크립트 파일이 있는지, 언제 배포됐는지 봅니다. 5분마다 뒤에서 다시 점검합니다.
            {data && data.checked_at ? ` 점검 시각 ${data.checked_at}.` : ""}
          </p>
        </div>
      ) : (
        <PageHeader
          title="운영 사이트 점검"
          description="다섯 사이트의 첫 화면을 받아 제 화면이 뜨는지, 스크립트 파일이 있는지, 언제 배포됐는지 봅니다. 5분마다 뒤에서 다시 점검합니다."
          meta={data && data.checked_at ? `점검 시각 ${data.checked_at}` : null}
          actions={
            <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
              {loading ? "점검 중..." : "↻ 지금 다시 점검"}
            </button>
          }
        />
      )}

      {error && <div style={errorBoxStyle}>{error}</div>}
      {!data && loading && <div style={loadingBoxStyle}>다섯 사이트를 점검하는 중입니다...</div>}

      {data && (
        <>
          {!embedded && <AlertList alerts={alerts} />}

          <div style={tileGridStyle(isPhone)}>
            <StatTile
              label="정상 사이트"
              value={formatNumber(summary.ok)}
              unit={`/ ${formatNumber(summary.total)}`}
              sub={allOk ? "모두 제 화면으로 뜹니다" : "아래 빨간 카드를 확인해 주세요"}
              tone={allOk ? "ok" : "danger"}
            />
            <StatTile
              label="평균 응답"
              value={summary.avg_elapsed_ms == null ? "-" : formatNumber(summary.avg_elapsed_ms)}
              unit={summary.avg_elapsed_ms == null ? null : "ms"}
              sub="첫 화면 HTML 기준 · 3초 넘으면 주의"
              tone={summary.avg_elapsed_ms == null ? "neutral" : summary.avg_elapsed_ms >= 3000 ? "warn" : "ok"}
            />
            <StatTile
              label="마지막 배포"
              value={summary.latest_deploy_at ? shortTime(summary.latest_deploy_at) : "-"}
              sub={
                summary.latest_deploy_at
                  ? `${relativeTime(summary.latest_deploy_at, data.checked_at)} · 파일 수정 시각 기준`
                  : "웹서버가 시각을 주지 않았습니다"
              }
              tone="accent"
            />
            <StatTile
              label="https 인증서"
              value={summary.cert_days_left == null ? "-" : formatNumber(summary.cert_days_left)}
              unit={summary.cert_days_left == null ? null : "일 남음"}
              sub={
                summary.cert_expires_at ? `${summary.cert_expires_at.slice(0, 10)} 만료 · 21일 아래면 주의` : "https 가 아니라 확인하지 않았습니다"
              }
              tone={certTone}
            />
          </div>

          <div style={cardGridStyle(isPhone)}>
            {items.map((it) => (
              <SiteCard key={it.id} item={it} />
            ))}
          </div>

          <div style={noteBoxStyle}>
            하위 사이트(지도 · API 센터 · 임장 노트 · 관리자)는 웹서버에서 허브와 한 폴더를 나눠 씁니다. 허브 배포가 하위 폴더를 지우면 404 가 아니라
            허브 화면이 200 으로 와서 겉으로는 멀쩡해 보입니다. 그래서 상태 코드가 아니라 사이트마다 정해 둔 표식으로 판단합니다. 사이트가 지워졌으면
            카드에 적힌 Jenkins 잡을 다시 실행하면 돌아옵니다.
          </div>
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
        <span>다섯 사이트가 모두 제 화면과 스크립트 파일로 뜨고, 인증서도 넉넉합니다.</span>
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

function SiteCard({ item }) {
  const st = STATUS[item.status] || { text: item.status, tone: "neutral" };
  const tone = st.tone === "ok" && item.slow ? "warn" : st.tone;
  const markers = item.markers || [];
  const asset = item.asset;
  return (
    <section style={siteCardStyle(tone)}>
      <div style={siteHeadStyle}>
        <span style={siteTitleStyle}>{item.label}</span>
        <span style={badgeStyle(tone)}>{item.slow && st.tone === "ok" ? "느림" : st.text}</span>
      </div>
      <a href={item.url} target="_blank" rel="noreferrer" style={urlStyle}>
        {item.url}
      </a>
      {item.status !== "OK" && <div style={messageStyle(tone)}>{item.message}</div>}

      <dl style={factsStyle}>
        <Fact name="응답" value={item.elapsed_ms == null ? "-" : `${formatNumber(item.elapsed_ms)}ms`} />
        <Fact name="상태 코드" value={item.http_status == null ? "-" : String(item.http_status)} />
        <Fact name="첫 화면 크기" value={item.bytes == null ? "-" : formatBytes(item.bytes)} />
        <Fact name="마지막 배포" value={item.last_modified || "-"} />
        <Fact
          name="스크립트 파일"
          value={!asset ? "-" : asset.ok ? `있음 (${asset.http_status})` : `없음 (${asset.http_status || asset.error || "-"})`}
          tone={!asset ? null : asset.ok ? "ok" : "danger"}
        />
        <Fact
          name="인증서"
          value={item.cert_days_left == null ? "-" : `${formatNumber(item.cert_days_left)}일 남음`}
          tone={item.cert_days_left == null ? null : item.cert_days_left < 7 ? "danger" : item.cert_days_left < 21 ? "warn" : null}
        />
      </dl>

      {markers.length > 0 && (
        <div style={markerRowStyle}>
          <span style={hint}>표식</span>
          {markers.map((m) => (
            <span key={m.marker} style={markerStyle(m.found)} title={m.found ? "본문에 있음" : "본문에 없음"}>
              {m.found ? "✓" : "✕"} {m.marker}
            </span>
          ))}
        </div>
      )}
      {item.status !== "OK" && item.jenkins_job && (
        <span style={hint}>
          복구: Jenkins 잡 <code style={codeStyle}>{item.jenkins_job}</code> 다시 실행
        </span>
      )}
    </section>
  );
}

function Fact({ name, value, tone }) {
  return (
    <div style={factStyle}>
      <dt style={factNameStyle}>{name}</dt>
      <dd
        style={{
          ...factValueStyle,
          color: tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : tone === "ok" ? colors.ok : colors.text,
        }}
      >
        {value}
      </dd>
    </div>
  );
}

/** "2026-12-23 09:15:00" → "12-23 09:15" */
function shortTime(s) {
  return s && s.length >= 16 ? s.slice(5, 16) : s;
}

/** 점검 시각 기준으로 얼마 전인지 */
function relativeTime(at, now) {
  const a = Date.parse(String(at).replace(" ", "T"));
  const b = now ? Date.parse(String(now).replace(" ", "T")) : Date.now();
  if (Number.isNaN(a) || Number.isNaN(b)) return "";
  const min = Math.max(0, Math.round((b - a) / 60000));
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

export default SitesPanel;

const embedTitleStyle = { ...sectionTitle, fontSize: "1.08rem", margin: 0 };
const embedDescStyle = { margin: "0.3rem 0 0", fontSize: "0.82rem", color: colors.textSoft, lineHeight: 1.55, maxWidth: "62rem" };

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const tileGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
  gap: "0.75rem",
});

const cardGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "repeat(auto-fill, minmax(300px, 1fr))",
  gap: "0.9rem",
  // 같은 줄의 카드 높이를 맞춘다(2026-12-23 사용자 요청). 날짜가 두 줄로 꺾이는 카드가 있어 제각각이었다.
  alignItems: "stretch",
});

const siteCardStyle = (tone) => ({
  ...card,
  padding: "1.05rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.7rem",
  minWidth: 0,
  borderTop: `3px solid ${tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : colors.ok}`,
});

const siteHeadStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" };
const siteTitleStyle = { ...sectionTitle, margin: 0 };
const urlStyle = { color: colors.accent, fontSize: "0.8rem", textDecoration: "none", overflowWrap: "anywhere" };

const messageStyle = (tone) => ({
  padding: "0.55rem 0.75rem",
  borderRadius: "8px",
  fontSize: "0.8rem",
  lineHeight: 1.55,
  color: colors.text,
  background: tone === "danger" ? colors.dangerSoft : colors.warnSoft,
  border: `1px solid ${tone === "danger" ? colors.dangerLine : colors.warnLine}`,
});

const factsStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "0.55rem 0.8rem",
  margin: 0,
};
const factStyle = { display: "flex", flexDirection: "column", gap: "0.1rem", minWidth: 0 };
const factNameStyle = { fontSize: "0.72rem", color: colors.textFaint };
const factValueStyle = { margin: 0, fontSize: "0.84rem", fontWeight: 600, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" };

// 표식 줄은 카드 아래쪽에 붙여, 높이를 맞춘 카드끼리 같은 자리에 오게 한다.
const markerRowStyle = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginTop: "auto" };
const markerStyle = (found) => ({
  fontSize: "0.74rem",
  padding: "0.15rem 0.5rem",
  borderRadius: "999px",
  background: found ? colors.okSoft : colors.dangerSoft,
  border: `1px solid ${found ? colors.okLine : colors.dangerLine}`,
  color: colors.textSoft,
  overflowWrap: "anywhere",
});

const codeStyle = { color: colors.accent, fontSize: "0.78rem" };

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
