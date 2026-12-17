import React from "react";
import { badgeStyle, card, colors, ghostButton, primaryButton } from "../theme";

/**
 * 관리자 권한이 없거나(403) 서버 관리자 목록이 비어 있을 때 보여 주는 안내 화면.
 */
function AccessDenied({ username, adminListConfigured, errorMessage, hubUrl, onLogout, onRetry }) {
  const isUnconfigured = adminListConfigured === false;

  return (
    <section style={wrapStyle}>
      <div style={boxStyle}>
        <div style={iconWrapStyle} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.5-4.4-1.1-7.5-4.9-7.5-9.5V6L12 3z"
              stroke={colors.danger}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" stroke={colors.danger} strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>

        <span style={badgeStyle(isUnconfigured ? "warn" : "danger")}>
          {isUnconfigured ? "HTTP 403 · 관리자 미설정" : "HTTP 403 · 접근 제한"}
        </span>

        <h2 style={titleStyle}>
          {isUnconfigured ? "관리자 계정이 아직 설정되지 않았습니다" : "관리자 권한이 필요한 페이지입니다"}
        </h2>

        <p style={descStyle}>
          {errorMessage ||
            (isUnconfigured
              ? "관리자 서버의 환경변수 ADMIN_USERNAMES 가 비어 있어 모든 접근을 차단하고 있습니다. 운영자 계정을 설정한 뒤 다시 시도해 주세요."
              : "현재 로그인한 계정은 관리자 허용 목록(ADMIN_USERNAMES)에 포함되어 있지 않습니다.")}
        </p>

        {username && (
          <div style={accountBoxStyle}>
            <span style={accountLabelStyle}>현재 로그인 계정</span>
            <strong style={accountValueStyle}>{username}</strong>
          </div>
        )}

        <div style={actionRowStyle}>
          <a href={hubUrl} style={{ ...primaryButton, textDecoration: "none" }}>
            허브로 돌아가기
          </a>
          <button type="button" style={ghostButton} onClick={onLogout}>
            다른 계정으로 로그인
          </button>
          {onRetry && (
            <button type="button" style={ghostButton} onClick={onRetry}>
              다시 확인
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default AccessDenied;

const wrapStyle = {
  maxWidth: "36rem",
  margin: "3.5rem auto",
  padding: "0 1rem",
};

const boxStyle = {
  ...card,
  padding: "2rem 1.75rem",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  textAlign: "center",
  gap: "0.9rem",
};

const iconWrapStyle = {
  width: "56px",
  height: "56px",
  borderRadius: "16px",
  background: colors.dangerSoft,
  border: `1px solid ${colors.dangerLine}`,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const titleStyle = {
  fontSize: "1.22rem",
  fontWeight: 700,
  color: colors.text,
  lineHeight: 1.4,
};

const descStyle = {
  fontSize: "0.9rem",
  lineHeight: 1.65,
  color: colors.textSoft,
  maxWidth: "28rem",
};

const accountBoxStyle = {
  width: "100%",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "0.7rem 1rem",
  borderRadius: "10px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  fontSize: "0.85rem",
};

const accountLabelStyle = { color: colors.textFaint };
const accountValueStyle = { color: colors.text, fontWeight: 600 };

const actionRowStyle = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: "0.6rem",
  marginTop: "0.4rem",
};
