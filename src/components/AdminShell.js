import React, { useEffect, useState } from "react";
import { colors } from "../theme";
import useIsPhone from "../useIsPhone";

/**
 * 관리자 화면 틀(2026-12-22 개편, 전에는 위쪽 메뉴 줄 Header.js).
 * 넓은 화면(1100px 이상)은 왼쪽 메뉴 + 위쪽 막대, 그보다 좁으면 위쪽 막대의 ☰ 로 메뉴 창을 연다.
 * 아이디 옆 "관리자 / 일반계정" 모양은 다섯 사이트가 같은 값이므로 바꾸지 말 것.
 *
 * <p>허브 · 소개 · 저장소 · 문의는 위쪽 막대 오른쪽에 둔다(같은 날 사용자 요청: "api, 시설물관리, 임장노트처럼").
 * 다른 세 사이트의 헤더와 같은 순서 · 같은 생김새다 — `허브 │ 소개 · 저장소 · 문의 │ 아이디 · 로그아웃`.
 * 폰(760px 미만)은 막대에 자리가 없어 ☰ 메뉴 창의 아래쪽에 둔다.
 *
 * <p>왼쪽 메뉴는 오른쪽 가장자리의 세로 탭(화살표)으로 접고 편다(같은 날 사용자 요청). 지도 · 임장 노트의 패널
 * 손잡이(24×48px)와 같은 모양이다. 접으면 메뉴가 통째로 빠지고 손잡이만 화면 왼쪽 끝에 남는다.
 */
const WIDE_QUERY = "(min-width: 1100px)";
const COLLAPSE_KEY = "sjAdminSidebarCollapsed";

const GROUPS = [
  { id: "monitor", label: "모니터링", pages: ["overview", "services", "sites", "db", "visits"] },
  { id: "data", label: "운영 데이터", pages: ["members", "openapi", "batches", "calendar", "facilities", "data"] },
  // 2026-12-22: 쓰기가 있는 화면은 따로 묶는다(공지 올리기 · 내리기).
  { id: "manage", label: "운영 작업", pages: ["notices"] },
];

function useWide() {
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(WIDE_QUERY).matches;
  const [wide, setWide] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia(WIDE_QUERY);
    const onChange = (event) => setWide(event.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    setWide(mq.matches);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return wide;
}

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch (e) {
    return false;
  }
}

function AdminShell({ pages, activePage, onSelectPage, username, isAdmin, isTour, onLogout, hubUrl, children }) {
  const wide = useWide();
  const isPhone = useIsPhone();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (wide) setDrawerOpen(false);
  }, [wide]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch (e) {
      /* 기억하지 못해도 이번 화면은 그대로 동작한다 */
    }
  };

  const pageById = {};
  (pages || []).forEach((page) => {
    pageById[page.id] = page;
  });
  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.pages.map((id) => pageById[id]).filter(Boolean),
  })).filter((group) => group.items.length > 0);
  const infoPages = (pages || []).filter((page) => page.kind === "info");

  const activeGroup = groups.find((group) => group.items.some((item) => item.id === activePage));
  const activeLabel = pageById[activePage] ? pageById[activePage].label : "";

  const selectPage = (id) => {
    onSelectPage(id);
    setDrawerOpen(false);
    window.scrollTo(0, 0);
  };

  // 권한 확인 전 · 권한 없음이면 기능 메뉴가 없다. 그때는 왼쪽 메뉴를 그리지 않는다.
  const hasSidebar = groups.length > 0;
  const showSidebar = wide && hasSidebar;
  const sidebarOpen = showSidebar && !collapsed;
  // 왼쪽 메뉴가 보이지 않으면 로고를 위쪽 막대에 둔다.
  const logoInTopbar = !sidebarOpen;

  const nav = () => (
    <nav style={navStyle} aria-label="관리 메뉴">
      {groups.map((group) => (
        <div key={group.id} style={navGroupStyle}>
          <div style={navGroupLabelStyle}>{group.label}</div>
          {group.items.map((item) => (
            <NavItem key={item.id} item={item} active={item.id === activePage} onClick={() => selectPage(item.id)} />
          ))}
        </div>
      ))}
    </nav>
  );

  const logo = (compact) => (
    <button
      type="button"
      style={logoButtonStyle(compact)}
      onClick={() => selectPage(hasSidebar ? "overview" : activePage)}
      title="종합 대시보드로 이동"
    >
      <span style={logoMarkStyle} aria-hidden="true">
        <ShieldIcon />
      </span>
      {!compact && (
        <span style={logoTextStyle}>
          <span style={logoTitleStyle}>SJ 관리자 페이지</span>
          <span style={logoSubStyle}>Operations Console</span>
        </span>
      )}
    </button>
  );

  const userPill = (
    <>
      {isAdmin && <span style={adminPillStyle}>관리자</span>}
      {isTour && <span style={tourPillStyle}>일반계정</span>}
    </>
  );

  return (
    <div style={rootStyle}>
      {showSidebar && (
        <aside style={sidebarStyle(sidebarOpen)}>
          <div style={sidebarClipStyle(sidebarOpen)} aria-hidden={!sidebarOpen}>
            <div style={sidebarInnerStyle}>
              <div style={sidebarTopStyle}>{logo(false)}</div>
              <div style={sidebarScrollStyle}>{nav()}</div>
            </div>
          </div>
          <SidebarHandle open={sidebarOpen} onToggle={toggleCollapsed} />
        </aside>
      )}

      <div style={bodyStyle}>
        <header style={topbarStyle(isPhone)}>
          <div style={topLeftStyle}>
            {!wide && (
              <button type="button" style={menuButtonStyle} onClick={() => setDrawerOpen(true)} aria-label="메뉴 열기" aria-expanded={drawerOpen}>
                <MenuIcon />
              </button>
            )}
            {/* 좁은 화면(1100px 미만)은 로고 글자를 빼고 표시만 둔다. 768px 에서 글자가 허브 링크에 겹쳤다. */}
            {logoInTopbar && logo(!wide)}
            {wide && hasSidebar && (
              <div style={crumbStyle}>
                <span style={crumbRootStyle}>관리자</span>
                {activeGroup && <span style={crumbSepStyle}>/</span>}
                {activeGroup && <span style={crumbRootStyle}>{activeGroup.label}</span>}
                <span style={crumbSepStyle}>/</span>
                <span style={crumbCurrentStyle}>{activeLabel}</span>
              </div>
            )}
          </div>

          <div style={topRightStyle(isPhone)}>
            {!isPhone && <HubLink hubUrl={hubUrl} />}
            {!isPhone && infoPages.length > 0 && (
              <div style={dividedGroupStyle}>
                <nav style={pillNavStyle} aria-label="사이트 소개">
                  {infoPages.map((page) => (
                    <PillTab key={page.id} page={page} active={page.id === activePage} onClick={() => selectPage(page.id)} />
                  ))}
                </nav>
              </div>
            )}
            <div style={isPhone ? userBoxPhoneStyle : userBoxStyle}>
              {username && (
                <span style={userStyle}>
                  <span style={avatarStyle} aria-hidden="true">
                    {String(username).slice(0, 1).toUpperCase()}
                  </span>
                  <strong style={userNameStyle(isPhone)}>{username}</strong>
                  {!isPhone && <span style={userSuffixStyle}>님</span>}
                  {userPill}
                </span>
              )}
              {!isPhone && (
                <button type="button" style={logoutButtonStyle} onClick={onLogout}>
                  로그아웃
                </button>
              )}
            </div>
          </div>
        </header>

        <main style={mainStyle(isPhone)}>{children}</main>
      </div>

      {!wide && drawerOpen && (
        <div style={overlayStyle} onClick={() => setDrawerOpen(false)} role="presentation">
          <aside
            style={drawerStyle}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="관리 메뉴"
          >
            <div style={drawerHeadStyle}>
              {logo(false)}
              <button type="button" style={closeButtonStyle} onClick={() => setDrawerOpen(false)} aria-label="메뉴 닫기">
                ✕
              </button>
            </div>
            <div style={sidebarScrollStyle}>{nav()}</div>
            <div style={drawerBottomStyle}>
              {isPhone &&
                infoPages.map((page) => (
                  <button key={page.id} type="button" style={drawerLinkStyle(page.id === activePage)} onClick={() => selectPage(page.id)}>
                    <PageIcon id={page.id} />
                    <span>{page.label}</span>
                  </button>
                ))}
              {isPhone && (
                <a href={hubUrl} style={drawerLinkStyle(false)}>
                  <GridIcon />
                  <span>허브로 가기</span>
                </a>
              )}
              <button type="button" style={drawerLinkStyle(false)} onClick={onLogout}>
                <LogoutIcon />
                <span>로그아웃</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function NavItem({ item, active, onClick }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      style={navItemStyle(active, hover)}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-current={active ? "page" : undefined}
    >
      <span style={navIconStyle(active)} aria-hidden="true">
        <PageIcon id={item.id} />
      </span>
      <span style={navLabelStyle}>{item.label}</span>
    </button>
  );
}

/** 위쪽 막대의 허브 링크 — 임장 노트 · API 센터 헤더의 둥근 "허브" 링크와 같은 모양이다. */
function HubLink({ hubUrl }) {
  const [hover, setHover] = useState(false);
  return (
    <a
      href={hubUrl}
      title="sj-lab 허브로 이동"
      style={hover ? { ...hubLinkStyle, ...hubLinkHoverStyle } : hubLinkStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 13h6v6H4zM14 13h6v6h-6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
      <span>허브</span>
    </a>
  );
}

/** 소개 · 저장소 · 문의 탭 — 다른 세 사이트 헤더의 알약 묶음 탭과 같은 값이다. */
function PillTab({ page, active, onClick }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      style={pillTabStyle(active, hover)}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-current={active ? "page" : undefined}
    >
      {page.label}
    </button>
  );
}

/**
 * 왼쪽 메뉴 오른쪽 바깥에 붙는 세로 탭 손잡이. 지도 서비스 `.panel-toggle` · 임장 노트 `MapSidePanel` 과
 * 같은 치수(24×48px)이고, 화살표는 접으면 180도 돌아간다. 메뉴와 함께 밀려 나가 접으면 화면 왼쪽 끝에 남는다.
 */
function SidebarHandle({ open, onToggle }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      style={hover ? { ...handleStyle, ...handleHoverStyle } : handleStyle}
      onClick={onToggle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={open ? "메뉴 접기" : "메뉴 펼치기"}
      aria-label={open ? "메뉴 접기" : "메뉴 펼치기"}
      aria-expanded={open}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ transform: open ? "none" : "rotate(180deg)", transition: "transform 0.25s ease" }}
      >
        <path d="M14 6l-6 6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export default AdminShell;

/* ---------- 아이콘 (선 굵기 1.8, 18px) ---------- */

function Svg({ children }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function PageIcon({ id }) {
  if (id === "overview")
    return (
      <Svg>
        <rect x="3.5" y="3.5" width="7" height="8" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
        <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
        <rect x="3.5" y="14.5" width="7" height="6" rx="1.5" />
      </Svg>
    );
  if (id === "services")
    return (
      <Svg>
        <rect x="3.5" y="4" width="17" height="6.5" rx="1.5" />
        <rect x="3.5" y="13.5" width="17" height="6.5" rx="1.5" />
        <path d="M7.5 7.25h.01M7.5 16.75h.01" />
      </Svg>
    );
  if (id === "sites")
    // 운영 사이트 점검(2026-12-23): 브라우저 창 + 확인 표시
    return (
      <Svg>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
        <path d="M3.5 8.5h17" />
        <path d="M9 14l2 2 4-4" />
      </Svg>
    );
  if (id === "db")
    // DB 상태(2026-12-23): 배치 상태가 원통 모양이라 계기판으로 가른다.
    return (
      <Svg>
        <path d="M4.2 17.5a8.5 8.5 0 1115.6 0" />
        <path d="M12 14l3.5-4.5" />
        <circle cx="12" cy="14.5" r="1.3" />
      </Svg>
    );
  if (id === "visits")
    return (
      <Svg>
        <path d="M3.5 19.5h17" />
        <path d="M5 15l4.5-4.5 3.5 3 6-6.5" />
        <path d="M15 7h4v4" />
      </Svg>
    );
  if (id === "members")
    return (
      <Svg>
        <circle cx="9" cy="8.5" r="3.5" />
        <path d="M3 19.5c.9-3.2 3.3-5 6-5s5.1 1.8 6 5" />
        <path d="M16 5.2a3.4 3.4 0 010 6.6M18.5 14.8c1.2.8 2 2.4 2.5 4.7" />
      </Svg>
    );
  if (id === "openapi")
    return (
      <Svg>
        <path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5" />
        <path d="M13.5 5l-3 14" />
      </Svg>
    );
  if (id === "calendar")
    // 수집 달력(2026-12-23): 달력
    return (
      <Svg>
        <rect x="4" y="5.5" width="16" height="14" rx="2" />
        <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
      </Svg>
    );
  if (id === "facilities")
    // 시설물 보수(2026-12-23): 렌치
    return (
      <Svg>
        <path d="M14.7 6.3a4 4 0 00-5.4 5.1L4.5 16.2a1.8 1.8 0 002.5 2.5l4.8-4.8a4 4 0 005.1-5.4l-2.4 2.4-2.2-.6-.6-2.2 2.4-2.4z" />
      </Svg>
    );
  if (id === "batches")
    return (
      <Svg>
        <ellipse cx="12" cy="6" rx="7.5" ry="2.5" />
        <path d="M4.5 6v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V6" />
        <path d="M4.5 12v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6" />
      </Svg>
    );
  if (id === "data")
    return (
      <Svg>
        <rect x="3.5" y="4" width="17" height="16" rx="2" />
        <path d="M3.5 9.5h17M9.5 9.5V20" />
      </Svg>
    );
  if (id === "about")
    return (
      <Svg>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5M12 8h.01" />
      </Svg>
    );
  return (
    <Svg>
      <path d="M4 6.5h16v11H4z" />
      <path d="M4.5 7l7.5 6 7.5-6" />
    </Svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.5-4.4-1.1-7.5-4.9-7.5-9.5V6L12 3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 12.2l2.1 2.1 4.2-4.4" stroke="#c7d2fe" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GridIcon() {
  return (
    <Svg>
      <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 13h6v6H4zM14 13h6v6h-6z" />
    </Svg>
  );
}

function MenuIcon() {
  return (
    <Svg>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

function LogoutIcon() {
  return (
    <Svg>
      <path d="M14 4.5h4.5v15H14" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </Svg>
  );
}

/* ---------- 스타일 ---------- */

const SIDEBAR_WIDTH = 232;
const HANDLE_WIDTH = 24;

const rootStyle = { display: "flex", minHeight: "100vh", alignItems: "stretch" };

// 바깥 칸은 폭만 맡는다(접으면 0). 손잡이가 바깥으로 삐져나와야 하므로 여기서는 자르지 않는다.
const sidebarStyle = (open) => ({
  position: "sticky",
  top: 0,
  height: "100vh",
  width: open ? SIDEBAR_WIDTH : 0,
  flexShrink: 0,
  transition: "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
  zIndex: 900,
});

// 자르는 칸 — 메뉴 내용은 늘 제 폭(232px)을 지키고 이 칸이 깎인다. 그래야 접히는 동안 글자가 줄바꿈되지 않는다.
const sidebarClipStyle = (open) => ({
  width: "100%",
  height: "100%",
  overflow: "hidden",
  background: colors.sidebar,
  borderRight: open ? `1px solid ${colors.line}` : "none",
  boxSizing: "border-box",
});

const sidebarInnerStyle = {
  width: SIDEBAR_WIDTH,
  height: "100%",
  display: "flex",
  flexDirection: "column",
};

const sidebarTopStyle = {
  height: "60px",
  display: "flex",
  alignItems: "center",
  padding: "0 0.9rem",
  borderBottom: `1px solid ${colors.line}`,
  flexShrink: 0,
};

const sidebarScrollStyle = { flex: 1, overflowY: "auto", padding: "0.75rem 0.6rem" };

const handleStyle = {
  position: "absolute",
  right: -HANDLE_WIDTH + "px",
  top: "50%",
  transform: "translateY(-50%)",
  width: HANDLE_WIDTH + "px",
  height: "48px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  background: colors.surfaceSolid,
  borderTop: `1px solid ${colors.line}`,
  borderRight: `1px solid ${colors.line}`,
  borderBottom: `1px solid ${colors.line}`,
  borderLeft: "none",
  borderRadius: "0 6px 6px 0",
  boxShadow: "2px 0 8px rgba(4, 9, 20, 0.4)",
  color: colors.textSoft,
  cursor: "pointer",
  transition: "background 0.2s ease, color 0.2s ease",
};

const handleHoverStyle = { background: colors.raisedHover, color: colors.text };

const navStyle = { display: "flex", flexDirection: "column", gap: "0.9rem" };

const navGroupStyle = { display: "flex", flexDirection: "column", gap: "0.12rem" };

const navGroupLabelStyle = {
  padding: "0 0.65rem 0.3rem",
  fontSize: "0.7rem",
  fontWeight: 700,
  letterSpacing: "0.06em",
  color: "rgba(226, 232, 240, 0.62)",
};

const navItemStyle = (active, hover) => ({
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "0.65rem",
  width: "100%",
  padding: "0.55rem 0.65rem",
  border: "none",
  borderRadius: "8px",
  background: active ? colors.brandSoft : hover ? colors.raisedHover : "transparent",
  boxShadow: active ? `inset 3px 0 0 ${colors.brandLight}` : "none",
  color: active ? "#ffffff" : hover ? "#ffffff" : colors.textSoft,
  fontFamily: "inherit",
  fontSize: "0.88rem",
  fontWeight: active ? 600 : 500,
  textAlign: "left",
  cursor: "pointer",
  transition: "background 0.15s ease, color 0.15s ease",
});

const navIconStyle = (active) => ({
  display: "inline-flex",
  flexShrink: 0,
  color: active ? colors.brandLight : "currentColor",
});

const navLabelStyle = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

const logoButtonStyle = (compact) => ({
  display: "flex",
  alignItems: "center",
  gap: "0.6rem",
  minWidth: 0,
  padding: 0,
  border: "none",
  background: "transparent",
  color: colors.text,
  font: "inherit",
  textAlign: "left",
  cursor: "pointer",
  flexShrink: compact ? 0 : 1,
});

const logoMarkStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "32px",
  height: "32px",
  borderRadius: "9px",
  color: "#ffffff",
  background: "linear-gradient(140deg, #4f46e5 0%, #312e81 100%)",
  flexShrink: 0,
};

const logoTextStyle = { display: "flex", flexDirection: "column", lineHeight: 1.2, minWidth: 0 };

const logoTitleStyle = { fontSize: "0.98rem", fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap" };

const logoSubStyle = {
  fontSize: "0.64rem",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "rgba(226, 232, 240, 0.62)",
  whiteSpace: "nowrap",
};

const bodyStyle = { flex: 1, minWidth: 0, display: "flex", flexDirection: "column" };

const topbarStyle = (isPhone) => ({
  position: "sticky",
  top: 0,
  zIndex: 800,
  height: isPhone ? "56px" : "60px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.75rem",
  padding: isPhone ? "0 0.75rem" : "0 1.5rem",
  background: colors.topbar,
  backdropFilter: "blur(8px)",
  borderBottom: `1px solid ${colors.line}`,
  boxSizing: "border-box",
});

const topLeftStyle = { display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 };

const topRightStyle = (isPhone) => ({
  display: "flex",
  alignItems: "center",
  gap: isPhone ? "0.5rem" : "1rem",
  flexShrink: 0,
  minWidth: 0,
});

const menuButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "36px",
  height: "36px",
  flexShrink: 0,
  border: `1px solid ${colors.line}`,
  borderRadius: "8px",
  background: colors.raised,
  color: colors.text,
  cursor: "pointer",
};

const crumbStyle = { display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.84rem", whiteSpace: "nowrap" };
const crumbRootStyle = { color: colors.textFaint };
const crumbSepStyle = { color: "rgba(226, 232, 240, 0.4)" };
const crumbCurrentStyle = { color: colors.text, fontWeight: 600 };

// 덩어리를 가르는 세로선 — 다른 세 사이트 헤더의 `기능 │ 설명 │ 계정` 선과 같은 값이다.
const groupDividerStyle = {
  paddingLeft: "1rem",
  borderLeft: "1px solid rgba(148, 178, 232, 0.2)",
};

const dividedGroupStyle = { display: "flex", alignItems: "center", ...groupDividerStyle };

const pillNavStyle = {
  flexShrink: 0,
  display: "flex",
  gap: "0.15rem",
  background: "rgba(148, 178, 232, 0.1)",
  padding: "0.22rem",
  borderRadius: "12px",
  border: "1px solid rgba(148, 178, 232, 0.16)",
};

const pillTabStyle = (active, hover) => ({
  border: "none",
  padding: "0.42rem 1.05rem",
  borderRadius: "9px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.85rem",
  fontWeight: active ? 600 : 500,
  whiteSpace: "nowrap",
  background: active ? "rgba(148, 178, 232, 0.22)" : hover ? "rgba(148, 178, 232, 0.14)" : "transparent",
  color: active || hover ? "#ffffff" : "rgba(226, 232, 240, 0.72)",
  transition: "background 0.18s ease, color 0.18s ease",
});

const hubLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  padding: "0.38rem 0.8rem",
  borderRadius: "999px",
  border: "1px solid rgba(148, 178, 232, 0.28)",
  color: "rgba(226, 232, 240, 0.82)",
  fontSize: "0.78rem",
  fontWeight: 500,
  letterSpacing: "0.02em",
  textDecoration: "none",
  whiteSpace: "nowrap",
  transition: "background 0.18s ease, color 0.18s ease, border-color 0.18s ease",
};

const hubLinkHoverStyle = {
  background: "rgba(255, 255, 255, 0.1)",
  border: "1px solid rgba(148, 178, 232, 0.5)",
  color: "#ffffff",
};

const userBoxStyle = { display: "flex", alignItems: "center", gap: "0.6rem", ...groupDividerStyle };

const userBoxPhoneStyle = { display: "flex", alignItems: "center", gap: "0.4rem", minWidth: 0 };

const userStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  minWidth: 0,
  fontSize: "0.84rem",
  color: colors.textSoft,
  whiteSpace: "nowrap",
};

const avatarStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "28px",
  height: "28px",
  borderRadius: "50%",
  background: colors.brandSoft,
  border: `1px solid ${colors.brandLine}`,
  color: colors.brandLight,
  fontSize: "0.78rem",
  fontWeight: 700,
  flexShrink: 0,
};

const userNameStyle = (isPhone) => ({
  fontWeight: 600,
  color: colors.text,
  maxWidth: isPhone ? "84px" : "140px",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const userSuffixStyle = { marginLeft: "-0.2rem" };

const adminPillStyle = {
  padding: "0.12rem 0.45rem",
  borderRadius: "999px",
  background: "rgba(99, 102, 241, 0.26)",
  border: "1px solid rgba(165, 180, 252, 0.4)",
  color: "#c7d2fe",
  fontSize: "0.68rem",
  fontWeight: 600,
  flexShrink: 0,
};

// 관리자가 아닌 로그인 계정 — 다섯 사이트 같은 "일반계정" 모양(2026-12-18).
const tourPillStyle = {
  ...adminPillStyle,
  background: "rgba(45, 212, 191, 0.24)",
  border: "1px solid rgba(94, 234, 212, 0.6)",
  color: "#ccfbf1",
};

const logoutButtonStyle = {
  padding: "0.4rem 0.95rem",
  borderRadius: "999px",
  border: "1px solid rgba(255, 255, 255, 0.2)",
  background: "rgba(255, 255, 255, 0.08)",
  color: "rgba(226, 232, 240, 0.85)",
  fontSize: "0.78rem",
  fontWeight: 500,
  fontFamily: "inherit",
  letterSpacing: "0.03em",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

// 본문 폭 상한(2026-12-22 사용자 지적: "너무 공간을 좁게 쓰는거같아"). 84rem(1344px) 이면 넓은 화면에서 양옆이 비었다.
const mainStyle = (isPhone) => ({
  width: "100%",
  maxWidth: "128rem",
  margin: "0 auto",
  padding: isPhone ? "1.1rem 0.85rem 3rem" : "1.6rem 2.25rem 3.5rem",
  boxSizing: "border-box",
  flex: 1,
});

const overlayStyle = {
  position: "fixed",
  inset: 0,
  zIndex: 1200,
  background: "rgba(4, 9, 20, 0.6)",
};

const drawerStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  bottom: 0,
  width: "min(280px, 86vw)",
  display: "flex",
  flexDirection: "column",
  background: colors.sidebar,
  borderRight: `1px solid ${colors.line}`,
  boxShadow: colors.shadow,
};

const drawerHeadStyle = {
  height: "56px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  padding: "0 0.75rem 0 0.9rem",
  borderBottom: `1px solid ${colors.line}`,
  flexShrink: 0,
};

const drawerBottomStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.15rem",
  padding: "0.6rem",
  borderTop: `1px solid ${colors.line}`,
  flexShrink: 0,
};

const drawerLinkStyle = (active) => ({
  display: "flex",
  alignItems: "center",
  gap: "0.65rem",
  width: "100%",
  padding: "0.5rem 0.65rem",
  border: "none",
  borderRadius: "8px",
  background: active ? colors.brandSoft : "transparent",
  color: active ? "#ffffff" : colors.textFaint,
  fontFamily: "inherit",
  fontSize: "0.84rem",
  textDecoration: "none",
  textAlign: "left",
  cursor: "pointer",
});

const closeButtonStyle = {
  width: "34px",
  height: "34px",
  flexShrink: 0,
  border: `1px solid ${colors.line}`,
  borderRadius: "8px",
  background: "transparent",
  color: colors.textSoft,
  fontSize: "0.9rem",
  cursor: "pointer",
};
