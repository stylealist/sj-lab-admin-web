// 관리자 페이지 API 호출 (sj-lab-admin /admin/**).
// sj-lab-estate-web 의 src/api.js 와 같은 규칙(로컬 webpack 프록시, 운영 api.sj-lab.co.kr).

const PREFIX = "/admin";

export function getApiBaseUrl() {
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "";
  }
  return "https://api.sj-lab.co.kr";
}

function authHeaders() {
  const token = window.SjLabAuth ? window.SjLabAuth.getToken() : null;
  return token ? { Authorization: "Bearer " + token } : {};
}

function buildQuery(params) {
  const search = new URLSearchParams();
  Object.keys(params || {}).forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      search.append(key, String(value).trim());
    }
  });
  const query = search.toString();
  return query ? "?" + query : "";
}

async function get(path, params) {
  return request("GET", path, params);
}

async function request(method, path, params, body) {
  const headers = authHeaders();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(getApiBaseUrl() + PREFIX + path + buildQuery(params), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = null;
  }
  if (!response.ok) {
    const detail = data && data.detail;
    const message = (detail && detail.message) || (typeof detail === "string" ? detail : "") || "요청에 실패했습니다 (HTTP " + response.status + ")";
    const error = new Error(message);
    error.status = response.status;
    error.code = (detail && detail.code) || "";
    throw error;
  }
  return data;
}

export function fetchStatus() {
  return get("/status");
}

export function fetchMe() {
  return get("/me");
}

export function fetchOverview(refresh) {
  return get("/overview", refresh ? { refresh: "true" } : undefined);
}

export function fetchServices(refresh) {
  return get("/services", refresh ? { refresh: "true" } : undefined);
}

export function fetchMembers() {
  return get("/members");
}

export function fetchOpenApi(days) {
  return get("/openapi", days ? { days } : undefined);
}

export function fetchVisits(days) {
  return get("/visits", days ? { days } : undefined);
}

// DB 상태판(2026-12-23). refresh 는 관리자만 먹는다(둘러보기는 서버가 담아 둔 값).
/** 실거래 수집 달력(2026-12-23): 실거래 표 여덟 개의 거래 연월별 건수 · 빠진 달 · 적은 달 */
export function fetchEstateCalendar(refresh) {
  return get("/estate-calendar", refresh ? { refresh: "true" } : undefined);
}

/** 시설물 보수 처리 현황(2026-12-23): 보수 필요 시설물의 내업 상태 · 지역 · 월별 · 목록 */
export function fetchFacilityRepairs(refresh) {
  return get("/facility-repairs", refresh ? { refresh: "true" } : undefined);
}

/** 배포 · 가동(2026-12-23): 서비스마다 지금 떠 있는 판 · 가동 시간 · 재시작 · 마지막 종료 이유 · 메모리 */
export function fetchDeploys(refresh) {
  return get("/deploys", refresh ? { refresh: "true" } : undefined);
}

/** 운영 사이트 점검(2026-12-23): 다섯 정적 사이트의 첫 화면 · 스크립트 · 배포 시각 · 인증서 */
export function fetchSites(refresh) {
  return get("/sites", refresh ? { refresh: "true" } : undefined);
}

/** 외부 연동 상태(2026-12-23): TMAP · 카카오 · 공공데이터포털 · QFieldCloud 호출 결과와 오늘 쓴 양 */
export function fetchIntegrations(refresh) {
  return get("/integrations", refresh ? { refresh: "true" } : undefined);
}

export function fetchDb(refresh) {
  return get("/db", refresh ? { refresh: "true" } : undefined);
}

export function fetchBatches(refresh) {
  return get("/batches", refresh ? { refresh: "true" } : undefined);
}

export function fetchDataTables() {
  return get("/data/tables");
}

export function fetchDataRows(params) {
  return get("/data/rows", params);
}

// 공지(2026-12-22). 쓰기는 관리자만 — 둘러보기 계정은 서버가 403 으로 막는다.
export function fetchNotices() {
  return get("/notices");
}

export function createNotice(body) {
  return request("POST", "/notices", undefined, body);
}

export function updateNotice(noticeId, body) {
  return request("PUT", "/notices/" + encodeURIComponent(noticeId), undefined, body);
}

export function takeDownNotice(noticeId) {
  return request("DELETE", "/notices/" + encodeURIComponent(noticeId));
}

// OpenAPI 계정 정지 · 하루 한도(2026-12-22). daily_quota 가 null 이면 기본값으로 되돌린다.
export function updateOpenApiPolicy(body) {
  return request("PUT", "/openapi/policy", undefined, body);
}

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString("ko-KR");
}

export function formatCompactNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  if (n >= 100000000) return (n / 100000000).toFixed(1) + "억";
  if (n >= 10000) return (n / 10000).toFixed(1) + "만";
  return n.toLocaleString("ko-KR");
}
