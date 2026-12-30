import React from "react";
import { formatNumber } from "../api";
import { badgeStyle, card, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader } from "./ui";

const ACTIVITY_LABELS = {
  FAVORITE: { text: "관심 단지", tone: "brand" },
  REVIEW: { text: "임장 기록", tone: "ok" },
  PLAN: { text: "임장 계획", tone: "warn" },
};

/**
 * 회원 현황 — member 스키마 기반 회원별 활동 집계 및 최근 활동 목록(읽기 전용).
 */
function MembersPanel({ data, loading, error, onRefresh }) {
  const isPhone = useIsPhone();
  const ready = data && data.ready;
  const summary = (data && data.summary) || {};
  const users = (data && data.users) || [];
  const activities = (data && data.recent_activities) || [];
  const tables = (data && data.tables) || {};

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="회원 현황"
        description="임장 노트(member 스키마)에 기록을 남긴 활동 회원의 관심 단지, 임장 기록(사진 · 영상 · 본 매물 포함), 임장 계획, 카카오 알림 연결 현황입니다."
        meta={data && data.checked_at ? `조회 시각 ${data.checked_at}` : null}
        actions={
          <>
            <button type="button" style={ghostButton} onClick={onRefresh} disabled={loading}>
              {loading ? "조회 중..." : "↻ 새로고침"}
            </button>
          </>
        }
      />

      {error && <div style={errorBoxStyle}>{error}</div>}

      {data && !ready && (
        <div style={warnBoxStyle}>
          {data.message || "회원 데이터를 조회할 수 없습니다. DB 설정 또는 member 스키마 권한을 확인해 주세요."}
        </div>
      )}

      {ready && (
        <>
          <div style={kpiGridStyle(isPhone)}>
            <KpiCard title="활동 회원" value={formatNumber(summary.active_users)} accent={colors.brandLight} />
            <KpiCard title="관심 단지" value={formatNumber(summary.favorite_count)} accent={colors.accent} />
            <KpiCard title="임장 기록" value={formatNumber(summary.review_count)} accent={colors.ok} />
            <KpiCard title="임장 계획" value={formatNumber(summary.plan_count)} accent={colors.warn} />
            <KpiCard title="임장 사진 · 영상" value={formatNumber(summary.review_file_count)} accent={colors.accent} />
            <KpiCard title="본 매물" value={formatNumber(summary.review_listing_count)} accent={colors.brandLight} />
            <KpiCard title="단지 메모" value={formatNumber(summary.note_count)} accent={colors.teal} />
            <KpiCard title="카카오 알림" value={formatNumber(summary.kakao_linked_count)} accent={colors.ok} />
            {/* 임장 보고서 링크 공유(2026-12-30): 열려 있는 링크 수 · 그 링크를 연 횟수. 링크 값은 서버가 읽지 않는다 */}
            <KpiCard title="공유 링크" value={formatNumber(summary.report_share_count)} accent={colors.brandLight} />
            <KpiCard title="공유 열람" value={formatNumber(summary.report_share_view_count)} accent={colors.teal} />
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>회원별 활동 요약 ({formatNumber(users.length)}명)</span>
              <span style={hint}>최근 활동 순 · 최대 100명</span>
            </div>
            {users.length === 0 ? (
              <p style={emptyTextStyle}>활동 기록이 있는 회원이 아직 없습니다.</p>
            ) : (
              <div style={tableWrapStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>계정</th>
                      <th style={thRightStyle}>관심</th>
                      <th style={thRightStyle}>임장 기록</th>
                      <th style={thRightStyle}>임장 계획</th>
                      <th style={thRightStyle}>사진 · 영상</th>
                      <th style={thRightStyle}>본 매물</th>
                      <th style={thRightStyle}>공유</th>
                      <th style={thRightStyle}>메모</th>
                      <th style={thRightStyle}>최근 본</th>
                      <th style={thStyle}>카카오 알림</th>
                      <th style={thStyle}>최근 활동</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.username} style={trStyle}>
                        <td style={tdStrongStyle}>{u.username}</td>
                        <td style={tdRightStyle}>{formatNumber(u.favorite_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.review_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.plan_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.review_file_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.review_listing_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.report_share_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.note_count)}</td>
                        <td style={tdRightStyle}>{formatNumber(u.recent_count)}</td>
                        <td style={tdStyle}>
                          {u.kakao_linked ? (
                            <span style={badgeStyle(u.kakao_enabled ? "ok" : "warn")}>
                              {u.kakao_enabled ? "연결됨" : "일시중지"}
                            </span>
                          ) : (
                            <span style={faintTextStyle}>미연결</span>
                          )}
                        </td>
                        <td style={tdMonoStyle}>{u.last_activity_at || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div style={panelCardStyle}>
            <div style={panelHeadStyle}>
              <span style={sectionTitle}>최근 활동 기록</span>
              <span style={hint}>관심 · 임장 기록 · 계획 최근 20건</span>
            </div>
            {activities.length === 0 ? (
              <p style={emptyTextStyle}>최근 활동 기록이 없습니다.</p>
            ) : (
              <div style={activityListStyle}>
                {activities.map((act, idx) => {
                  const meta = ACTIVITY_LABELS[act.activity_type] || { text: act.activity_type, tone: "neutral" };
                  return (
                    <div key={`${act.activity_type}-${act.username}-${act.happened_at}-${idx}`} style={activityRowStyle(isPhone)}>
                      <div style={activityLeftStyle}>
                        <span style={badgeStyle(meta.tone)}>{meta.text}</span>
                        <strong style={tdStrongStyle}>{act.username}</strong>
                        <span style={activityTargetStyle}>{act.target_name}</span>
                        {act.sub_info && <span style={faintTextStyle}>({act.sub_info})</span>}
                      </div>
                      <span style={tdMonoStyle}>{act.happened_at || "-"}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {Object.keys(tables).length > 0 && (
            <div style={tableStatusRowStyle}>
              <span style={label}>표 연동 상태</span>
              <div style={chipWrapStyle}>
                {Object.entries(tables).map(([name, ok]) => (
                  <span key={name} style={badgeStyle(ok ? "ok" : "warn")}>
                    member.{name}: {ok ? "연동" : "없음/권한없음"}
                  </span>
                ))}
              </div>
            </div>
          )}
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

export default MembersPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const kpiGridStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fill, minmax(165px, 1fr))",
  gap: "0.75rem",
});

const kpiCardStyle = {
  ...card,
  padding: "0.95rem 1.05rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
};

const kpiNumStyle = {
  fontSize: "1.5rem",
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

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

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  minWidth: "620px",
  fontSize: "0.84rem",
};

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
const faintTextStyle = { color: colors.textFaint, fontSize: "0.8rem" };

const activityListStyle = { display: "flex", flexDirection: "column", gap: "0.45rem" };

const activityRowStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "flex-start" : "center",
  gap: "0.45rem",
  padding: "0.65rem 0.85rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
});

const activityLeftStyle = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.5rem",
  minWidth: 0,
};

const activityTargetStyle = { color: colors.textSoft, fontSize: "0.84rem", overflowWrap: "anywhere" };

const tableStatusRowStyle = {
  ...card,
  padding: "0.9rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
};

const chipWrapStyle = { display: "flex", flexWrap: "wrap", gap: "0.45rem" };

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
