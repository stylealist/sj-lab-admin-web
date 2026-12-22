import React, { useEffect, useState } from "react";
import { createNotice, takeDownNotice, updateNotice } from "../api";
import { badgeStyle, card, chip, chipOn, colors, ghostButton, hint, primaryButton, sectionTitle } from "../theme";
import { PageHeader } from "./ui";

/**
 * 공지 관리(2026-12-22 사용자 요청). 여기서 쓴 공지가 다섯 사이트 화면 위쪽(헤더 바로 아래)에 뜬다(2026-12-23 아래쪽에서 옮김)
 * (각 사이트의 로그인 확인 코드가 GET /admin/notices/active 로 받는다).
 * 지우지 않고 "내리기" 만 한다. 쓰기는 관리자만 — 둘러보기 계정은 목록만 본다.
 */

const SITE_LABELS = {
  hub: "허브",
  map: "시설물 관리",
  estate: "임장 노트",
  openapi: "API 센터",
  admin: "관리자",
};

const LEVELS = [
  { id: "INFO", label: "안내", color: "#60a5fa" },
  { id: "WARN", label: "점검", color: "#fbbf24" },
  { id: "CRITICAL", label: "긴급", color: "#f87171" },
];

const STATUS = {
  LIVE: { label: "게시 중", tone: "ok" },
  SCHEDULED: { label: "예약", tone: "warn" },
  ENDED: { label: "기간 끝남", tone: "neutral" },
  OFF: { label: "내림", tone: "neutral" },
};

const EMPTY_FORM = { message: "", level: "INFO", sites: [], linkUrl: "", startsAt: "", endsAt: "" };

/** 서버가 주는 "2026-12-22 15:00" → datetime-local 값 "2026-12-22T15:00" */
function toInput(value) {
  return value ? String(value).replace(" ", "T").slice(0, 16) : "";
}

function levelOf(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

function NoticesPanel({ data, loading, error, onRefresh, isTour }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", tone: "" });

  const ready = data && data.ready;
  const items = (data && data.items) || [];
  const sites = (data && data.sites) || Object.keys(SITE_LABELS);
  const max = (data && data.message_max) || 300;
  const canWrite = ready && !isTour;

  useEffect(() => {
    if (!message.text || message.tone === "danger") return undefined;
    const timer = window.setTimeout(() => setMessage({ text: "", tone: "" }), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const toggleSite = (site) =>
    setForm((prev) => ({
      ...prev,
      sites: prev.sites.includes(site) ? prev.sites.filter((s) => s !== site) : [...prev.sites, site],
    }));

  const startEdit = (item) => {
    setEditingId(item.notice_id);
    setForm({
      message: item.message || "",
      level: item.level || "INFO",
      sites: item.sites || [],
      linkUrl: item.link_url || "",
      startsAt: toInput(item.starts_at),
      endsAt: toInput(item.ends_at),
    });
    setMessage({ text: "", tone: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.message.trim()) {
      setMessage({ text: "공지 내용을 적어 주세요.", tone: "danger" });
      return;
    }
    const body = {
      message: form.message,
      level: form.level,
      sites: form.sites,
      link_url: form.linkUrl,
      starts_at: form.startsAt || null,
      ends_at: form.endsAt || null,
    };
    setSaving(true);
    try {
      if (editingId) {
        await updateNotice(editingId, body);
        setMessage({ text: "공지를 고쳤습니다. 사이트에는 30초 안에 바뀝니다.", tone: "ok" });
      } else {
        await createNotice(body);
        setMessage({ text: "공지를 올렸습니다. 사이트에는 30초 안에 뜹니다.", tone: "ok" });
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      onRefresh();
    } catch (err) {
      setMessage({ text: err.message || "저장하지 못했습니다.", tone: "danger" });
    } finally {
      setSaving(false);
    }
  };

  const takeDown = async (item) => {
    if (!window.confirm("이 공지를 내릴까요? 사이트에서 사라지고 목록에는 '내림' 으로 남습니다.")) return;
    try {
      await takeDownNotice(item.notice_id);
      if (editingId === item.notice_id) cancelEdit();
      setMessage({ text: "공지를 내렸습니다.", tone: "ok" });
      onRefresh();
    } catch (err) {
      setMessage({ text: err.message || "내리지 못했습니다.", tone: "danger" });
    }
  };

  const level = levelOf(form.level);

  return (
    <div style={wrapStyle}>
      <PageHeader
        title="공지"
        description="여기서 올린 공지가 허브 · 시설물 관리 · 임장 노트 · API 센터 · 관리자 화면 위쪽, 헤더 바로 아래에 뜹니다. 지우지 않고 내리기만 합니다."
        meta={data && data.checked_at ? `조회 시각 ${data.checked_at}` : null}
        actions={
          <button type="button" style={ghostButton} onClick={onRefresh} disabled={loading}>
            {loading ? "조회 중..." : "↻ 새로고침"}
          </button>
        }
      />

      {error && <div style={errorBoxStyle}>{error}</div>}
      {data && !ready && <div style={warnBoxStyle}>{data.message || "공지 기능을 쓸 수 없습니다."}</div>}
      {message.text && (
        <div style={message.tone === "danger" ? errorBoxStyle : okBoxStyle} role="status">
          {message.text}
        </div>
      )}

      {ready && (
        <div style={columnsStyle}>
          <form style={formCardStyle} onSubmit={submit}>
            <div style={formHeadStyle}>
              <span style={sectionTitle}>{editingId ? `공지 고치기 (#${editingId})` : "새 공지"}</span>
              {isTour && <span style={hint}>둘러보기 모드라 보기만 됩니다</span>}
            </div>

            <label style={fieldStyle}>
              <span style={fieldLabelStyle}>내용</span>
              <textarea
                style={textareaStyle}
                value={form.message}
                maxLength={max}
                rows={3}
                disabled={!canWrite}
                placeholder="예) 12월 24일 02:00 ~ 04:00 서버 점검으로 지도가 잠시 열리지 않습니다."
                onChange={(e) => set("message", e.target.value)}
              />
              <span style={counterStyle}>
                {form.message.length} / {max}자 · 줄바꿈은 띄어쓰기로 바뀝니다
              </span>
            </label>

            <div style={fieldStyle}>
              <span style={fieldLabelStyle}>종류</span>
              <div style={chipRowStyle}>
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    disabled={!canWrite}
                    style={form.level === l.id ? chipOn : chip}
                    onClick={() => set("level", l.id)}
                  >
                    <span style={{ ...dotStyle, background: l.color }} aria-hidden="true" />
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={fieldStyle}>
              <span style={fieldLabelStyle}>보일 사이트 (안 고르면 전체)</span>
              <div style={chipRowStyle}>
                <button
                  type="button"
                  disabled={!canWrite}
                  style={form.sites.length === 0 ? chipOn : chip}
                  onClick={() => set("sites", [])}
                >
                  전체
                </button>
                {sites.map((site) => (
                  <button
                    key={site}
                    type="button"
                    disabled={!canWrite}
                    style={form.sites.includes(site) ? chipOn : chip}
                    onClick={() => toggleSite(site)}
                  >
                    {SITE_LABELS[site] || site}
                  </button>
                ))}
              </div>
            </div>

            <div style={rowStyle}>
              <label style={halfFieldStyle}>
                <span style={fieldLabelStyle}>시작 (비우면 지금)</span>
                <input
                  type="datetime-local"
                  style={inputStyle}
                  value={form.startsAt}
                  disabled={!canWrite}
                  onChange={(e) => set("startsAt", e.target.value)}
                />
              </label>
              <label style={halfFieldStyle}>
                <span style={fieldLabelStyle}>끝 (비우면 내릴 때까지)</span>
                <input
                  type="datetime-local"
                  style={inputStyle}
                  value={form.endsAt}
                  disabled={!canWrite}
                  onChange={(e) => set("endsAt", e.target.value)}
                />
              </label>
            </div>

            <label style={fieldStyle}>
              <span style={fieldLabelStyle}>자세히 링크 (선택)</span>
              <input
                type="url"
                style={inputStyle}
                value={form.linkUrl}
                disabled={!canWrite}
                placeholder="https://"
                onChange={(e) => set("linkUrl", e.target.value)}
              />
            </label>

            <div style={fieldStyle}>
              <span style={fieldLabelStyle}>미리 보기</span>
              <div style={previewStyle(level.color)}>
                <span style={previewTagStyle(level.color)}>{level.label}</span>
                <span style={previewTextStyle}>
                  {form.message.trim() || "공지 내용이 여기에 보입니다."}
                  {form.linkUrl.trim() && <span style={previewLinkStyle}>자세히</span>}
                </span>
                <span style={previewCloseStyle} aria-hidden="true">×</span>
              </div>
            </div>

            <div style={actionsStyle}>
              {editingId && (
                <button type="button" style={ghostButton} onClick={cancelEdit} disabled={saving}>
                  취소
                </button>
              )}
              <button type="submit" style={primaryButton} disabled={!canWrite || saving}>
                {saving ? "저장 중..." : editingId ? "고친 내용 저장" : "공지 올리기"}
              </button>
            </div>
          </form>

          <div style={listCardStyle}>
            <div style={formHeadStyle}>
              <span style={sectionTitle}>공지 목록 ({items.length}개)</span>
              <span style={hint}>게시 중 · 예약이 위에 옵니다 · 최근 100개</span>
            </div>
            {items.length === 0 ? (
              <p style={emptyStyle}>아직 올린 공지가 없습니다.</p>
            ) : (
              <ul style={listStyle}>
                {items.map((item) => {
                  const status = STATUS[item.status] || STATUS.OFF;
                  const lv = levelOf(item.level);
                  const live = item.status === "LIVE" || item.status === "SCHEDULED";
                  return (
                    <li key={item.notice_id} style={itemStyle(editingId === item.notice_id)}>
                      <div style={itemTopStyle}>
                        <span style={badgeStyle(status.tone)}>{status.label}</span>
                        <span style={levelTagStyle(lv.color)}>{lv.label}</span>
                        <span style={itemIdStyle}>#{item.notice_id}</span>
                      </div>
                      <p style={itemMessageStyle(live)}>{item.message}</p>
                      <div style={itemMetaStyle}>
                        <span>
                          {item.sites && item.sites.length
                            ? item.sites.map((s) => SITE_LABELS[s] || s).join(" · ")
                            : "전체 사이트"}
                        </span>
                        <span>
                          {item.starts_at} ~ {item.ends_at || "내릴 때까지"}
                        </span>
                        <span>
                          {item.created_by}
                          {item.updated_at ? ` · 고침 ${item.updated_at}` : ""}
                        </span>
                        {item.link_url && (
                          <a href={item.link_url} target="_blank" rel="noopener noreferrer" style={metaLinkStyle}>
                            링크
                          </a>
                        )}
                      </div>
                      {canWrite && (
                        <div style={itemActionsStyle}>
                          <button type="button" style={smallButtonStyle} onClick={() => startEdit(item)}>
                            {item.status === "OFF" ? "고쳐서 다시 올리기" : "고치기"}
                          </button>
                          {item.status !== "OFF" && (
                            <button type="button" style={smallDangerButtonStyle} onClick={() => takeDown(item)}>
                              내리기
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NoticesPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const columnsStyle = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: "1rem",
};

const formCardStyle = {
  ...card,
  flex: "1 1 22rem",
  maxWidth: "100%",
  minWidth: 0,
  padding: "1.15rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.95rem",
  boxSizing: "border-box",
};

const listCardStyle = {
  ...card,
  flex: "999 1 26rem",
  minWidth: 0,
  padding: "1.15rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.85rem",
  boxSizing: "border-box",
};

const formHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.4rem",
};

const fieldStyle = { display: "flex", flexDirection: "column", gap: "0.35rem", minWidth: 0 };
const rowStyle = { display: "flex", flexWrap: "wrap", gap: "0.75rem" };
const halfFieldStyle = { ...fieldStyle, flex: "1 1 11rem" };
const fieldLabelStyle = { fontSize: "0.76rem", fontWeight: 600, color: colors.textFaint };

const inputStyle = {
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

const textareaStyle = { ...inputStyle, resize: "vertical", minHeight: "4.6rem", lineHeight: 1.55 };
const counterStyle = { fontSize: "0.74rem", color: colors.textFaint, textAlign: "right" };
const chipRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.4rem" };
const dotStyle = { display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", marginRight: "0.35rem" };
const actionsStyle = { display: "flex", justifyContent: "flex-end", gap: "0.5rem", flexWrap: "wrap" };

// 미리 보기는 사이트에 뜨는 모양(로그인 확인 코드의 showNotices)과 같은 값이다.
const previewStyle = (color) => ({
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  padding: "12px 10px 12px 16px",
  borderRadius: "12px",
  background: "rgba(15,27,51,0.97)",
  border: "1px solid rgba(148,163,184,0.28)",
  borderLeft: `4px solid ${color}`,
  color: "#e2e8f0",
  fontSize: "15px",
  lineHeight: 1.6,
});
const previewTagStyle = (color) => ({
  flex: "0 0 auto",
  marginTop: "1px",
  padding: "1px 8px",
  borderRadius: "999px",
  fontSize: "13px",
  fontWeight: 700,
  color: "#0b1424",
  background: color,
});
const previewTextStyle = { flex: "1 1 auto", minWidth: 0, overflowWrap: "anywhere", wordBreak: "keep-all" };
const previewLinkStyle = { marginLeft: "8px", color: "#93c5fd", textDecoration: "underline", whiteSpace: "nowrap" };
const previewCloseStyle = { flex: "0 0 auto", width: "28px", textAlign: "center", color: "#94a3b8", fontSize: "20px", lineHeight: "22px" };

const listStyle = { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" };
const itemStyle = (editing) => ({
  padding: "0.8rem 0.9rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${editing ? colors.brandLight : colors.line}`,
  display: "flex",
  flexDirection: "column",
  gap: "0.45rem",
  minWidth: 0,
});
const itemTopStyle = { display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" };
const levelTagStyle = (color) => ({
  padding: "0.1rem 0.5rem",
  borderRadius: "999px",
  fontSize: "0.72rem",
  fontWeight: 700,
  color: "#0b1424",
  background: color,
});
const itemIdStyle = { marginLeft: "auto", fontSize: "0.74rem", color: colors.textFaint };
const itemMessageStyle = (live) => ({
  margin: 0,
  fontSize: "0.9rem",
  lineHeight: 1.55,
  color: live ? colors.text : colors.textFaint,
  overflowWrap: "anywhere",
  wordBreak: "keep-all",
});
const itemMetaStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.3rem 0.9rem",
  fontSize: "0.76rem",
  color: colors.textFaint,
};
const metaLinkStyle = { color: colors.accent };
const itemActionsStyle = { display: "flex", gap: "0.4rem", flexWrap: "wrap" };
const smallButtonStyle = { ...ghostButton, padding: "0.3rem 0.7rem", fontSize: "0.78rem" };
const smallDangerButtonStyle = {
  ...smallButtonStyle,
  color: colors.danger,
  border: `1px solid ${colors.dangerLine}`,
  background: colors.dangerSoft,
};
const emptyStyle = { color: colors.textFaint, fontSize: "0.86rem", padding: "0.5rem 0", margin: 0 };

const boxBase = { padding: "0.85rem 1rem", borderRadius: "10px", fontSize: "0.86rem", lineHeight: 1.6 };
const errorBoxStyle = { ...boxBase, background: colors.dangerSoft, border: `1px solid ${colors.dangerLine}`, color: colors.danger };
const warnBoxStyle = { ...boxBase, background: colors.warnSoft, border: `1px solid ${colors.warnLine}`, color: colors.warn };
const okBoxStyle = { ...boxBase, background: colors.okSoft, border: `1px solid ${colors.okLine}`, color: colors.ok };
