import React, { useCallback, useEffect, useState } from "react";
import {
  fetchBatches,
  fetchMe,
  fetchMembers,
  fetchOpenApi,
  fetchOverview,
  fetchServices,
  fetchVisits,
} from "./api";
import Header from "./components/Header";
import AccessDenied from "./components/AccessDenied";
import TourBanner from "./components/TourBanner";
import OverviewPanel from "./components/OverviewPanel";
import ServicesPanel from "./components/ServicesPanel";
import MembersPanel from "./components/MembersPanel";
import OpenApiPanel from "./components/OpenApiPanel";
import BatchesPanel from "./components/BatchesPanel";
import VisitsPanel from "./components/VisitsPanel";
import AboutPage from "./components/AboutPage";
import ContactPage from "./components/ContactPage";
import { colors } from "./theme";
import useIsPhone from "./useIsPhone";

const PAGES = [
  { id: "overview", label: "종합", kind: "feature" },
  { id: "services", label: "서비스 상태", kind: "feature" },
  { id: "members", label: "회원 현황", kind: "feature" },
  { id: "openapi", label: "API 사용량", kind: "feature" },
  { id: "visits", label: "접속 현황", kind: "feature" },
  { id: "batches", label: "배치 상태", kind: "feature" },
  { id: "about", label: "소개", kind: "info" },
  { id: "contact", label: "저장소 · 문의", kind: "info" },
];

function resolveHubUrl() {
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "http://localhost:3000";
  }
  return "/";
}

function App() {
  const isPhone = useIsPhone();
  const hubUrl = resolveHubUrl();
  const storedUsername = window.SjLabAuth ? window.SjLabAuth.getUsername() : "";

  const [activePage, setActivePage] = useState("overview");

  // 권한 확인 상태: loading | granted | denied | error
  const [authState, setAuthState] = useState({
    phase: "loading",
    username: storedUsername || "",
    isAdmin: false,
    viewMode: "",
    message: "",
  });

  const [overview, setOverview] = useState({ data: null, loading: false, error: "" });
  const [services, setServices] = useState({ data: null, loading: false, error: "" });
  const [members, setMembers] = useState({ data: null, loading: false, error: "" });
  const [openApiDays, setOpenApiDays] = useState(14);
  const [openApi, setOpenApi] = useState({ data: null, loading: false, error: "" });
  const [batches, setBatches] = useState({ data: null, loading: false, error: "" });
  const [visitDays, setVisitDays] = useState(14);
  const [visits, setVisits] = useState({ data: null, loading: false, error: "" });

  const handleLogout = useCallback(() => {
    if (window.SjLabAuth) {
      window.SjLabAuth.logout();
    }
  }, []);

  const checkAccess = useCallback(async () => {
    setAuthState((prev) => ({ ...prev, phase: "loading", message: "" }));
    try {
      const me = await fetchMe();
      if (me && me.is_admin) {
        setAuthState({
          phase: "granted",
          username: me.username || storedUsername || "",
          isAdmin: true,
          viewMode: "admin",
          message: "",
        });
      } else if (me && me.view_mode === "tour") {
        // 관리자가 아니어도 로그인했으면 둘러볼 수 있다(포트폴리오). 서버가 개인정보를 가린 값을 준다.
        setAuthState({
          phase: "granted",
          username: me.username || storedUsername || "",
          isAdmin: false,
          viewMode: "tour",
          message: "",
        });
      } else {
        setAuthState({
          phase: "denied",
          username: (me && me.username) || storedUsername || "",
          isAdmin: false,
          message: "",
        });
      }
    } catch (err) {
      if (err && err.status === 401) {
        handleLogout();
        return;
      }
      if (err && err.status === 403) {
        setAuthState({
          phase: "denied",
          username: storedUsername || "",
          isAdmin: false,
          message: err.message || "",
        });
        return;
      }
      setAuthState({
        phase: "error",
        username: storedUsername || "",
        isAdmin: false,
        message: (err && err.message) || "관리자 서버에 연결하지 못했습니다.",
      });
    }
  }, [storedUsername, handleLogout]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  const loadOverview = useCallback(async (refresh) => {
    setOverview((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchOverview(refresh);
      setOverview({ data, loading: false, error: "" });
    } catch (err) {
      setOverview((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadServices = useCallback(async (refresh) => {
    setServices((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchServices(refresh);
      setServices({ data, loading: false, error: "" });
    } catch (err) {
      setServices((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadMembers = useCallback(async () => {
    setMembers((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchMembers();
      setMembers({ data, loading: false, error: "" });
    } catch (err) {
      setMembers((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadOpenApi = useCallback(async (days) => {
    setOpenApi((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchOpenApi(days);
      setOpenApi({ data, loading: false, error: "" });
    } catch (err) {
      setOpenApi((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadBatches = useCallback(async (refresh) => {
    setBatches((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchBatches(refresh);
      setBatches({ data, loading: false, error: "" });
    } catch (err) {
      setBatches((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadVisits = useCallback(async (days) => {
    setVisits((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchVisits(days);
      setVisits({ data, loading: false, error: "" });
    } catch (err) {
      setVisits((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  // 권한 확인 후 현재 활성 탭 데이터를 필요 시 불러온다.
  useEffect(() => {
    if (authState.phase !== "granted") return;
    if (activePage === "overview" && !overview.data && !overview.loading) {
      loadOverview(false);
    } else if (activePage === "services" && !services.data && !services.loading) {
      loadServices(false);
    } else if (activePage === "members" && !members.data && !members.loading) {
      loadMembers();
    } else if (activePage === "openapi" && !openApi.data && !openApi.loading) {
      loadOpenApi(openApiDays);
    } else if (activePage === "batches" && !batches.data && !batches.loading) {
      loadBatches(false);
    } else if (activePage === "visits" && !visits.data && !visits.loading) {
      loadVisits(visitDays);
    }
  }, [
    authState.phase,
    activePage,
    overview.data,
    overview.loading,
    services.data,
    services.loading,
    members.data,
    members.loading,
    openApi.data,
    openApi.loading,
    openApiDays,
    batches.data,
    batches.loading,
    visits.data,
    visits.loading,
    visitDays,
    loadVisits,
    loadOverview,
    loadServices,
    loadMembers,
    loadOpenApi,
    loadBatches,
  ]);

  const handleChangeOpenApiDays = (nextDays) => {
    setOpenApiDays(nextDays);
    loadOpenApi(nextDays);
  };

  const handleChangeVisitDays = (nextDays) => {
    setVisitDays(nextDays);
    loadVisits(nextDays);
  };

  const visiblePages =
    authState.phase === "granted"
      ? PAGES
      : PAGES.filter((p) => p.kind === "info");

  const isInfoPage = activePage === "about" || activePage === "contact";

  return (
    <div style={appStyle}>
      <Header
        pages={visiblePages}
        activePage={activePage}
        onSelectPage={setActivePage}
        username={authState.username}
        isAdmin={authState.isAdmin}
        isTour={authState.phase === "granted" && authState.viewMode === "tour"}
        onLogout={handleLogout}
        hubUrl={hubUrl}
      />

      <main style={mainStyle(isPhone)}>
        {isInfoPage ? (
          activePage === "about" ? <AboutPage /> : <ContactPage />
        ) : authState.phase === "loading" ? (
          <div style={loadingBoxStyle}>관리자 권한을 확인하는 중입니다...</div>
        ) : authState.phase === "denied" ? (
          <AccessDenied
            username={authState.username}
            errorMessage={authState.message}
            hubUrl={hubUrl}
            onLogout={handleLogout}
            onRetry={checkAccess}
          />
        ) : authState.phase === "error" ? (
          <div style={errorPanelStyle}>
            <div style={errorTitleStyle}>관리자 서버에 연결하지 못했습니다</div>
            <p style={errorDescStyle}>{authState.message}</p>
            <div style={errorActionsStyle}>
              <button type="button" style={retryBtnStyle} onClick={checkAccess}>
                다시 시도
              </button>
              <a href={hubUrl} style={hubBackLinkStyle}>
                허브로 돌아가기
              </a>
            </div>
          </div>
        ) : (
          <>
            {authState.viewMode === "tour" && <TourBanner />}
            {activePage === "overview" ? (
              <OverviewPanel
                data={overview.data}
                loading={overview.loading}
                error={overview.error}
                onRefresh={loadOverview}
                onNavigate={setActivePage}
              />
            ) : activePage === "services" ? (
              <ServicesPanel
                data={services.data}
                loading={services.loading}
                error={services.error}
                onRefresh={loadServices}
              />
            ) : activePage === "members" ? (
              <MembersPanel
                data={members.data}
                loading={members.loading}
                error={members.error}
                onRefresh={loadMembers}
              />
            ) : activePage === "openapi" ? (
              <OpenApiPanel
                data={openApi.data}
                days={openApiDays}
                onChangeDays={handleChangeOpenApiDays}
                loading={openApi.loading}
                error={openApi.error}
                onRefresh={() => loadOpenApi(openApiDays)}
              />
            ) : activePage === "visits" ? (
              <VisitsPanel
                data={visits.data}
                days={visitDays}
                onChangeDays={handleChangeVisitDays}
                loading={visits.loading}
                error={visits.error}
                onRefresh={() => loadVisits(visitDays)}
                isTour={authState.viewMode === "tour"}
              />
            ) : (
              <BatchesPanel
                data={batches.data}
                loading={batches.loading}
                error={batches.error}
                onRefresh={loadBatches}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;

const appStyle = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
};

const mainStyle = (isPhone) => ({
  width: "100%",
  maxWidth: "78rem",
  margin: "0 auto",
  padding: isPhone ? "1.4rem 0.85rem 3rem" : "1.8rem 2rem 3.5rem",
  boxSizing: "border-box",
  flex: 1,
});

const loadingBoxStyle = {
  maxWidth: "28rem",
  margin: "4rem auto",
  padding: "1.5rem",
  textAlign: "center",
  borderRadius: "14px",
  background: colors.surface,
  border: `1px solid ${colors.line}`,
  color: colors.textSoft,
  fontSize: "0.92rem",
};

const errorPanelStyle = {
  maxWidth: "34rem",
  margin: "3.5rem auto",
  padding: "1.75rem",
  borderRadius: "14px",
  background: colors.surface,
  border: `1px solid ${colors.dangerLine}`,
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
  textAlign: "center",
  alignItems: "center",
};

const errorTitleStyle = { fontSize: "1.1rem", fontWeight: 700, color: colors.danger };
const errorDescStyle = { fontSize: "0.88rem", color: colors.textSoft, lineHeight: 1.6 };
const errorActionsStyle = { display: "flex", gap: "0.6rem", flexWrap: "wrap", marginTop: "0.25rem" };

const retryBtnStyle = {
  padding: "0.45rem 0.95rem",
  borderRadius: "9px",
  border: `1px solid ${colors.brand}`,
  background: colors.brand,
  color: "#ffffff",
  fontSize: "0.84rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "inherit",
};

const hubBackLinkStyle = {
  padding: "0.45rem 0.95rem",
  borderRadius: "9px",
  border: `1px solid ${colors.line}`,
  background: colors.raised,
  color: colors.textSoft,
  fontSize: "0.84rem",
  textDecoration: "none",
};
