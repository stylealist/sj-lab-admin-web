import React, { useState } from "react";
import { colors } from "../theme";
import useIsPhone from "../useIsPhone";

/**
 * 관리자 화면 공통 부품(2026-12-22 개편).
 * 탭마다 따로 만들던 제목 줄 · 숫자 카드를 한 모양으로 맞춘다.
 */

/** 페이지 맨 위 제목 줄: 제목 · 한 줄 설명 · 기준 시각 · 오른쪽 버튼. */
export function PageHeader({ title, description, meta, actions }) {
  const isPhone = useIsPhone();
  return (
    <div style={headerWrapStyle(isPhone)}>
      <div style={headerTextStyle}>
        <h2 style={headerTitleStyle(isPhone)}>{title}</h2>
        {description && <p style={headerDescStyle}>{description}</p>}
        {meta && (
          <span style={metaStyle}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            {meta}
          </span>
        )}
      </div>
      {actions && <div style={headerActionsStyle(isPhone)}>{actions}</div>}
    </div>
  );
}

/**
 * 숫자 타일. onClick 이 있으면 눌러서 그 탭으로 간다.
 * tone 은 왼쪽 띠 색(상태)이고, 숫자 글자는 늘 본문 색이다.
 */
export function StatTile({ label, value, unit, sub, tone, onClick, wide }) {
  const [hover, setHover] = useState(false);
  const clickable = typeof onClick === "function";
  const Tag = clickable ? "button" : "div";
  return (
    <Tag
      type={clickable ? "button" : undefined}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      style={tileStyle(clickable && hover, wide)}
    >
      <span style={{ ...tileBarStyle, background: toneColor(tone) }} aria-hidden="true" />
      <span style={tileLabelStyle}>
        {label}
        {clickable && <span style={tileArrowStyle(hover)} aria-hidden="true">→</span>}
      </span>
      <span style={tileValueRowStyle}>
        <strong style={tileValueStyle}>{value}</strong>
        {unit && <span style={tileUnitStyle}>{unit}</span>}
      </span>
      {sub && <span style={tileSubStyle}>{sub}</span>}
    </Tag>
  );
}

/** 상태 점 + 글자(색만으로 상태를 알리지 않게 글자를 늘 함께 쓴다). */
export function StatusDot({ tone, text }) {
  return (
    <span style={dotWrapStyle}>
      <span style={{ ...dotStyle, background: toneColor(tone) }} aria-hidden="true" />
      {text}
    </span>
  );
}

/**
 * 쪽 번호(2026-12-22). 이전 · 다음 두 버튼만 있으면 30쪽에 가려고 29번을 눌러야 했다.
 * 처음 · 끝 쪽과 지금 쪽 둘레 번호를 보이고 사이는 "…" 로 줄인다. 폰에서는 둘레를 하나씩만 보인다.
 * moreAfter 가 true 면 끝 쪽 뒤에도 더 있다는 뜻이다(서버가 끝까지 세지 않았을 때). 그때는 › 로 다음 쪽에 간다.
 */
export function Pager({ page, lastPage, moreAfter, disabled, onChange }) {
  const isPhone = useIsPhone();
  const last = Math.max(1, lastPage || 1);
  const canNext = page < last || (moreAfter && page === last);
  const around = isPhone ? 1 : 2;
  const numbers = pageNumbers(page, last, around);
  const go = (next) => {
    if (!disabled && next >= 1 && next !== page) onChange(next);
  };
  return (
    <nav aria-label="쪽 번호" style={pagerNavStyle}>
      <button type="button" style={pagerArrowStyle(disabled || page <= 1)} disabled={disabled || page <= 1}
        onClick={() => go(page - 1)} aria-label="이전 쪽">
        ‹
      </button>
      {numbers.map((n, i) =>
        n === "gap" ? (
          <span key={"gap" + i} style={pagerGapStyle} aria-hidden="true">…</span>
        ) : (
          <button
            key={n}
            type="button"
            style={pagerNumStyle(n === page, disabled)}
            disabled={disabled}
            aria-current={n === page ? "page" : undefined}
            aria-label={n + "쪽"}
            onClick={() => go(n)}
          >
            {n}
          </button>
        )
      )}
      {moreAfter && <span style={pagerGapStyle} aria-hidden="true">…</span>}
      <button type="button" style={pagerArrowStyle(disabled || !canNext)} disabled={disabled || !canNext}
        onClick={() => go(page + 1)} aria-label="다음 쪽">
        ›
      </button>
    </nav>
  );
}

/** 1 … p-2 p-1 p p+1 p+2 … last. 칸 수가 늘 비슷하게 남도록 양 끝 근처에서는 반대쪽을 더 보인다. */
export function pageNumbers(page, last, around) {
  const width = around * 2 + 1;
  let start = Math.max(1, page - around);
  let end = Math.min(last, page + around);
  if (end - start + 1 < width) {
    if (start === 1) end = Math.min(last, start + width - 1);
    else if (end === last) start = Math.max(1, end - width + 1);
  }
  const out = [];
  if (start > 1) {
    out.push(1);
    // 한 쪽만 건너뛰는 "…" 는 그 번호를 그대로 보이는 편이 낫다.
    if (start === 3) out.push(2);
    else if (start > 3) out.push("gap");
  }
  for (let n = start; n <= end; n += 1) out.push(n);
  if (end < last) {
    if (end === last - 2) out.push(last - 1);
    else if (end < last - 2) out.push("gap");
    out.push(last);
  }
  return out;
}

export function toneColor(tone) {
  if (tone === "ok") return colors.ok;
  if (tone === "warn") return colors.warn;
  if (tone === "danger") return colors.danger;
  if (tone === "brand") return colors.brandLight;
  if (tone === "accent") return colors.accent;
  if (tone === "teal") return colors.teal;
  return colors.neutralBar;
}

const headerWrapStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  justifyContent: "space-between",
  alignItems: isPhone ? "stretch" : "flex-end",
  gap: isPhone ? "0.8rem" : "1.25rem",
  paddingBottom: "1rem",
  borderBottom: `1px solid ${colors.line}`,
});

const headerTextStyle = { display: "flex", flexDirection: "column", gap: "0.35rem", minWidth: 0 };

const headerTitleStyle = (isPhone) => ({
  fontSize: isPhone ? "1.22rem" : "1.45rem",
  fontWeight: 700,
  color: colors.text,
  letterSpacing: "-0.02em",
  lineHeight: 1.25,
});

const headerDescStyle = {
  fontSize: "0.86rem",
  lineHeight: 1.6,
  color: colors.textFaint,
  maxWidth: "52rem",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
};

const metaStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  alignSelf: "flex-start",
  marginTop: "0.15rem",
  padding: "0.18rem 0.55rem",
  borderRadius: "6px",
  background: colors.raised,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.74rem",
  fontVariantNumeric: "tabular-nums",
};

const headerActionsStyle = (isPhone) => ({
  display: "flex",
  alignItems: "center",
  gap: "0.45rem",
  flexWrap: "wrap",
  justifyContent: isPhone ? "flex-start" : "flex-end",
  flexShrink: 0,
});

const tileStyle = (hover, wide) => ({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
  minWidth: 0,
  padding: "0.95rem 1rem 0.95rem 1.15rem",
  borderRadius: "12px",
  border: `1px solid ${hover ? colors.lineStrong : colors.line}`,
  background: hover ? colors.raisedSolid : colors.surface,
  color: colors.text,
  textAlign: "left",
  font: "inherit",
  cursor: hover ? "pointer" : "default",
  overflow: "hidden",
  gridColumn: wide ? "1 / -1" : undefined,
  transition: "background 0.15s ease, border-color 0.15s ease",
});

const tileBarStyle = {
  position: "absolute",
  left: 0,
  top: "0.85rem",
  bottom: "0.85rem",
  width: "3px",
  borderRadius: "0 3px 3px 0",
};

const tileLabelStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0.4rem",
  fontSize: "0.78rem",
  fontWeight: 600,
  color: colors.textFaint,
  whiteSpace: "nowrap",
};

const tileArrowStyle = (hover) => ({
  color: hover ? colors.brandLight : "transparent",
  transition: "color 0.15s ease",
});

const tileValueRowStyle = { display: "flex", alignItems: "baseline", gap: "0.3rem", minWidth: 0 };

const tileValueStyle = {
  fontSize: "1.6rem",
  fontWeight: 700,
  lineHeight: 1.15,
  color: colors.text,
  fontVariantNumeric: "tabular-nums",
  letterSpacing: "-0.02em",
  whiteSpace: "nowrap",
};

const tileUnitStyle = { fontSize: "0.82rem", color: colors.textFaint, whiteSpace: "nowrap" };

const tileSubStyle = {
  fontSize: "0.76rem",
  color: colors.textFaint,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const dotWrapStyle = { display: "inline-flex", alignItems: "center", gap: "0.4rem" };

const dotStyle = { width: "8px", height: "8px", borderRadius: "50%", flexShrink: 0 };

const pagerNavStyle = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: "0.3rem",
};

const pagerBaseStyle = {
  minWidth: "2.1rem",
  height: "2.1rem",
  padding: "0 0.45rem",
  borderRadius: "8px",
  fontFamily: "inherit",
  fontSize: "0.84rem",
  fontVariantNumeric: "tabular-nums",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box",
};

const pagerNumStyle = (on, disabled) => ({
  ...pagerBaseStyle,
  border: `1px solid ${on ? colors.brandLine : colors.line}`,
  background: on ? colors.brandSoft : colors.raised,
  color: on ? colors.text : colors.textSoft,
  fontWeight: on ? 700 : 500,
  cursor: disabled ? "default" : "pointer",
  opacity: disabled && !on ? 0.6 : 1,
});

const pagerArrowStyle = (off) => ({
  ...pagerBaseStyle,
  border: `1px solid ${colors.line}`,
  background: "transparent",
  color: off ? colors.textFaint : colors.text,
  fontSize: "1.05rem",
  cursor: off ? "default" : "pointer",
  opacity: off ? 0.45 : 1,
});

const pagerGapStyle = {
  color: colors.textFaint,
  padding: "0 0.15rem",
  fontSize: "0.84rem",
};
