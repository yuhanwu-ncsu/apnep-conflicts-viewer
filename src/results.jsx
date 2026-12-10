import { ComparisonName } from "./comparison-name.jsx";
import { CellCoordinates } from "./cell-coordinates.jsx";
import { MissingSelectionNotice } from "./selection-notice.jsx";
import { NavigationIcon } from "./navigation-icons.jsx";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { distanceKm, filterResults, matchesFilter, validateResults, cellWithinMapArea } from "./results.js";
import { cellSummaryHref } from "./cell-summary.jsx";
import { axisStatusText, axisUnavailableLabel, axisClassText, overlapClassText } from "./axis-status.js";
import { isIntegrated, displayIncluded } from './integration-schema.js';

const pageSize = 20;
const number = (value, decimals = 2) => value == null ? "—" : Number(value).toLocaleString("en-US", { maximumFractionDigits: decimals });

export function ResultsPanel({ pair, info, filter, selectedCell, onSelect, onShowMap, onShowAll, onDeselect, places, active, targetCell, onTargetHandled, memory, practiceCellId, mapArea }) {
  const saved = memory.current.get(pair.label) || {};
  const browser = useRef(null);
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const retryButton = useRef(null);
  const retryFocusPending = useRef(false);
  const resultStatus = useRef(null);
  const [search, setSearch] = useState(saved.search || "");
  const [near, setNear] = useState(saved.near || "");
  const [selectedOnly, setSelectedOnly] = useState(saved.selectedOnly || false);
  const [mapAreaOnly, setMapAreaOnly] = useState(saved.mapAreaOnly || false);
  const [page, setPage] = useState(saved.page || 0);
  useEffect(() => { if (practiceCellId) { setSearch(practiceCellId); setNear(""); setSelectedOnly(false); setMapAreaOnly(false); setPage(0); } }, [practiceCellId]);
  const previousFilter = useRef(saved.filter ?? filter);
  const browsing = useRef(null);
  browsing.current = { search, near, selectedOnly, mapAreaOnly, page, filter };
  useLayoutEffect(() => {
    const body = browser.current, panel = body.closest(".table-panel"), store = memory.current;
    let top = saved.top || 0, left = saved.left || 0;
    const rememberScroll = () => { if (panel.getClientRects().length) top = panel.scrollTop; const table = body.querySelector(".result-table-scroll"); if (table?.getClientRects().length) left = table.scrollLeft; };
    panel.addEventListener("scroll", rememberScroll);
    body.addEventListener("scroll", rememberScroll, true);
    return () => {
      store.set(pair.label, { ...browsing.current, top, left });
      panel.removeEventListener("scroll", rememberScroll);
      body.removeEventListener("scroll", rememberScroll, true);
    };
  }, []);
  const restoredScroll = useRef(false);
  useLayoutEffect(() => {
    if (!active || !records || restoredScroll.current) return;
    browser.current.closest(".table-panel").scrollTop = saved.top || 0;
    const table = browser.current.querySelector(".result-table-scroll");
    if (table) table.scrollLeft = saved.left || 0;
    restoredScroll.current = true;
  }, [active, records]);
  const targetClearedSearch = useRef(false);
  const selectionScope = Boolean(selectedCell) && selectedOnly;
  const mapScope = Boolean(mapArea) && mapAreaOnly && !selectionScope;
  useEffect(() => { if (mapAreaOnly) setPage(0); }, [mapArea]);
  const targetClearedArea = useRef(false);
  useEffect(() => { if (!selectedCell) setSelectedOnly(false); }, [selectedCell]);
  useEffect(() => { if (previousFilter.current !== filter) setPage(0); previousFilter.current = filter; }, [filter]);
  useEffect(() => {
    if (!pair) return;
    const controller = new AbortController();
    setLoading(true);
    setRecords(null);
    const filename = pair.file.split("/").pop().replace(/\.geojson$/, ".results.json");
    fetch(new URL(`./data/${filename}`, document.baseURI), { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Unavailable"); return response.json(); })
      .then(rows=>validateResults(rows,pair.schema_version))
      .then((next) => {
        if (controller.signal.aborted) return;
        retryFocusPending.current = retryButton.current === document.activeElement;
        setRecords(next); setError(""); setLoading(false);
      })
      .catch(() => { if (!controller.signal.aborted) { setLoading(false); setError("Cell data could not be loaded. Check your connection and try again."); } });
    return () => controller.abort();
  }, [pair, retry]);
  useLayoutEffect(() => {
    if (loading || !retryFocusPending.current) return;
    retryFocusPending.current = false;
    if (document.hasFocus() && document.activeElement === document.body) resultStatus.current?.focus();
  }, [loading, records]);
  const matches = useMemo(() => {
    const filtered = filterResults(records || [], filter, selectionScope ? "" : search, selectionScope)
      .filter((row) => !selectionScope || row.h3_index === selectedCell.h3_index)
      .filter((row) => !mapScope || cellWithinMapArea(row, mapArea));
    return near ? filtered.sort((a, b) => distanceKm(a, places[near]) - distanceKm(b, places[near])) : filtered;
  }, [records, filter, search, selectionScope, selectedCell?.h3_index, near, places, mapScope, mapArea]);
  const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const rows = matches.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  useEffect(() => {
    if (!targetCell) { targetClearedSearch.current = false; targetClearedArea.current = false; return; }
    if (!active) return;
    if (!records) { document.getElementById("table-heading")?.focus(); return; }
    const index = matches.findIndex((row) => row.h3_index === targetCell.cellId);
    if (index < 0) {
      if (records.some(row => row.h3_index===targetCell.cellId && isIntegrated(row) && !displayIncluded(row) && matchesFilter(row,filter))) { setSearch(targetCell.cellId); setMapAreaOnly(false); return; }
      if (search && !selectionScope) { targetClearedSearch.current = true; setSearch(""); return; }
      if (mapScope && records.some(row => row.h3_index === targetCell.cellId && matchesFilter(row, filter))) { targetClearedArea.current = true; setMapAreaOnly(false); return; }
      document.getElementById("table-heading")?.focus();
      onTargetHandled("The selected cell is not available in the current comparison and filter.");
      return;
    }
    const targetPage = Math.floor(index / pageSize);
    if (targetPage !== currentPage) { setPage(targetPage); return; }
    const button = document.getElementById(`cell-details-${targetCell.cellId}`);
    if (button) {
      button.focus();
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
      onTargetHandled(`Selected cell located in the data table.${targetClearedSearch.current ? " Cell search cleared so the row is visible." : ""}${targetClearedArea.current ? " Current map area turned off so the row is visible." : ""}`);
      targetClearedSearch.current = false;
    }
  }, [active, targetCell, records, matches, currentPage, search, selectionScope, onTargetHandled, mapScope, filter]);
  return <section ref={browser} className="data-browser" data-guide-target="table" aria-labelledby="table-heading">
    {info?.dataNote && <p className="comparison-data-note">{info.dataNote}</p>}
    <h2 id="table-heading" className="sr-only" tabIndex={-1}>Comparison data</h2>
    <p id="table-scope">{selectionScope ? "Showing only your selected cell." : mapScope ? "Showing cell centers within the map frame when you opened this table. Return to Map to change the area." : "The map and table share class filters. Showing all matching cells; select Current map area to limit the table to the last map frame."} View details opens the side panel; Show on map locates the cell.</p>
    {selectedCell && (selectedCell.availability === "missing" ? <MissingSelectionNotice cell={selectedCell} comparison={pair.label} onDeselect={onDeselect}/> : selectedCell.availability === "ready" && !matchesFilter(selectedCell, filter) ? <div className="selection-notice selection-filter-notice"><div className="selection-notice-heading"><span aria-hidden="true">ⓘ</span><strong>Selected cell hidden by filter</strong></div><p>Your selection is outside the current filter. It remains selected.</p><button type="button" onClick={onShowAll}>Show all cells</button></div> : null)}
    <div className="table-controls" onChangeCapture={() => { if (targetCell) onTargetHandled("Selected-cell navigation stopped because table controls changed."); }}>
      <label>Order cells near<select value={near} onChange={(event) => { setNear(event.target.value); setPage(0); }}><option value="">Original cell order</option>{Object.keys(places).map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>Find cell ID<input type="search" value={search} disabled={selectionScope} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="All or part of an identifier"/></label>
      <label className="selection-scope"><input type="checkbox" checked={mapScope} aria-describedby={!mapArea ? "map-area-help" : undefined} disabled={!mapArea || selectionScope} onChange={event => { setMapAreaOnly(event.target.checked); setPage(0); }}/> Current map area</label>
      <label className="selection-scope"><input type="checkbox" checked={selectionScope} disabled={!selectedCell} onChange={(event) => { setSelectedOnly(event.target.checked); setPage(0); }}/> Selected cell only</label>
    </div>
    {!mapArea && <p id="map-area-help" className="table-note">Open Map, then return to Data table to use Current map area.</p>}
    {mapScope && selectedCell?.availability === "ready" && matchesFilter(selectedCell, filter) && !cellWithinMapArea(selectedCell, mapArea) && <div className="selection-notice"><strong>Selected cell outside table area</strong><p>Your cell remains selected. Only cells in the last map area are listed.</p><button type="button" onClick={() => { setMapAreaOnly(false); setPage(0); }}>Use full comparison</button></div>}
    {near && <p className="table-note">Ordered by approximate straight-line distance to {near}; these are not administrative boundaries or travel distances.</p>}
    {error ? <div><p role="alert">{error}</p><p role="status">{loading ? "Retrying comparison data…" : retry > 0 ? "Comparison data is still unavailable. Check your connection before trying again." : ""}</p><button ref={retryButton} type="button" aria-disabled={loading ? "true" : undefined} onClick={() => { if (loading) return; setLoading(true); setRetry((value) => value + 1); }}>Try loading data again</button></div> : records === null ? <p role="status">Loading comparison data…</p> : <>
      <p ref={resultStatus} tabIndex={-1} className="table-status" role="status">{matches.length.toLocaleString("en-US")} matching {matches.length === 1 ? "cell" : "cells"}{matches.length ? ` · Page ${currentPage + 1} of ${lastPage + 1}` : ""}{matches.some(row=>isIntegrated(row)&&!displayIncluded(row))&&' Canonical lookup includes a cell outside the provisional map display scope.'}</p>
      {matches.length === 0 ? <p>No cells match. Clear the cell search, choose All cells, or turn off Current map area to broaden the results.</p> : <div className="result-table-scroll" role="region" aria-label="Cell data table" tabIndex={0}><table aria-describedby="table-scope">
        <caption><ComparisonName name={pair?.label}/> — values and overlap classes</caption>
        <thead><tr><th scope="col">Cell location</th><th scope="col">{info?.pressureColumnLabel || <>Pressure {info?.pressureUnit && `(${info.pressureUnit})`}</>}</th><th scope="col">{info?.resourceColumnLabel || <>Resources {info?.resourceUnit && `(${info.resourceUnit})`}</>}</th><th scope="col">Overlap class</th><th scope="col">Cell actions</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.h3_index} className={selectedCell?.h3_index === row.h3_index ? "selected-result" : ""}><th scope="row"><span><CellCoordinates latitude={row.latitude} longitude={row.longitude}/></span>{near && <span className="cell-location">{distanceKm(row, places[near]).toFixed(1)} km from {near}</span>}{selectedCell?.h3_index === row.h3_index && <span className="selected-label">Selected cell</span>}</th><td>{axisUnavailableLabel(row, info, "pressure") || number(row.pressure, info?.pressureDecimals ?? 2)}<span className="cell-location">{axisClassText(row, info, "pressure") && <><span className="sr-only">. Level: </span>{axisClassText(row, info, "pressure")}</>}</span>{axisStatusText(row, info, 'pressure') && <span className="cell-location">{". "}{axisStatusText(row, info, 'pressure')}</span>}</td><td>{axisUnavailableLabel(row, info, "resource") || number(row.resource, info?.resourceDecimals ?? 2)}<span className="cell-location">{axisClassText(row, info, "resource") && <><span className="sr-only">. Level: </span>{axisClassText(row, info, "resource")}</>}</span>{axisStatusText(row, info, 'resource') && <span className="cell-location">{". "}{axisStatusText(row, info, 'resource')}</span>}</td><td>{overlapClassText(row, info)}</td><td><div className="cell-actions"><button data-guide-target="inspect-cell" id={`cell-details-${row.h3_index}`} type="button" aria-label={`View details for cell ${row.h3_index}`} onClick={() => onSelect(row)}>View details</button><button type="button" className="map-row-action" aria-label={`Show on map: cell ${row.h3_index}`} onClick={(event) => onShowMap(row, event)}><NavigationIcon kind="locate"/><span>Show on map</span></button></div><a data-guide-target="summary-link" className="cell-location" href={cellSummaryHref(row.h3_index, pair.label)} aria-label={`Grid cell summary for ${row.h3_index}`}><code>{row.h3_index}</code></a></td></tr>)}</tbody>
      </table></div>}
      <div className="pagination" role="group" aria-label="Table pages"><button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous page</button><span>Page {currentPage + 1} of {lastPage + 1}</span><button type="button" disabled={currentPage >= lastPage} onClick={() => setPage(currentPage + 1)}>Next page</button></div>
    </>}
    <p className="table-note">Locations are approximate cell centers in decimal degrees, not addresses. H3 is the grid cell identifier.</p>
  </section>;
}
