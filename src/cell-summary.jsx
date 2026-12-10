import { SourceCredit } from "./source-credit.jsx";
import { ComparisonName } from "./comparison-name.jsx";
import { spokenComparisonName } from "./comparison-name.js";
import { CellCoordinates } from "./cell-coordinates.jsx";
import { WorkspaceSkipLinks } from "./workspace-skip-links.jsx";
import { SearchButton } from "./site-information.jsx";
import { NavigationIcon, HelpIcon } from "./navigation-icons.jsx";
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { overlapClassText } from "./axis-status.js";
import { CellMeasures } from "./cell-measures.jsx";
import { LinkedCellMaps } from "./linked-cell-maps.jsx";
import { validateResults } from "./results.js";

function gridIdError(value) {
  if (!value.trim()) return "Enter a grid cell ID.";
  return /^[0-9a-f]{15}$/i.test(value.trim()) ? "" : "Use 15 hexadecimal characters (0–9, a–f) for the grid cell ID.";
}

export function cellSummaryHref(cellId, view) {
  const url = new URL(location.href);
  url.searchParams.set("cell", cellId);
  url.searchParams.set("views", view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-"));
  url.searchParams.set("explore", "1");
  return url.pathname + url.search;
}

export function CellSummary({ cellId, category, categories, onCategoryChange, views, pairs, details, onBack, onCellChange, onStartTour, onSearch, onOpenAbout, cameraMemory, locationMemory, practiceLookupId, readingMemory, tourActive = false }) {
  const [datasets, setDatasets] = useState(null);
  const readingRoot = useRef(null);
  const categoryId = useId();
  const gridId = useId();
  const errorSummary = useRef(null);
  const recordStatus = useRef(null);
  const retryButton = useRef(null);
  const retryFocusPending = useRef(false);
  const knownLocation = locationMemory;
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [cellQuery, setCellQuery] = useState(cellId);
  const [validationRequested, setValidationRequested] = useState(false);
  const queryError = validationRequested ? gridIdError(cellQuery) : "";
  useEffect(() => { if (practiceLookupId) setCellQuery(practiceLookupId); }, [practiceLookupId]);
  const valid = /^[0-9a-f]{15}$/i.test(cellId);
  const ready = views.every((view) => pairs.some((pair) => pair.label === view));
  const back = new URL(location.href);
  back.searchParams.delete("cell");
  useEffect(() => {
    document.title = `Cell ${cellId} — SOUND Plan`;
    setCellQuery(cellId);
    setValidationRequested(false);
  }, [cellId]);
  useEffect(() => { if (!tourActive) document.getElementById("cell-summary-title")?.focus(); }, [tourActive]);
  useEffect(() => {
    if (!valid || !ready) return;
    const controller = new AbortController();
    setLoading(true);
    setDatasets((current) => current?.length === views.length && current.every((entry, index) => entry.view === views[index]) ? current : null);
    Promise.all(views.map(async (view) => {
      const pair = pairs.find((pair) => pair.label === view);
      try {
        const filename = pair.file.split("/").pop().replace(/\.geojson$/, ".results.json");
        const response = await fetch(new URL(`./data/${filename}`, document.baseURI), { signal: controller.signal });
        if (!response.ok) throw new Error("Unavailable");
        const records = validateResults(await response.json(),pair.schema_version);
        return { view, records };
      } catch (error) {
        if (error.name === "AbortError") throw error;
        return { view, error: true };
      }
    })).then((next) => {
      retryFocusPending.current = retryButton.current === document.activeElement && !next.some((entry) => entry.error);
      setDatasets(next);
      setLoading(false);
    }).catch(() => {});
    return () => controller.abort();
  }, [views, pairs, valid, ready, retry]);
  useLayoutEffect(() => {
    if (loading || !retryFocusPending.current) return;
    retryFocusPending.current = false;
    if (document.hasFocus() && document.activeElement === document.body) recordStatus.current?.focus();
  }, [datasets, loading]);
  const results = useMemo(() => datasets?.length === views.length && datasets.every((entry, index) => entry.view === views[index]) ? datasets.map(({ view, records, error }) => ({ view, error, cell: records?.find((record) => record.h3_index === cellId.toLowerCase()) })) : null, [datasets, cellId, views]);
  useLayoutEffect(() => {
    if (!results) return;
    const root = readingRoot.current, store = readingMemory.current, key = `${category}:${cellId}`, saved = store.get(key);
    if (saved) { root.querySelectorAll("details").forEach((node, index) => { node.open = saved.open[index] || false; }); window.scrollTo(0, saved.scroll); }
    return () => store.set(key, { open: [...root.querySelectorAll("details")].map((node) => node.open), scroll: window.scrollY });
  }, [Boolean(results), category, cellId, readingMemory]);
  const locatedCell = results?.find((result) => result.cell)?.cell;
  useEffect(() => { if (locatedCell) knownLocation.current = locatedCell; }, [locatedCell]);
  const locationCell = locatedCell || (knownLocation.current?.h3_index === cellId.toLowerCase() ? knownLocation.current : null);
  const submitLookup = (event) => {
    event.preventDefault();
    const value = cellQuery.trim().toLowerCase();
    if (gridIdError(value)) {
      setValidationRequested(true);
      requestAnimationFrame(() => errorSummary.current?.focus());
      return;
    }
    setValidationRequested(false);
    setCellQuery(value);
    onCellChange(value);
  };
  return <main ref={readingRoot} id="main-content" className="cell-summary" tabIndex={-1}>
    <header className="cell-summary-header"><div className="summary-brand"><strong>SOUND Plan</strong><span>Cell comparison</span></div><div className="summary-header-actions"><SearchButton onClick={onSearch}/><button className="summary-guide-start" type="button" onClick={onStartTour}><HelpIcon/><span>Help</span></button><a data-guide-target="summary-return" className="summary-back" href={back.pathname + back.search} onClick={onBack}><NavigationIcon kind="map"/>Return to map</a></div></header>
    <div className="cell-summary-content">
    <div className="cell-summary-intro"><div><h1 data-guide-target="summary-title" id="cell-summary-title" tabIndex={-1}>Grid cell summary</h1>{results && <WorkspaceSkipLinks summary mapAvailable={Boolean(locationCell)}/>}{locationCell && <p className="summary-location">Approximate center: <CellCoordinates latitude={locationCell.latitude} longitude={locationCell.longitude}/></p>}</div></div>
    {queryError && <div ref={errorSummary} className="summary-validation" role="region" tabIndex={-1} aria-labelledby={`${gridId}-error-title`} aria-describedby={`${gridId}-error`}>
      <h2 id={`${gridId}-error-title`}>Check the grid cell ID</h2>
      <ul><li><a id={`${gridId}-error`} href={`#${gridId}`} onClick={(event) => { event.preventDefault(); document.getElementById(gridId)?.focus(); }}>{queryError}</a></li></ul>
    </div>}
    <div className="summary-context-controls"><div className="comparison-select summary-category-picker" data-guide-target="summary-category"><div className="picker-field category-field"><label htmlFor={categoryId}>Category</label><select id={categoryId} title={category} value={category} onChange={(event) => onCategoryChange(event.target.value)}><button type="button"><selectedcontent/></button>{categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></div></div>
    <form className="summary-cell-search" data-guide-target="summary-lookup" noValidate onSubmit={submitLookup}><label htmlFor={gridId}>Grid cell ID<input id={gridId} name="cell" readOnly={Boolean(practiceLookupId)} value={cellQuery} onChange={(event) => setCellQuery(event.target.value)} required pattern="[0-9a-fA-F]{15}" spellCheck={false} autoComplete="off" aria-invalid={queryError ? "true" : undefined} aria-describedby={`grid-id-help${queryError ? ` ${gridId}-error` : ""}`} title="15 hexadecimal characters from an H3 grid ID"/></label><button data-guide-target="summary-show-cell" type="submit">Show cell</button></form></div>
    <p id="grid-id-help" className="summary-input-help">Grid ID required: 15 characters using numbers 0–9 and letters a–f.</p>
    {!valid ? <p role="alert">Invalid grid ID. Use a grid ID link from the map or data table.</p> : !results ? <p ref={recordStatus} data-guide-target="summary-status" tabIndex={-1} className="summary-record-status" data-loading="true" role="status">Loading cell comparisons for {category}…</p> : <p ref={recordStatus} data-guide-target="summary-status" tabIndex={-1} className="summary-record-status" data-loading={loading} role="status" aria-atomic="true">{loading ? "Retrying cell comparisons. Available values remain below." : <>{results.filter((result) => result.cell).length} of {views.length} comparisons have a record for this cell.{results.some((result) => result.error) ? " Some comparisons could not be checked." : ""}</>}</p>}
    {valid && results?.some((result) => result.error) && <button ref={retryButton} type="button" aria-disabled={loading ? "true" : undefined} onClick={() => { if (loading) return; setLoading(true); setRetry((value) => value + 1); }}>Retry cell comparisons</button>}
    <p className="cell-summary-note">Each comparison uses its own units, dates and Low, Medium and High levels.</p>
    {valid && ready && locationCell && <LinkedCellMaps details={details} cameraMemory={cameraMemory} pairs={views.map((view) => pairs.find((pair) => pair.label === view))} cell={locationCell} cellId={cellId} results={results || views.map((view) => ({ view, loading: true }))} onSelect={onCellChange}/>}
    {valid && results && <>
      <div className="cell-summary-grid" id="summary-values">{results.map(({ view, cell, error }) => {
        const info = details[view];
        return <section className="cell-comparison" key={view} aria-label={spokenComparisonName(view)}>
          <div className="cell-comparison-heading"><h2><ComparisonName name={view}/></h2>
          {view === "Fishing x Nursery Areas" && <p className="cell-location">Mapped VMS activity, 2015–2019</p>}
          {view === "Vessel Count x Submerged Aquatic Vegetation" && <p className="cell-location">AIS vessel transits, 2025</p>}
          </div>
          {error ? <p role="alert">This comparison could not be loaded.</p> : !cell ? <p>No record is available for this cell in this comparison. This can reflect data coverage or omitted records.</p> : <>
            <CellMeasures cell={cell} info={info}/>
            <p><strong>Overlap class:</strong> {overlapClassText(cell, info)}</p>
          </>}
          {info && <p><button type="button" className="methods-context-link" onClick={(event) => onOpenAbout(view, event)}><NavigationIcon kind="sources"/><span>About this comparison</span><span className="sr-only">: <ComparisonName name={view}/></span></button></p>}
          {info && <details className="summary-sources" data-guide-target="summary-sources"><summary data-guide-target="summary-source-toggle">Sources and methods</summary><div className="summary-source-grid" data-guide-target="summary-source-content" tabIndex={-1}>{["pressure", "resource"].map((kind) => <div className="cell-source" key={kind} data-tone={kind}><h3>{info.source[kind].label}</h3><p>{info.source[kind].valueDescription || info.source[kind].description.replace(/↗/g, "").replace(/\s*·\s*$/, "").trim()}</p><div className="dataset-source-footer"><SourceCredit credit={info.source[kind].sourceCredit} note={info.source[kind].sourceCreditNote}/><div className="summary-source-links">{info.source[kind].links.map((link) => <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} for ${info.source[kind].label} (opens in a new tab)`}>{link.label}</a>)}</div></div></div>)}</div></details>}
        </section>;
      })}</div>
    </>}
    </div>
  </main>;
}
