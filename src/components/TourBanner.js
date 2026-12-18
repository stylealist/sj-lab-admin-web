import React from "react";
import { colors } from "../theme";
import useIsPhone from "../useIsPhone";

/**
 * 둘러보기 모드 안내 띠. 관리자가 아닌 로그인 계정(체험용 포함)은 화면을 그대로 둘러볼 수 있지만
 * 서버가 아이디 · 관심 단지 · API 키 · 내부 주소를 가린 값을 내려 준다(sj-lab-admin TourMasker).
 */
function TourBanner() {
  const isPhone = useIsPhone();
  return (
    <div style={wrapStyle(isPhone)} role="note">
      <span style={pillStyle}>둘러보기 모드</span>
      <span style={textStyle}>
        포트폴리오 공개용 화면입니다. 숫자와 차트는 실제 운영 값이고, 회원 아이디 · 관심 단지 · API 키 ·
        내부 주소는 가려져 있습니다. 새로 고침은 관리자만 할 수 있어 잠시 전 값이 보일 수 있습니다.
      </span>
    </div>
  );
}

export default TourBanner;

const wrapStyle = (isPhone) => ({
  display: "flex",
  flexDirection: isPhone ? "column" : "row",
  alignItems: isPhone ? "flex-start" : "center",
  gap: isPhone ? "0.45rem" : "0.75rem",
  padding: isPhone ? "0.75rem 0.9rem" : "0.7rem 1rem",
  marginBottom: "1.1rem",
  borderRadius: "12px",
  background: colors.warnSoft,
  border: `1px solid ${colors.warnLine}`,
});

const pillStyle = {
  flexShrink: 0,
  padding: "0.16rem 0.55rem",
  borderRadius: "999px",
  background: "rgba(251, 191, 36, 0.22)",
  border: `1px solid ${colors.warnLine}`,
  color: colors.warn,
  fontSize: "0.74rem",
  fontWeight: 700,
};

const textStyle = {
  color: colors.textSoft,
  fontSize: "0.84rem",
  lineHeight: 1.6,
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
};
