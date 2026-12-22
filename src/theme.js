/**
 * SJ 관리자 페이지 공통 테마 토큰.
 *
 * 시설물 관리 · API 센터 · SJ 임장 노트의 공통 딥 네이비(#0b1424 → #142440 → #1b3159)를
 * 바탕 틀로 공유하고, 허브 '관리' 그룹의 인디고·바이올렛(#4f46e5 · #a5b4fc)을
 * 관리자 콘솔의 시그니처 포인트로 더했다.
 * 모든 글자·바탕 조합은 WCAG AA(4.5:1 이상) 대비를 지킨다.
 */
export const colors = {
  // 2026-12-22 관리자 콘솔 개편: 그라데이션 · 반투명 카드를 걷어 내고 평평한 바탕 + 또렷한 테두리로 바꿨다.
  // 바탕(backdrop) → 카드(surface) → 카드 안 칸(raised) 세 단계만 쓴다.
  backdrop: "#0e1a2f",
  sidebar: "#0b1424",
  topbar: "rgba(14, 26, 47, 0.94)",
  shell: "#0e1a2f",
  surface: "#14233f",
  surfaceSolid: "#14233f",
  raised: "rgba(148, 178, 232, 0.07)",
  raisedHover: "rgba(148, 178, 232, 0.14)",
  raisedSolid: "#1c2d4d",
  line: "rgba(148, 178, 232, 0.16)",
  lineStrong: "rgba(148, 178, 232, 0.34)",

  text: "#f8fafc",
  textSoft: "rgba(226, 232, 240, 0.86)",
  textFaint: "rgba(226, 232, 240, 0.7)",

  // 관리자 콘솔 시그니처(인디고) + 플랫폼 공통 블루(임장 노트 · 시설물 · API 센터)
  brand: "#4f46e5",
  brandDeep: "#312e81",
  brandLight: "#a5b4fc",
  brandSoft: "rgba(99, 102, 241, 0.2)",
  brandLine: "rgba(165, 180, 252, 0.36)",

  accent: "#7cb0f5",
  accentSolid: "#2563eb",
  accentSoft: "rgba(37, 99, 235, 0.2)",
  accentBar: "rgba(124, 176, 245, 0.42)",

  teal: "#5eead4",
  tealSoft: "rgba(45, 212, 191, 0.15)",
  tealBar: "rgba(94, 234, 212, 0.42)",

  ok: "#34d399",
  okSoft: "rgba(52, 211, 153, 0.13)",
  okLine: "rgba(52, 211, 153, 0.36)",

  warn: "#fbbf24",
  warnSoft: "rgba(251, 191, 36, 0.12)",
  warnLine: "rgba(251, 191, 36, 0.34)",

  danger: "#fca5a5",
  dangerSoft: "rgba(248, 113, 113, 0.14)",
  dangerLine: "rgba(248, 113, 113, 0.4)",

  neutralBar: "rgba(148, 178, 232, 0.3)",

  shadow: "0 14px 36px rgba(4, 9, 20, 0.42)",
  shadowSoft: "0 1px 2px rgba(4, 9, 20, 0.35)",
};

export const card = {
  background: colors.surface,
  border: `1px solid ${colors.line}`,
  borderRadius: "12px",
  boxShadow: colors.shadowSoft,
  color: colors.text,
};

export const sectionTitle = {
  fontSize: "0.98rem",
  fontWeight: 600,
  color: colors.text,
  letterSpacing: "-0.01em",
};

export const label = {
  fontSize: "0.74rem",
  fontWeight: 600,
  letterSpacing: "0.03em",
  color: colors.textFaint,
};

export const hint = {
  fontSize: "0.78rem",
  lineHeight: 1.6,
  color: colors.textFaint,
};

export const ghostButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.35rem",
  padding: "0.45rem 0.85rem",
  borderRadius: "9px",
  border: `1px solid ${colors.line}`,
  background: colors.raised,
  color: colors.textSoft,
  fontSize: "0.82rem",
  fontWeight: 500,
  fontFamily: "inherit",
  cursor: "pointer",
  whiteSpace: "nowrap",
  transition: "background 0.16s ease, border-color 0.16s ease, color 0.16s ease",
};

export const primaryButton = {
  ...ghostButton,
  border: `1px solid ${colors.brand}`,
  background: colors.brand,
  color: "#ffffff",
  fontWeight: 600,
};

export const chip = {
  padding: "0.35rem 0.72rem",
  borderRadius: "999px",
  border: `1px solid ${colors.line}`,
  background: colors.raised,
  color: colors.textSoft,
  fontSize: "0.78rem",
  fontWeight: 500,
  fontFamily: "inherit",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

export const chipOn = {
  ...chip,
  border: `1px solid ${colors.brandLight}`,
  background: colors.brandSoft,
  color: "#ffffff",
  fontWeight: 600,
};

export function badgeStyle(tone) {
  if (tone === "ok") {
    return {
      ...baseBadgeStyle,
      color: colors.ok,
      background: colors.okSoft,
      border: `1px solid ${colors.okLine}`,
    };
  }
  if (tone === "warn") {
    return {
      ...baseBadgeStyle,
      color: colors.warn,
      background: colors.warnSoft,
      border: `1px solid ${colors.warnLine}`,
    };
  }
  if (tone === "danger") {
    return {
      ...baseBadgeStyle,
      color: colors.danger,
      background: colors.dangerSoft,
      border: `1px solid ${colors.dangerLine}`,
    };
  }
  if (tone === "brand") {
    return {
      ...baseBadgeStyle,
      color: colors.brandLight,
      background: colors.brandSoft,
      border: `1px solid ${colors.brandLine}`,
    };
  }
  return {
    ...baseBadgeStyle,
    color: colors.textSoft,
    background: colors.raised,
    border: `1px solid ${colors.line}`,
  };
}

const baseBadgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.3rem",
  padding: "0.2rem 0.56rem",
  borderRadius: "999px",
  fontSize: "0.73rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
};
