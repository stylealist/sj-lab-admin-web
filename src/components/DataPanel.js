import React, { useEffect, useMemo, useState } from "react";
import { formatNumber } from "../api";
import { card, chip, chipOn, colors, ghostButton, hint, label, sectionTitle } from "../theme";
import useIsPhone from "../useIsPhone";
import { PageHeader, Pager } from "./ui";

const DOMAIN_FILTERS = ["전체", "부동산", "지도 · 주변시설", "현장 시설물"];

/**
 * 데이터 관리 — 수집 표의 줄을 읽기만 한다.
 * 표를 고르면 조회를 누르지 않아도 첫 쪽이 뜬다. 실거래 표는 가장 최근 거래월의 전국 거래부터 보이고
 * 연도 · 월 · 시군구 코드로 좁힌다(2026-12-22). 아래 쪽 번호로 원하는 쪽에 바로 간다.
 * 이름 · 주소 가리기는 서버가 한다.
 */
function DataPanel({ tables, rows, loading, error, onSelectTable, onSearch, preset }) {
  const isPhone = useIsPhone();
  const [domain, setDomain] = useState("전체");
  const [tableName, setTableName] = useState("");
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [sggCd, setSggCd] = useState("");
  const [missingCoord, setMissingCoord] = useState(false);
  const [page, setPage] = useState(1);

  const items = (tables && tables.items) || [];
  const filtered = useMemo(() => {
    if (domain === "전체") return items;
    return items.filter((item) => item.domain === domain);
  }, [items, domain]);

  const selected = items.find((item) => item.table_name === tableName) || null;

  useEffect(() => {
    if (preset) return; // 달력에서 왔으면 첫 표를 고르지 않는다(아래 효과가 그 표를 연다).
    if (!tableName && filtered.length > 0) {
      const first = filtered.find((item) => item.accessible) || filtered[0];
      chooseTable(first);
    }
    // 첫 표를 한 번만 고른다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables]);

  // 수집 현황의 달력에서 "이 달 거래 보기" 를 누르고 왔다(2026-12-23). 그 표 · 그 달 · 전국으로 바로 연다.
  useEffect(() => {
    if (!preset || !items.length) return;
    const item = items.find((x) => x.table_name === preset.table);
    if (!item) return;
    setDomain("전체");
    chooseTable(item, { year: String(preset.year), month: String(preset.month) });
    // preset 이 바뀔 때(nonce)만 연다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset && preset.nonce, items.length]);

  function chooseTable(item, period) {
    if (!item) return;
    setTableName(item.table_name);
    setQuery("");
    setMissingCoord(false);
    setPage(1);
    const nextYear = period ? period.year : item.latest_year ? String(item.latest_year) : "";
    const nextMonth = period ? period.month : item.latest_month ? String(item.latest_month) : "";
    setYear(nextYear);
    setMonth(nextMonth);
    setSggCd("");
    onSelectTable(item.table_name);
    if (item.needs_period) {
      onSearch({
        table: item.table_name,
        page: 1,
        year: nextYear,
        month: nextMonth,
        sgg_cd: "",
      });
    } else {
      onSearch({ table: item.table_name, page: 1 });
    }
  }

  function runSearch(nextPage) {
    if (!selected) return;
    const pageNo = nextPage || 1;
    setPage(pageNo);
    onSearch({
      table: selected.table_name,
      page: pageNo,
      q: query,
      year,
      month,
      sgg_cd: sggCd,
      missing_coord: missingCoord ? "true" : "",
    });
  }

  // 쪽을 옮길 때는 마지막으로 받은 조건을 그대로 쓴다. 입력 칸을 고치다 만 채로 쪽 번호를 눌러도 섞이지 않게 한다.
  function goPage(nextPage) {
    if (!selected || !rows) return;
    setPage(nextPage);
    onSearch({
      table: selected.table_name,
      page: nextPage,
      q: rows.q || "",
      year: rows.year || "",
      month: rows.month || "",
      sgg_cd: rows.sgg_cd || "",
      missing_coord: rows.missing_coord ? "true" : "",
    });
  }

  // 다른 표의 응답이 늦게 도착해도 지금 고른 표의 것만 그린다.
  const rowsForSelected = Boolean(rows && selected && rows.table_name === selected.table_name);
  const columns = (rowsForSelected && rows.columns) || (selected && selected.columns) || [];
  const rowList = (rowsForSelected && rows.rows) || [];
  const needsPeriod = selected && selected.needs_period;
  const shownPage = (rowsForSelected && rows.page) || page;
  const lastPage = rowsForSelected ? rows.last_page || shownPage : 1;
  const totalCount = rowsForSelected ? rows.total_count : null;
  const scopeText = rowsForSelected ? describeScope(rows) : "";

  return (
    <div style={wrapStyle}>
      <PageHeader title="데이터 관리" description="배치가 쌓아 둔 표의 줄을 찾아봅니다. 고치거나 지우지는 않습니다. 실거래 표는 가장 최근 거래월의 전국 거래를 먼저 보여 줍니다. 연도, 월, 시군구 코드 5자리(강남구 11680)로 좁힐 수 있습니다." />

      {error && <div style={errorBoxStyle}>{error}</div>}

      {tables && !tables.ready && (
        <div style={warnBoxStyle}>{tables.message || "표 목록을 읽을 수 없습니다."}</div>
      )}

      <div style={filterRowStyle}>
        {DOMAIN_FILTERS.map((name) => (
          <button key={name} type="button" style={domain === name ? chipOn : chip} onClick={() => setDomain(name)}>
            {name}
          </button>
        ))}
      </div>

      <div style={layoutStyle(isPhone)}>
        <div style={listCardStyle}>
          <span style={sectionTitle}>표 ({formatNumber(filtered.length)}개)</span>
          <div style={tableListStyle}>
            {filtered.map((item) => (
              <button
                key={item.table_name}
                type="button"
                style={item.table_name === tableName ? tableBtnOnStyle : tableBtnStyle}
                onClick={() => chooseTable(item)}
              >
                <span style={tableLabelStyle}>{item.label}</span>
                <span style={tableCodeStyle}>{item.table_name}</span>
                {!item.accessible && <span style={tableNoteStyle}>권한 없음</span>}
              </button>
            ))}
          </div>
        </div>

        <div style={detailCardStyle}>
          <div style={panelHeadStyle}>
            <span style={sectionTitle}>{selected ? selected.label : "표를 고르세요"}</span>
            {selected && <code style={tableCodeStyle}>{selected.table_name}</code>}
          </div>

          {selected && (
            <form
              style={formStyle(isPhone)}
              onSubmit={(event) => {
                event.preventDefault();
                runSearch(1);
              }}
            >
              {needsPeriod && (
                <>
                  <label style={fieldStyle}>
                    <span style={label}>연도</span>
                    <input style={inputStyle} value={year} onChange={(e) => setYear(e.target.value)} inputMode="numeric" />
                  </label>
                  <label style={fieldStyle}>
                    <span style={label}>월</span>
                    <input style={inputStyle} value={month} onChange={(e) => setMonth(e.target.value)} inputMode="numeric" />
                  </label>
                  <label style={fieldStyle}>
                    <span style={label}>시군구 코드</span>
                    <input
                      style={inputStyle}
                      value={sggCd}
                      onChange={(e) => setSggCd(e.target.value)}
                      inputMode="numeric"
                      placeholder="비우면 전국"
                    />
                  </label>
                </>
              )}
              {selected.searchable && (
                <label style={fieldStyle}>
                  <span style={label}>이름 · 주소</span>
                  <input
                    style={inputStyle}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="찾을 말"
                  />
                </label>
              )}
              {selected.missing_coord && (
                <label style={checkStyle}>
                  <input
                    type="checkbox"
                    checked={missingCoord}
                    onChange={(e) => setMissingCoord(e.target.checked)}
                  />
                  좌표 없는 단지만
                </label>
              )}
              <button type="submit" style={ghostButton} disabled={loading}>
                {loading ? "조회 중..." : "조회"}
              </button>
            </form>
          )}

          {rowsForSelected && rows.ready === false && (
            <div style={warnBoxStyle}>{rows.message || "줄을 읽을 수 없습니다."}</div>
          )}
          {rowsForSelected && rows.ready && rows.message && <div style={warnBoxStyle}>{rows.message}</div>}

          {selected && !rowsForSelected && loading && <p style={hint}>줄을 불러오는 중입니다...</p>}

          {rowsForSelected && rows.ready && (
            <div style={summaryRowStyle}>
              <span style={summaryTextStyle}>
                {scopeText && <span>{scopeText}</span>}
                <span>
                  {rows.total_more
                    ? `${formatNumber(totalCount)}줄 넘음`
                    : `전체 ${formatNumber(totalCount)}줄`}
                </span>
                <span>
                  {formatNumber(shownPage)} / {formatNumber(lastPage)}쪽
                </span>
              </span>
              {loading && <span style={loadingTagStyle}>불러오는 중</span>}
            </div>
          )}

          {rowsForSelected && rows.ready && rowList.length === 0 && <p style={hint}>조건에 맞는 줄이 없습니다.</p>}

          {rowsForSelected && rows.ready && rowList.length > 0 && !isPhone && (
            <div style={{ ...tableWrapStyle, opacity: loading ? 0.55 : 1 }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column.name} style={thStyle}>
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowList.map((row, index) => (
                    <tr key={index} style={trStyle}>
                      {columns.map((column) => (
                        <td key={column.name} style={tdStyle}>
                          {showValue(row[column.name])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {rowsForSelected && rows.ready && rowList.length > 0 && isPhone && (
            <div style={{ ...phoneListStyle, opacity: loading ? 0.55 : 1 }}>
              {rowList.map((row, index) => (
                <div key={index} style={phoneCardStyle}>
                  {columns.map((column) => (
                    <div key={column.name} style={phoneRowStyle}>
                      <span style={label}>{column.label}</span>
                      <span style={phoneValueStyle}>{showValue(row[column.name])}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {rowsForSelected && rows.ready && (lastPage > 1 || rows.total_more) && (
            <div style={pagerRowStyle}>
              <Pager
                page={shownPage}
                lastPage={lastPage}
                moreAfter={Boolean(rows.total_more) && lastPage < 200}
                disabled={loading}
                onChange={goPage}
              />
              {rows.total_more && lastPage >= 200 && (
                <span style={hint}>앞 200쪽까지 볼 수 있습니다. 조건을 넣어 좁혀 주세요.</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 실거래 표는 어느 달 · 어느 지역을 보고 있는지 한 줄로 적는다. */
function describeScope(rows) {
  if (rows.kind !== "trade" || !rows.year || !rows.month) return "";
  return `${rows.year}년 ${rows.month}월 · ${rows.sgg_cd ? "시군구 " + rows.sgg_cd : "전국"} · 최근 거래부터`;
}

function showValue(value) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "number") return formatNumber(value);
  return String(value);
}

export default DataPanel;

const wrapStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const filterRowStyle = { display: "flex", flexWrap: "wrap", gap: "0.45rem" };

const layoutStyle = (isPhone) => ({
  display: "grid",
  gridTemplateColumns: isPhone ? "minmax(0, 1fr)" : "16.5rem minmax(0, 1fr)",
  gap: "0.85rem",
  alignItems: "start",
});

const listCardStyle = {
  ...card,
  padding: "0.9rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.65rem",
  minWidth: 0,
};

// 목록 · 표 높이는 화면 높이를 따라간다(2026-12-22 사용자 지적: "너무 공간을 좁게 쓰는거같아").
// 전에는 목록 32rem · 표 420px 로 묶여 큰 화면에서 50줄 중 11줄만 보이고 아래가 비었다.
// 표 아래 쪽 번호까지 한 화면에 들어오도록 위쪽 머리 · 조건 칸 높이(약 31rem)를 뺀다.
const tableListStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.35rem",
  maxHeight: "max(24rem, calc(100vh - 22.5rem))",
  overflowY: "auto",
};

const tableBtnStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.1rem",
  width: "100%",
  textAlign: "left",
  padding: "0.5rem 0.6rem",
  borderRadius: "9px",
  border: `1px solid ${colors.line}`,
  background: colors.raised,
  color: colors.textSoft,
  cursor: "pointer",
  fontFamily: "inherit",
};

const tableBtnOnStyle = {
  ...tableBtnStyle,
  border: `1px solid ${colors.brandLine}`,
  background: colors.brandSoft,
  color: colors.text,
};

const tableLabelStyle = { fontSize: "0.84rem", fontWeight: 600, color: colors.text };
const tableCodeStyle = { fontSize: "0.72rem", color: colors.accent, overflowWrap: "anywhere" };
const tableNoteStyle = { fontSize: "0.72rem", color: colors.warn };

const detailCardStyle = {
  ...card,
  padding: "1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
  minWidth: 0,
};

const panelHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.4rem",
};

const formStyle = (isPhone) => ({
  display: "flex",
  flexWrap: "wrap",
  gap: "0.55rem",
  alignItems: "flex-end",
  width: "100%",
});

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.25rem",
  minWidth: "7.5rem",
  flex: "1 1 7.5rem",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "0.45rem 0.55rem",
  borderRadius: "8px",
  border: `1px solid ${colors.line}`,
  background: colors.raisedSolid,
  color: colors.text,
  fontFamily: "inherit",
  fontSize: "0.84rem",
};

const checkStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
  color: colors.textSoft,
  fontSize: "0.82rem",
  paddingBottom: "0.35rem",
};

const tableWrapStyle = {
  width: "100%",
  maxHeight: "max(360px, calc(100vh - 31rem))",
  overflow: "auto",
};

const tableStyle = { width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" };

const thStyle = {
  textAlign: "left",
  padding: "0.55rem 0.55rem",
  borderBottom: `1px solid ${colors.lineStrong}`,
  color: colors.textFaint,
  fontSize: "0.74rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  position: "sticky",
  top: 0,
  background: colors.surfaceSolid,
};

const trStyle = { borderBottom: `1px solid ${colors.line}` };
const tdStyle = {
  padding: "0.5rem 0.55rem",
  color: colors.textSoft,
  whiteSpace: "nowrap",
  verticalAlign: "middle",
};

const phoneListStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "0.55rem",
  maxHeight: "420px",
  overflowY: "auto",
};

const phoneCardStyle = {
  padding: "0.7rem 0.75rem",
  borderRadius: "10px",
  border: `1px solid ${colors.line}`,
  background: colors.raised,
  display: "flex",
  flexDirection: "column",
  gap: "0.3rem",
};

const phoneRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "0.6rem",
  alignItems: "flex-start",
};

const phoneValueStyle = {
  color: colors.text,
  fontSize: "0.82rem",
  textAlign: "right",
  overflowWrap: "anywhere",
};

const summaryRowStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  flexWrap: "wrap",
};

const summaryTextStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.35rem 0.9rem",
  color: colors.textSoft,
  fontSize: "0.82rem",
  fontVariantNumeric: "tabular-nums",
};

const loadingTagStyle = {
  fontSize: "0.74rem",
  color: colors.accent,
};

// 쪽 번호는 가운데에 둔다(같은 날 사용자 요청). 안내 글은 그 아래 가운데에 붙는다.
const pagerRowStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.45rem",
  textAlign: "center",
};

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
