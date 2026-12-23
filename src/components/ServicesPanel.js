import React, { useMemo } from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, StatTile } from "./ui";
import SitesPanel from "./SitesPanel";

/**
 * 서비스 상태(2026-12-23 개편: "서비스 상태판" 과 "배포 · 가동" 을 한 탭으로 합침 — 사용자 지적 "내용이 겹치는 거 아니야?").
 * 두 탭이 같은 서비스 여덟 개를 따로 카드로 그려, 같은 서비스를 두 번 찾아봐야 했다.
 * 지금은 서비스마다 카드 한 장에 두 API 를 함께 싣는다.
 *   - GET /admin/services : Eureka 등록 · 응답 시간(15초 캐시)
 *   - GET /admin/deploys  : 쿠버네티스의 판(이미지 태그) · 가동 시간 · 재시작 · 마지막 종료 이유 · 메모리
 *     (클러스터 밖이면 Eureka 등록 시각만, source=eureka)
 * 두 응답은 서버가 붙인 한글 이름(label)으로 잇는다(두 서비스의 이름 규칙이 같다). 짝이 없는 쿠버네티스 묶음
 * (DB · Jenkins · 디스커버리 · 웹서버 등)은 뒤에 따로 카드로 선다.
 * 같은 날 "운영 사이트 점검" 탭도 합쳤다(GET /admin/sites, 아래쪽 칸). 사이트 경고는 위쪽 경고 목록에 함께 모인다 —
 * 서비스 카드가 길어 아래 칸의 경고는 스크롤해야 보이기 때문이다.
 */
const DEPLOY_STATUS = {
  OK: { text: "정상", tone: "ok" },
  WARN: { text: "주의", tone: "warn" },
  DANGER: { text: "위험", tone: "danger" },
  OFF: { text: "꺼짐", tone: "neutral" },
};

const ROLLOUT = {
  DONE: "배포 끝남",
  ROLLING: "새 판으로 바꾸는 중",
  STUCK: "배포 멈춤",
  OFF: "대수 0",
};

const EXIT_REASON = {
  OOMKilled: "메모리 한도 넘음(OOMKilled)",
  Error: "오류로 꺼짐(Error)",
  Completed: "스스로 끝남(Completed)",
  ContainerCannotRun: "실행 못 함",
};

const TONE_RANK = { danger: 0, warn: 1, neutral: 2, ok: 3 };

/** Eureka 응답 상태 → 이름 · 색 */
function svcMeta(svc) {
  if (!svc) return null;
  if (svc.status === "UP") return { text: "정상 응답", tone: "ok" };
  if (svc.status === "DEGRADED") return { text: "응답 주의", tone: "warn" };
  if (!svc.required) return { text: "미기동(선택)", tone: "neutral" };
  return { text: "응답 없음", tone: "danger" };
}

/** 카드 머리의 상태 하나: 두 쪽 중 나쁜 쪽 */
function cardMeta(svc, dep) {
  const a = svcMeta(svc);
  const b = dep ? DEPLOY_STATUS[dep.status] || { text: dep.status, tone: "neutral" } : null;
  if (a && b) {
    if (a.tone === "danger") return a;
    if (b.tone === "danger") return b;
    if (a.tone === "warn") return a;
    if (b.tone === "warn") return b;
    if (b.tone === "neutral") return b;
    return { text: "정상", tone: a.tone === "neutral" ? "neutral" : "ok" };
  }
  return a || b || { text: "-", tone: "neutral" };
}

/** 서비스 상태 줄과 쿠버네티스 묶음을 한글 이름으로 잇는다. */
export function mergeServices(svcItems, depItems) {
  const used = new Set();
  const rows = svcItems.map((svc) => {
    const idx = depItems.findIndex((d, i) => !used.has(i) && d.label && d.label === svc.label);
    if (idx >= 0) used.add(idx);
    return { key: `svc-${svc.service_id}`, svc, dep: idx >= 0 ? depItems[idx] : null };
  });
  depItems.forEach((dep, i) => {
    if (!used.has(i)) rows.push({ key: `dep-${dep.kind}-${dep.name}`, svc: null, dep });
  });
  return rows
    .map((r, order) => ({ ...r, meta: cardMeta(r.svc, r.dep), order }))
    .sort((x, y) => (TONE_RANK[x.meta.tone] ?? 2) - (TONE_RANK[y.meta.tone] ?? 2) || x.order - y.order);
}

function ServicesPanel({ services, deploys, sites, onRefresh }) {
  const isPhone = useIsPhone();
  const svcData = services.data;
  const depData = deploys.data;
  const svcSummary = (svcData && svcData.summary) || {};
  const dep = (depData && depData.summary) || {};
  const kube = depData && depData.source === "kubernetes";
  const siteData = sites && sites.data;
  const loading = services.loading || deploys.loading;
  const rows = useMemo(() => mergeServices((svcData && svcData.items) || [], (depData && depData.items) || []), [svcData, depData]);

  // 경고: 응답이 없는 서비스(서비스 상태) + 쿠버네티스 판단(배포 · 가동)
  const alerts = useMemo(() => {
    const list = [];
    for (const s of (svcData && svcData.items) || []) {
      if (s.status === "DEGRADED") list.push({ level: "warn", message: `${s.label}: 응답이 좋지 않습니다(${s.note || "확인 실패"}).` });
      else if (s.status !== "UP" && s.required)
        list.push({ level: "danger", message: `${s.label}: 응답이 없습니다(${s.note || "Eureka 에 등록 없음"}).` });
    }
    if (kube) list.push(...((depData && depData.alerts) || []));
    for (const a of (siteData && siteData.alerts) || [])
      list.push({ ...a, message: a.message.startsWith("사이트") ? a.message : `사이트 · ${a.message}` });
    const rank = { danger: 0, warn: 1 };
    return list.sort((a, b) => (rank[a.level] ?? 2) - (rank[b.level] ?? 2));
  }, [svcData, depData, kube, siteData]);

  const memPct = dep.memory_used_limited_bytes != null && dep.memory_limit_bytes ? dep.memory_used_limited_bytes / dep.memory_limit_bytes : null;
  const noLimit = dep.no_limit || [];
  const ready = Boolean(svcData || depData);

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="서비스 상태"
        description="서버 쪽 서비스마다 응답 시간 · 지금 떠 있는 판(이미지 태그) · 가동 시간 · 다시 시작한 횟수 · 마지막으로 꺼진 이유 · 메모리를 한 카드로 보고, 아래에서 사람이 여는 사이트 다섯 곳의 화면 · 배포 시각 · 인증서를 봅니다."
        meta={
          svcData && svcData.checked_at ? `점검 시각 ${svcData.checked_at}${depData && depData.namespace ? ` · ${depData.namespace}` : ""}` : null
        }
        actions={
          <button type="button" style={ghostButton} onClick={() => onRefresh(true)} disabled={loading}>
            {loading ? "점검 중..." : "↻ 지금 다시 점검"}
          </button>
        }
      />

      {services.error && <div style={errorBoxStyle}>응답 점검: {services.error}</div>}
      {deploys.error && <div style={errorBoxStyle}>배포 · 가동: {deploys.error}</div>}
      {sites && sites.error && <div style={errorBoxStyle}>사이트 점검: {sites.error}</div>}
      {!ready && loading && <div style={loadingBoxStyle}>서비스 상태를 읽는 중입니다...</div>}

      {ready && (
        <>
          {depData && !kube && depData.message && (
            <div style={infoRowStyle}>
              <span style={badgeStyle("neutral")}>Eureka 만</span>
              <span>{depData.message}</span>
            </div>
          )}
          <AlertList alerts={alerts} kube={kube} withSites={Boolean(siteData)} />

          <div style={tileGridStyle(isPhone)}>
            <StatTile
              label="정상 응답"
              value={formatNumber(svcSummary.up)}
              unit={`/ ${formatNumber(svcSummary.total)}`}
              sub={`필수 중단 ${formatNumber(svcSummary.down)} · 선택 미기동 ${formatNumber(svcSummary.optional_down)}`}
              tone={!svcData ? "neutral" : Number(svcSummary.down) > 0 ? "danger" : "ok"}
            />
            <StatTile
              label="마지막으로 뜬 서비스"
              value={dep.latest_start_at ? relativeTime(dep.latest_start_at, depData.checked_at) : "-"}
              sub={dep.latest_start_name ? `${dep.latest_start_name} · ${shortTime(dep.latest_start_at)}` : "시각을 모릅니다"}
              tone="accent"
            />
            <StatTile
              label="24시간 안 재시작"
              value={kube ? formatNumber(dep.restarted_recently) : "-"}
              unit={kube ? "개 서비스" : null}
              sub={kube ? `메모리 초과 ${formatNumber(dep.oom_recently)} · 누적 ${formatNumber(dep.restarts_total)}회` : "클러스터 안에서만 보입니다"}
              tone={!kube ? "neutral" : dep.oom_recently ? "danger" : dep.restarted_recently ? "warn" : "ok"}
            />
            <StatTile
              label="메모리 사용 합계"
              value={kube && dep.memory_used_bytes != null ? formatMi(dep.memory_used_bytes) : "-"}
              sub={
                !kube
                  ? "클러스터 안에서만 보입니다"
                  : !depData.metrics_ready
                    ? "metrics-server 가 없어 사용량을 모릅니다"
                    : `${memPct == null ? "" : `한도 대비 ${Math.round(memPct * 100)}%`}${noLimit.length ? `${memPct == null ? "" : " · "}한도 없음 ${noLimit.length}` : ""}`
              }
              tone={memPct == null ? "neutral" : memPct >= 0.85 ? "warn" : "ok"}
            />
          </div>

          <div style={cardGridStyle(isPhone)}>
            {rows.map((r) => (
              <ServiceCard key={r.key} row={r} kube={kube} metricsReady={depData && depData.metrics_ready} />
            ))}
          </div>
          {rows.length === 0 && <div style={loadingBoxStyle}>표시할 서비스가 없습니다.</div>}

          {kube && noLimit.length > 0 && (
            <div style={noteBoxStyle}>
              메모리 한도가 없는 서비스: {noLimit.join(" · ")}. 한도가 없으면 그 서비스가 노드 메모리를 끝없이 쓸 수 있어, 커지면 같은 노드의 다른
              서비스까지 함께 멈춥니다. 사용량을 며칠 지켜본 뒤 차트에 한도를 넣을 것을 권합니다.
            </div>
          )}
          {kube && (
            <div style={noteBoxStyle}>
              판은 Jenkins 가 빌드해 올린 이미지 태그(빌드 번호)입니다. 다시 시작 횟수는 그 서버가 뜬 뒤로 센 값이라, 새 판이 배포되면 0 으로
              돌아갑니다. "메모리 한도 넘음(OOMKilled)" 이 보이면 차트의 메모리 한도를 올리거나 최대 힙을 줄여야 합니다. 둘은 함께 고칩니다.
            </div>
          )}
        </>
      )}

      {sites && (sites.data || sites.loading || sites.error) && (
        <div style={sitesBlockStyle}>
          <SitesPanel embedded data={sites.data} loading={sites.loading} error={null} onRefresh={onRefresh} />
        </div>
      )}
    </div>
  );
}

function AlertList({ alerts, kube, withSites }) {
  if (!alerts.length) {
    return (
      <div style={okBoxStyle}>
        <span style={badgeStyle("ok")}>정상</span>
        <span>
          {kube ? "모든 서비스가 응답하고 마지막 판으로 떠 있으며, 24시간 안에 다시 시작된 서버가 없습니다." : "필수 서비스가 모두 응답합니다."}
          {withSites ? " 사이트 다섯 곳도 제 화면으로 뜹니다." : ""}
        </span>
      </div>
    );
  }
  return (
    <div style={alertListStyle}>
      {alerts.map((a, i) => (
        <div key={i} style={a.level === "danger" ? dangerRowStyle : a.level === "warn" ? warnRowStyle : infoRowStyle}>
          <span style={badgeStyle(a.level === "danger" ? "danger" : a.level === "warn" ? "warn" : "neutral")}>
            {a.level === "danger" ? "위험" : a.level === "warn" ? "주의" : "알림"}
          </span>
          <span>{a.message}</span>
        </div>
      ))}
    </div>
  );
}

function ServiceCard({ row, kube, metricsReady }) {
  const { svc, dep, meta } = row;
  const showDeploy = kube && dep && dep.kind !== "Eureka";
  const running = (dep && dep.running_tags) || [];
  const rolling = dep && (dep.rollout === "ROLLING" || dep.rollout === "STUCK");
  const oldTags = dep ? running.filter((t) => t !== dep.tag) : [];
  const pods = (showDeploy && dep.pods) || [];
  const instances = (svc && svc.instances) || [];
  const notes = [];
  if (svc && svc.status !== "UP" && svc.note) notes.push(svc.note);
  if (dep && dep.status !== "OK") notes.push(...(dep.notes || []).filter(Boolean));
  const title = (svc && svc.label) || (dep && (dep.label || dep.name));
  const sub = [svc ? svc.service_id : dep.name, svc ? `${svc.group}${svc.required ? " · 필수" : " · 선택"}` : dep.kind].filter(Boolean).join(" · ");
  const want = dep ? (dep.replicas != null ? dep.replicas : dep.pod_count) : null;

  return (
    <section style={wlCardStyle(meta.tone)}>
      <div style={wlHeadStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={wlTitleStyle}>{title}</div>
          <div style={wlSubStyle}>{sub}</div>
        </div>
        <span style={badgeStyle(meta.tone)}>{meta.text}</span>
      </div>

      {showDeploy && (
        <div style={tagRowStyle}>
          <span style={tagLabelStyle}>판</span>
          {rolling && oldTags.length > 0 && (
            <>
              <span style={tagOldStyle}>{oldTags.join(", ")}</span>
              <span style={{ color: colors.textFaint }}>→</span>
            </>
          )}
          <span style={tagStyle}>{dep.tag || "-"}</span>
          {dep.image && <span style={imageStyle}>{dep.image}</span>}
        </div>
      )}

      {notes.length > 0 && meta.tone !== "ok" && <div style={messageStyle(meta.tone)}>{notes.join(" ")}</div>}

      <dl style={factsStyle}>
        {svc && (
          <Fact
            name="응답"
            value={svc.elapsed_ms != null ? `${formatNumber(svc.elapsed_ms)}ms` : svc.status === "UP" ? "등록 확인" : "-"}
            tone={svc.status === "DEGRADED" ? "warn" : svc.status === "UP" ? null : svc.required ? "danger" : null}
          />
        )}
        {dep && <Fact name="가동 시간" value={formatUptime(dep.uptime_sec)} />}
        {dep && <Fact name="뜬 시각" value={dep.started_at ? shortTime(dep.started_at) : "-"} />}
        {dep ? (
          <Fact name="서버" value={`${formatNumber(dep.ready_count)} / ${formatNumber(want)} 준비`} tone={dep.ready_count < want ? "warn" : null} />
        ) : (
          svc && <Fact name="인스턴스" value={`${formatNumber(svc.instance_count)}대`} />
        )}
        {showDeploy && (
          <>
            <Fact
              name="다시 시작"
              value={`${formatNumber(dep.restarts)}회`}
              tone={dep.oom_recently ? "danger" : dep.restarted_recently ? "warn" : null}
            />
            <Fact
              name="마지막 종료"
              value={dep.last_exit_reason ? EXIT_REASON[dep.last_exit_reason] || dep.last_exit_reason : "없음"}
              tone={dep.last_exit_reason === "OOMKilled" && dep.oom_recently ? "danger" : null}
            />
            <Fact name="종료 시각" value={dep.last_exit_at ? shortTime(dep.last_exit_at) : "-"} />
            <Fact
              name="배포"
              value={ROLLOUT[dep.rollout] || "-"}
              tone={dep.rollout === "STUCK" ? "danger" : dep.rollout === "ROLLING" ? "warn" : null}
            />
            {dep.waiting_reason && <Fact name="기다리는 이유" value={dep.waiting_reason} tone="danger" />}
          </>
        )}
      </dl>

      {showDeploy && <MemoryMeter item={dep} metricsReady={metricsReady} />}

      {pods.length > 1 && (
        <details style={detailsStyle}>
          <summary style={summaryStyle}>{`서버 ${pods.length}대 보기`}</summary>
          <ul style={podListStyle}>
            {pods.map((p) => (
              <li key={p.name} style={podRowStyle}>
                <span style={podNameStyle} title={p.name}>
                  {p.name}
                </span>
                <span style={hint}>
                  {[
                    p.tag ? `판 ${p.tag}` : null,
                    p.ready ? formatUptime(p.uptime_sec) : p.waiting_reason || p.phase,
                    `재시작 ${formatNumber(p.restarts)}`,
                    p.node || null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!showDeploy && instances.length > 0 && (
        <details style={detailsStyle}>
          <summary style={summaryStyle}>{`인스턴스 ${instances.length}개 보기`}</summary>
          <ul style={podListStyle}>
            {instances.map((inst, idx) => (
              <li key={inst.instance_id || idx} style={podRowStyle}>
                <code style={podNameStyle}>{inst.port == null ? inst.host : `${inst.host}:${inst.port}`}</code>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function MemoryMeter({ item, metricsReady }) {
  const used = item.memory_used_bytes;
  const limit = item.memory_limit_bytes;
  const pct = used != null && limit ? used / limit : null;
  const tone = pct == null ? "neutral" : pct >= 0.95 ? "danger" : pct >= 0.85 ? "warn" : "ok";
  const barColor = tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : tone === "ok" ? colors.ok : colors.neutralBar;
  let text;
  if (!limit) text = used != null ? `${formatMi(used)} 사용 · 한도 없음` : "한도 없음";
  else if (used == null) text = `사용량 모름 · 한도 ${formatMi(limit)}${metricsReady ? "" : " (metrics-server 없음)"}`;
  else text = `${formatMi(used)} / ${formatMi(limit)} (${Math.round(pct * 100)}%)`;
  return (
    <div style={meterWrapStyle}>
      <div style={meterHeadStyle}>
        <span style={factNameStyle}>메모리</span>
        <span
          style={{
            ...meterTextStyle,
            color: !limit ? colors.warn : colors.textSoft,
          }}
        >
          {text}
        </span>
      </div>
      <div style={meterTrackStyle} role="img" aria-label={`메모리 ${text}`}>
        {pct != null && (
          <div
            style={{
              ...meterFillStyle,
              width: `${Math.min(100, Math.max(2, pct * 100))}%`,
              background: barColor,
            }}
          />
        )}
      </div>
    </div>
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

/** 바이트 → "300Mi" · "1.1Gi"(차트에 적는 단위와 같게) */
export function formatMi(bytes) {
  const n = Number(bytes);
  if (bytes == null || !Number.isFinite(n)) return "-";
  const mi = n / 1048576;
  if (mi >= 1024) return `${(mi / 1024).toFixed(1)}Gi`;
  return `${Math.round(mi)}Mi`;
}

/** 초 → "3일 4시간" · "5시간 12분" · "12분" */
export function formatUptime(sec) {
  const n = Number(sec);
  if (sec == null || !Number.isFinite(n)) return "-";
  const min = Math.floor(n / 60);
  if (min < 1) return "1분 안";
  if (min < 60) return `${min}분`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 ${min % 60}분`;
  return `${Math.floor(h / 24)}일 ${h % 24}시간`;
}

/** "2026-12-23 09:15:00" → "12-23 09:15" */
function shortTime(s) {
  return s && s.length >= 16 ? s.slice(5, 16) : s;
}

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

export default ServicesPanel;

// 사이트 칸은 서버 쪽 서비스와 대상이 달라 선 하나로 나눈다.
const sitesBlockStyle = { borderTop: `1px solid ${colors.line}`, paddingTop: "1.35rem", marginTop: "0.4rem" };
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
  alignItems: "stretch",
});

const toneLine = (tone) => (tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : tone === "ok" ? colors.ok : colors.lineStrong);

const wlCardStyle = (tone) => ({
  ...card,
  padding: "1.05rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.7rem",
  minWidth: 0,
  borderTop: `3px solid ${toneLine(tone)}`,
});

const wlHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "0.5rem",
};
const wlTitleStyle = { ...sectionTitle, margin: 0 };
const wlSubStyle = {
  fontSize: "0.74rem",
  color: colors.textFaint,
  marginTop: "0.15rem",
  overflowWrap: "anywhere",
};

const tagRowStyle = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.4rem",
};
const tagLabelStyle = { fontSize: "0.72rem", color: colors.textFaint };
const tagStyle = {
  fontSize: "0.95rem",
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
  padding: "0.1rem 0.55rem",
  borderRadius: "6px",
  background: colors.brandSoft,
  border: `1px solid ${colors.brandLine}`,
  color: colors.brandLight,
};
const tagOldStyle = {
  ...tagStyle,
  fontWeight: 500,
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textFaint,
};
const imageStyle = {
  fontSize: "0.74rem",
  color: colors.textFaint,
  overflowWrap: "anywhere",
};

const messageStyle = (tone) => ({
  padding: "0.55rem 0.75rem",
  borderRadius: "8px",
  fontSize: "0.8rem",
  lineHeight: 1.55,
  color: colors.text,
  background: tone === "danger" ? colors.dangerSoft : tone === "warn" ? colors.warnSoft : colors.raised,
  border: `1px solid ${tone === "danger" ? colors.dangerLine : tone === "warn" ? colors.warnLine : colors.line}`,
});

const factsStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "0.55rem 0.8rem",
  margin: 0,
};
const factStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.1rem",
  minWidth: 0,
};
const factNameStyle = { fontSize: "0.72rem", color: colors.textFaint };
const factValueStyle = {
  margin: 0,
  fontSize: "0.84rem",
  fontWeight: 600,
  fontVariantNumeric: "tabular-nums",
  overflowWrap: "anywhere",
};

// 메모리 막대는 카드 아래쪽에 붙여, 높이를 맞춘 카드끼리 같은 자리에 오게 한다.
const meterWrapStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
  marginTop: "auto",
};
const meterHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "0.5rem",
  flexWrap: "wrap",
};
const meterTextStyle = {
  fontSize: "0.78rem",
  fontVariantNumeric: "tabular-nums",
};
const meterTrackStyle = {
  height: "8px",
  borderRadius: "999px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  overflow: "hidden",
};
const meterFillStyle = { height: "100%", borderRadius: "999px" };

const detailsStyle = { fontSize: "0.8rem" };
const summaryStyle = {
  cursor: "pointer",
  color: colors.accent,
  fontSize: "0.78rem",
};
const podListStyle = {
  listStyle: "none",
  margin: "0.45rem 0 0",
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: "0.35rem",
};
const podRowStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.05rem",
  padding: "0.4rem 0.55rem",
  borderRadius: "8px",
  background: colors.raised,
  minWidth: 0,
};
const podNameStyle = {
  fontSize: "0.78rem",
  color: colors.textSoft,
  overflowWrap: "anywhere",
};

const alertListStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
};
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
const warnRowStyle = {
  ...alertRowBase,
  background: colors.warnSoft,
  border: `1px solid ${colors.warnLine}`,
};
const dangerRowStyle = {
  ...alertRowBase,
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
};
const infoRowStyle = {
  ...alertRowBase,
  background: colors.raised,
  border: `1px solid ${colors.line}`,
};
const okBoxStyle = {
  ...alertRowBase,
  alignItems: "center",
  background: colors.okSoft,
  border: `1px solid ${colors.okLine}`,
};

const noteBoxStyle = {
  padding: "0.7rem 0.9rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.8rem",
  lineHeight: 1.6,
};

const errorBoxStyle = {
  ...alertRowBase,
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
};
const loadingBoxStyle = {
  ...noteBoxStyle,
  textAlign: "center",
  padding: "1.4rem",
};
