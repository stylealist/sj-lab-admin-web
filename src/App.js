import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchBatches,
  fetchDataRows,
  fetchDataTables,
  fetchDb,
  fetchSites,
  fetchDeploys,
  fetchFacilityRepairs,
  fetchIntegrations,
  fetchEstateCalendar,
  fetchMe,
  fetchMembers,
  fetchNotices,
  fetchOpenApi,
  fetchOverview,
  fetchServices,
  fetchVisits,
} from "./api";
import AdminShell from "./components/AdminShell";
import AccessDenied from "./components/AccessDenied";
import TourBanner from "./components/TourBanner";
import OverviewPanel from "./components/OverviewPanel";
import ServicesPanel from "./components/ServicesPanel";
import MembersPanel from "./components/MembersPanel";
import OpenApiPanel from "./components/OpenApiPanel";
import BatchesPanel from "./components/BatchesPanel";
import DataPanel from "./components/DataPanel";
import DbPanel from "./components/DbPanel";
import IntegrationsPanel from "./components/IntegrationsPanel";
import FacilityRepairPanel from "./components/FacilityRepairPanel";
import VisitsPanel from "./components/VisitsPanel";
import NoticesPanel from "./components/NoticesPanel";
import AboutPage from "./components/AboutPage";
import ContactPage from "./components/ContactPage";
import { colors } from "./theme";

const PAGES = [
  { id: "overview", label: "대시보드", kind: "feature" },
  { id: "services", label: "서비스 상태", kind: "feature" },
  { id: "integrations", label: "외부 연동", kind: "feature" },
  { id: "db", label: "DB 상태", kind: "feature" },
  { id: "members", label: "회원 현황", kind: "feature" },
  { id: "openapi", label: "API 관리", kind: "feature" },
  { id: "visits", label: "접속 현황", kind: "feature" },
  { id: "batches", label: "수집 현황", kind: "feature" },
  { id: "facilities", label: "시설물 보수", kind: "feature" },
  { id: "data", label: "데이터 관리", kind: "feature" },
  { id: "notices", label: "공지", kind: "feature" },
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
  const [db, setDb] = useState({ data: null, loading: false, error: "" });
  const [sites, setSites] = useState({ data: null, loading: false, error: "" });
  const [deploys, setDeploys] = useState({ data: null, loading: false, error: "" });
  const [integrations, setIntegrations] = useState({ data: null, loading: false, error: "" });
  const [facilities, setFacilities] = useState({ data: null, loading: false, error: "" });
  const [calendar, setCalendar] = useState({ data: null, loading: false, error: "" });
  const [visitDays, setVisitDays] = useState(14);
  const [visits, setVisits] = useState({ data: null, loading: false, error: "" });
  const [notices, setNotices] = useState({ data: null, loading: false, error: "" });
  const [dataTables, setDataTables] = useState({ data: null, loading: false, error: "" });
  const [dataRows, setDataRows] = useState({ data: null, loading: false, error: "" });
  // 수집 현황의 달력 칸에서 "이 달 줄 보기" 를 누르면 데이터 관리를 그 표 · 그 달로 연다(2026-12-23).
  const [dataPreset, setDataPreset] = useState(null);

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

  // 세는 중일 때 화면이 20초마다 조용히 다시 묻는다(silent: 조회 중 표시 없이).
  const loadCalendar = useCallback(async (refresh, silent) => {
    if (!silent) setCalendar((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchEstateCalendar(refresh);
      setCalendar({ data, loading: false, error: "" });
    } catch (err) {
      setCalendar((prev) => ({ ...prev, loading: false, error: silent ? prev.error : err.message || "수집 달력을 받지 못했습니다." }));
    }
  }, []);

  const loadFacilities = useCallback(async (refresh) => {
    setFacilities((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchFacilityRepairs(refresh);
      setFacilities({ data, loading: false, error: "" });
    } catch (err) {
      setFacilities((prev) => ({ ...prev, loading: false, error: err.message || "시설물 보수 현황을 받지 못했습니다." }));
    }
  }, []);

  const loadDeploys = useCallback(async (refresh) => {
    setDeploys((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchDeploys(refresh);
      setDeploys({ data, loading: false, error: "" });
    } catch (err) {
      setDeploys((prev) => ({ ...prev, loading: false, error: err.message || "배포 · 가동 현황을 받지 못했습니다." }));
    }
  }, []);

  const loadSites = useCallback(async (refresh) => {
    setSites((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchSites(refresh);
      setSites({ data, loading: false, error: "" });
    } catch (err) {
      setSites((prev) => ({ ...prev, loading: false, error: err.message || "점검 결과를 받지 못했습니다." }));
    }
  }, []);

  const loadIntegrations = useCallback(async (refresh) => {
    setIntegrations((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchIntegrations(refresh);
      setIntegrations({ data, loading: false, error: "" });
    } catch (err) {
      setIntegrations((prev) => ({ ...prev, loading: false, error: err.message || "외부 연동 상태를 받지 못했습니다." }));
    }
  }, []);

  const loadDb = useCallback(async (refresh) => {
    setDb((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchDb(refresh);
      setDb({ data, loading: false, error: "" });
    } catch (err) {
      setDb((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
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

  const loadNotices = useCallback(async () => {
    setNotices((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchNotices();
      setNotices({ data, loading: false, error: "" });
    } catch (err) {
      setNotices((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  const loadDataTables = useCallback(async () => {
    setDataTables((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchDataTables();
      setDataTables({ data, loading: false, error: "" });
    } catch (err) {
      setDataTables((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  // 표를 빠르게 바꿔 누르면 앞서 보낸 응답이 나중에 올 수 있다. 마지막 요청의 응답만 쓴다.
  const dataRowsSeq = useRef(0);
  const loadDataRows = useCallback(async (params) => {
    const seq = dataRowsSeq.current + 1;
    dataRowsSeq.current = seq;
    setDataRows((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await fetchDataRows(params);
      if (seq !== dataRowsSeq.current) return;
      setDataRows({ data, loading: false, error: "" });
    } catch (err) {
      if (seq !== dataRowsSeq.current) return;
      setDataRows((prev) => ({ ...prev, loading: false, error: err.message || "조회에 실패했습니다." }));
    }
  }, []);

  // 대시보드가 뜬 뒤 나머지 탭을 뒤에서 미리 받아 둔다(2026-12-22 사용자 지적: "데이터들이 너무 늦게 떠").
  // 전에는 탭을 처음 누를 때마다 그때 요청을 보내 매번 기다렸다. 한 번만 하고, 이미 받았거나 받는 중인 탭은 건너뛴다.
  const prefetched = useRef(false);
  useEffect(() => {
    if (authState.phase !== "granted" || prefetched.current) return;
    if (!overview.data && !overview.error) return;
    prefetched.current = true;
    if (!services.data && !services.loading) loadServices(false);
    if (!visits.data && !visits.loading) loadVisits(visitDays);
    if (!members.data && !members.loading) loadMembers();
    if (!openApi.data && !openApi.loading) loadOpenApi(openApiDays);
    if (!batches.data && !batches.loading) loadBatches(false);
    if (!db.data && !db.loading) loadDb(false);
    if (!sites.data && !sites.loading) loadSites(false);
    if (!deploys.data && !deploys.loading) loadDeploys(false);
    if (!integrations.data && !integrations.loading) loadIntegrations(false);
    if (!facilities.data && !facilities.loading) loadFacilities(false);
    if (!calendar.data && !calendar.loading) loadCalendar(false);
    if (!dataTables.data && !dataTables.loading) loadDataTables();
    // 대시보드 결과가 처음 생길 때 한 번만 본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authState.phase, overview.data, overview.error]);

  // 권한 확인 후 현재 활성 탭 데이터를 필요 시 불러온다.
  // 실패한 탭은 저절로 다시 부르지 않는다(2026-12-23) — error 조건이 없으면 실패 → loading false → 이 효과가 다시 돌아
  // 끝없이 다시 묻고 화면은 "읽는 중" 에 머문다(화면을 서버보다 먼저 배포했을 때 실제 발생). 다시 묻기는 각 탭의 버튼으로 한다.
  useEffect(() => {
    if (authState.phase !== "granted") return;
    if (activePage === "overview" && !overview.data && !overview.loading && !overview.error) {
      loadOverview(false);
    } else if (activePage === "services") {
      // 서비스 상태 탭은 응답 점검과 배포 · 가동 두 API 를 함께 쓴다(2026-12-23 두 탭을 합침).
      if (!services.data && !services.loading && !services.error) loadServices(false);
      if (!deploys.data && !deploys.loading && !deploys.error) loadDeploys(false);
      if (!sites.data && !sites.loading && !sites.error) loadSites(false);
    } else if (activePage === "integrations" && !integrations.data && !integrations.loading && !integrations.error) {
      loadIntegrations(false);
    } else if (activePage === "members" && !members.data && !members.loading && !members.error) {
      loadMembers();
    } else if (activePage === "openapi" && !openApi.data && !openApi.loading && !openApi.error) {
      loadOpenApi(openApiDays);
    } else if (activePage === "batches") {
      // 수집 현황 탭은 표별 적재와 실거래 수집 달력을 함께 쓴다(2026-12-23 두 탭을 합침).
      if (!batches.data && !batches.loading && !batches.error) loadBatches(false);
      if (!calendar.data && !calendar.loading && !calendar.error) loadCalendar(false);
    } else if (activePage === "db" && !db.data && !db.loading && !db.error) {
      loadDb(false);
    } else if (activePage === "facilities" && !facilities.data && !facilities.loading && !facilities.error) {
      loadFacilities(false);
    } else if (activePage === "visits" && !visits.data && !visits.loading && !visits.error) {
      loadVisits(visitDays);
    } else if (activePage === "data" && !dataTables.data && !dataTables.loading && !dataTables.error) {
      loadDataTables();
    } else if (activePage === "notices" && !notices.data && !notices.loading && !notices.error) {
      loadNotices();
    }
  }, [
    authState.phase,
    activePage,
    overview.data,
    overview.loading,
    services.data,
    services.loading,
    services.error,
    members.data,
    members.loading,
    openApi.data,
    openApi.loading,
    openApiDays,
    batches.data,
    batches.loading,
    batches.error,
    db.data,
    db.loading,
    sites.data,
    sites.loading,
    sites.error,
    deploys.data,
    deploys.loading,
    deploys.error,
    integrations.data,
    integrations.loading,
    integrations.error,
    facilities.data,
    facilities.loading,
    calendar.data,
    calendar.loading,
    calendar.error,
    visits.data,
    visits.loading,
    visitDays,
    dataTables.data,
    dataTables.loading,
    notices.data,
    notices.loading,
    loadNotices,
    loadDataTables,
    loadVisits,
    loadOverview,
    loadServices,
    loadMembers,
    loadOpenApi,
    loadBatches,
    loadDb,
    loadSites,
    loadDeploys,
    loadIntegrations,
    loadFacilities,
    loadCalendar,
  ]);

  const handleChangeOpenApiDays = (nextDays) => {
    setOpenApiDays(nextDays);
    loadOpenApi(nextDays);
  };

  const handleChangeVisitDays = (nextDays) => {
    setVisitDays(nextDays);
    loadVisits(nextDays);
  };

  const visiblePages = authState.phase === "granted" ? PAGES : PAGES.filter((p) => p.kind === "info");

  const isInfoPage = activePage === "about" || activePage === "contact";

  return (
    <AdminShell
      pages={visiblePages}
      activePage={activePage}
      onSelectPage={setActivePage}
      username={authState.username}
      isAdmin={authState.isAdmin}
      isTour={authState.phase === "granted" && authState.viewMode === "tour"}
      onLogout={handleLogout}
      hubUrl={hubUrl}
    >
      {isInfoPage ? (
        activePage === "about" ? (
          <AboutPage />
        ) : (
          <ContactPage />
        )
      ) : authState.phase === "loading" ? (
        <div style={loadingBoxStyle}>관리자 권한을 확인하는 중입니다...</div>
      ) : authState.phase === "denied" ? (
        <AccessDenied username={authState.username} errorMessage={authState.message} hubUrl={hubUrl} onLogout={handleLogout} onRetry={checkAccess} />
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
              services={services}
              deploys={deploys}
              sites={sites}
              onRefresh={(refresh) => {
                loadServices(refresh);
                loadDeploys(refresh);
                loadSites(refresh);
              }}
            />
          ) : activePage === "integrations" ? (
            <IntegrationsPanel data={integrations.data} loading={integrations.loading} error={integrations.error} onRefresh={loadIntegrations} />
          ) : activePage === "members" ? (
            <MembersPanel data={members.data} loading={members.loading} error={members.error} onRefresh={loadMembers} />
          ) : activePage === "openapi" ? (
            <OpenApiPanel
              data={openApi.data}
              days={openApiDays}
              onChangeDays={handleChangeOpenApiDays}
              loading={openApi.loading}
              error={openApi.error}
              onRefresh={() => loadOpenApi(openApiDays)}
              isTour={authState.viewMode === "tour"}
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
          ) : activePage === "notices" ? (
            <NoticesPanel
              data={notices.data}
              loading={notices.loading}
              error={notices.error}
              onRefresh={loadNotices}
              isTour={authState.viewMode === "tour"}
            />
          ) : activePage === "facilities" ? (
            <FacilityRepairPanel data={facilities.data} loading={facilities.loading} error={facilities.error} onRefresh={loadFacilities} />
          ) : activePage === "db" ? (
            <DbPanel data={db.data} loading={db.loading} error={db.error} onRefresh={loadDb} />
          ) : activePage === "data" ? (
            <DataPanel
              tables={dataTables.data}
              rows={dataRows.data}
              loading={dataTables.loading || dataRows.loading}
              error={dataTables.error || dataRows.error}
              onSelectTable={() => {}}
              onSearch={loadDataRows}
              preset={dataPreset}
            />
          ) : (
            <BatchesPanel
              data={batches.data}
              loading={batches.loading}
              error={batches.error}
              onRefresh={loadBatches}
              calendar={calendar}
              onRefreshCalendar={loadCalendar}
              canOpenRows={(key) => Boolean(dataTables.data && (dataTables.data.items || []).some((t) => t.table_name === `estate.${key}`))}
              onOpenRows={(key, ym) => {
                // ym = "2025-03" → 데이터 관리 탭을 그 표 · 그 달 · 전국으로 연다.
                const [year, month] = ym.split("-");
                setDataPreset({ table: `estate.${key}`, year: Number(year), month: Number(month), nonce: Date.now() });
                setActivePage("data");
              }}
            />
          )}
        </>
      )}
    </AdminShell>
  );
}

export default App;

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
