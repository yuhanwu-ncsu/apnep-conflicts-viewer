import { SourceCredit } from "./source-credit.jsx";
import { summaryMetric } from "./comparison-summary.js";
import { ComparisonName } from "./comparison-name.jsx";
import { comparisonName, spokenComparisonName } from "./comparison-name.js";
import { CellCoordinates } from "./cell-coordinates.jsx";
import { WorkspaceSkipLinks } from "./workspace-skip-links.jsx";
import React, { useCallback, useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { setWorkerUrl } from "maplibre-gl";
import mapWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { initialState, reduceViewerState } from "./state.js";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import "./preview.css";
import "./swiss-ui.css";
import "./spec-ui.css";
import { TourGuide, guideChapters, practice } from "./guided-tour.jsx";
import { PairOptionPreview } from "./pair-option-preview.jsx";
import { NavigationIcon, ResetViewIcon, HelpIcon, LegendIcon } from "./navigation-icons.jsx";
import { HelpPanel, MethodsIcon } from "./help-panel.jsx";
import { SearchButton, SiteInformation, SiteLinks } from "./site-information.jsx";
import { MissingSelectionNotice } from "./selection-notice.jsx";
import { ReadingPanel } from "./reading-panel.jsx";
import { ResultsPanel } from "./results.jsx";
import { ComparisonInformation } from "./comparison-information.jsx";
import { CellSummary, cellSummaryHref } from "./cell-summary.jsx";
import { CellMeasures, formatValue, levelNames } from "./cell-measures.jsx";
import { sourceOverviewText } from "./source-overview.js";
import { MapView, colors, homeView } from "./map-view.jsx";
import { matchesFilter, validateResults } from "./results.js";
import { integrationSchema } from './integration-schema.js';
import { axisLevelText, axisUnavailableLabel, displayBivariateClass } from "./axis-status.js";
import { marshPair } from "./marsh-status.js";
import { projectContact } from "./project-contact.js";
import { CategoryOverview, CategoryOverviewCard, overviewCategories } from "./category-overview.jsx";
import { overviewComparisonCell, overviewComparisonView, overviewTitle } from "./category-overview-data.js";

document.documentElement.dataset.ui = new URLSearchParams(location.search).get("ui") === "spec" ? "spec" : "swiss";
document.documentElement.dataset.cardMarkers = new URLSearchParams(location.search).get("markers") === "inner" ? "inner" : "both";

const groups = [
  { name: "Fisheries & Vessels", views: ["Fishing x Nursery Areas", "Vessel Count x Submerged Aquatic Vegetation"] },
  { name: "Communities & Ecosystems", views: ["Community Vulnerability x Conservation", "Community Vulnerability x Tourism", "Marsh Openness x Biomass Carbon"] },
  { name: "Coast & Climate", views: ["Shoreline Erosion x Wetland Potential", "Salinity x Agriculture", "Sea Level Rise x Ferry Route"] },
];

const places = { "Pamlico Sound": [-76.55, 35.31], "Albemarle Sound": [-76.27, 36.02], "New Bern": [-77.04, 35.11], Washington: [-77.05, 35.55], Manteo: [-75.67, 35.91], Raleigh: [-78.64, 35.78] };
const profileMetrics = [
  { label: "Data coverage", color: "#64748b" },
  { label: "High pressure", color: "#c57ade" },
  { label: "High resources", color: "#a8be38" },
  { label: "Conflict", color: "#4e649e" },
];
const legendClasses = [["HH", 9], ["MH", 6], ["LH", 3], ["HM", 8], ["MM", 5], ["LM", 2], ["HL", 7], ["ML", 4], ["LL", 1]];
const legendLabels = { HH: "High pressure · High resources", MH: "Medium pressure · High resources", LH: "Low pressure · High resources", HM: "High pressure · Medium resources", MM: "Medium pressure · Medium resources", LM: "Low pressure · Medium resources", HL: "High pressure · Low resources", ML: "Medium pressure · Low resources", LL: "Low pressure · Low resources" };
const logoUrl = "https://www.fws.gov/sites/default/files/styles/large/public/2020-09/APNEPLogo_Partnership.png?itok=aPSm3qG8";
setWorkerUrl(mapWorkerUrl);

function tabKeys(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
  const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
  const index = tabs.indexOf(event.target);
  if (index < 0) return;
  let next;
  if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
  else if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = tabs.length - 1;
  else return;
  event.preventDefault();
  tabs[next].focus({ preventScroll: true });
  tabs[next].click();
}

function ComparisonSelect({ value, onChange, details, categoryHint = false }) {
  const select = useRef(null), categorySelect = useRef(null), closeTimer = useRef(null);
  const comparisonRuler = useRef(null), compactMode = useRef(false), restoreComparisonFocus = useRef(false);
  const [comparisonOverflow, setComparisonOverflow] = useState(false);
  const previousValue = useRef(value);
  const [preview, setPreview] = useState(null);
  const reveal = (option) => {
    clearTimeout(closeTimer.current);
    if (!select.current?.matches(":open") || getComputedStyle(select.current).appearance !== "base-select" || document.querySelector(".live-guide") || !details?.[option.value]) return;
    setPreview({ view: option.value, option });
  };
  const leave = () => { clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => { if (!document.querySelector(".pair-option-preview:hover")) setPreview(null); }, 200); };
  useEffect(() => {
    if (previousValue.current) setPreview(null);
    previousValue.current = value;
  }, [value]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const id = useId();
  const category = groups.find((group) => group.views.includes(value)) || groups[0];
  useLayoutEffect(() => {
    const field = select.current.closest(".comparison-field"), ruler = comparisonRuler.current;
    const measure = () => {
      const available = parseFloat(getComputedStyle(field).gridTemplateColumns.split(" ").at(-1)) || field.clientWidth;
      const compact = getComputedStyle(ruler).display !== "none" && ruler.scrollWidth > available + 1;
      if (compact !== compactMode.current && field.contains(document.activeElement)) restoreComparisonFocus.current = true;
      compactMode.current = compact;
      setComparisonOverflow(compact);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(field); observer.observe(ruler); measure();
    return () => observer.disconnect();
  }, [category.name]);
  useLayoutEffect(() => {
    if (!restoreComparisonFocus.current) return;
    restoreComparisonFocus.current = false;
    const field = select.current.closest(".comparison-field");
    (comparisonOverflow ? select.current : field.querySelector("input:checked"))?.focus();
  }, [comparisonOverflow]);
  const previewChoice = (event, view) => { if (!document.querySelector(".live-guide") && details?.[view]) { clearTimeout(closeTimer.current); setPreview({ view, option: event.currentTarget, choice: true }); } };
  const previewCategory = (event, name, overviewEntry = false) => { if (categoryHint && !document.querySelector(".live-guide")) { clearTimeout(closeTimer.current); setPreview({ category: overviewCategories.find(item => item.name === name), overviewEntry, option: event.currentTarget, choice: true }); } };
  const revealCategory = (option) => {
    if (!categorySelect.current?.matches(":open") || getComputedStyle(categorySelect.current).appearance !== "base-select" || !categoryHint || document.querySelector(".live-guide")) return;
    clearTimeout(closeTimer.current);
    setPreview({ category: overviewCategories.find(item => item.name === option.value), option, select: categorySelect.current });
  };
  useEffect(() => {
    if (!categoryHint) return;
    const button = document.getElementById("comparison-category-return");
    if (!button) return;
    const show = event => previewCategory(event, category.name, true);
    button.addEventListener("pointerenter", show); button.addEventListener("focus", show);
    button.addEventListener("pointerleave", leave); button.addEventListener("blur", leave);
    return () => { button.removeEventListener("pointerenter", show); button.removeEventListener("focus", show); button.removeEventListener("pointerleave", leave); button.removeEventListener("blur", leave); };
  }, [categoryHint, category.name]);
  const choices = (kind, items, selected, choose) => <div className="picker-choices" role="radiogroup" aria-label={`${kind === "category" ? "Category" : "Comparison"} choices`} aria-describedby={`${id}-hint`}>{items.map((item) => <label key={item} className="picker-choice" onPointerEnter={(event) => { if (kind === "comparison") previewChoice(event, item); else previewCategory(event, item); }} onFocus={(event) => { if (kind === "comparison") previewChoice(event, item); else previewCategory(event, item); }} onPointerLeave={leave} onBlur={leave}><input type="radio" name={`${id}-${kind}-choices`} value={item} checked={selected === item} aria-describedby={preview?.view === item ? `${id}-preview-summary` : preview?.category?.name === item ? `${id}-preview` : undefined} onChange={() => { setPreview(null); choose(item); }}/><span>{kind === "comparison" ? <ComparisonName name={item}/> : item}</span></label>)}</div>;
  return <div className="comparison-select hybrid-picker" data-guide-target="comparison" data-category={category.name}>
    <div className="picker-field category-field" data-guide-target="category"><label htmlFor={`${id}-category`}>Category</label><select ref={categorySelect} id={`${id}-category`} value={category.name} title={category.name} onPointerLeave={leave} onBlur={leave} onPointerDown={()=>setPreview(null)} onKeyDown={event=>{if(event.key === "Escape")event.stopPropagation();}} aria-describedby={`${id}-hint`} onChange={(event) => onChange(groups.find((group) => group.name === event.target.value).views[0])}><button type="button"><selectedcontent/></button>{groups.map((group) => <option key={group.name} aria-describedby={preview?.category?.name === group.name ? `${id}-preview` : undefined} onPointerEnter={event=>revealCategory(event.currentTarget)} onFocus={event=>revealCategory(event.currentTarget)} onPointerLeave={leave}>{group.name}</option>)}</select>{choices("category", groups.map((group) => group.name), category.name, (name) => onChange(groups.find((group) => group.name === name).views[0]))}</div>
    <div className="picker-field comparison-field" data-guide-target="comparison-view" data-overflow={comparisonOverflow}><label htmlFor={id}>Comparison</label><select ref={select} id={id} title={comparisonName(value || category.views[0])} value={value || category.views[0]} aria-describedby={`${id}-hint`} onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }} onChange={(event) => { setPreview(null); onChange(event.target.value); }}><button type="button"><selectedcontent/></button>{category.views.map((view) => <option key={view} value={view} aria-label={spokenComparisonName(view)} aria-describedby={preview?.view === view ? `${id}-preview-summary` : undefined} onPointerEnter={(event) => reveal(event.currentTarget)} onPointerLeave={leave} onFocus={(event) => reveal(event.currentTarget)}>{comparisonName(view)}</option>)}</select>{choices("comparison", category.views, value || category.views[0], onChange)}<div ref={comparisonRuler} className="picker-choices comparison-ruler" aria-hidden="true">{category.views.map(view => <span className="picker-choice" key={view}><ComparisonName name={view}/></span>)}</div></div>
    {preview && <PairOptionPreview id={`${id}-preview`} view={preview.view} category={preview.category} overviewEntry={preview.overviewEntry} info={details[preview.view]} option={preview.option} select={preview.choice ? null : preview.select || select.current} onClose={() => setPreview(null)} onEnter={() => clearTimeout(closeTimer.current)} onLeave={leave}/>}
    <span className="sr-only" id={`${id}-hint`}>Changing category opens its first comparison. Both controls update the map and table and keep the selected grid cell with fresh comparison values; the active cell filter and map location are kept.</span>
  </div>;
}

function PairProfile({ info, regionPath, metricIndex: controlledMetric, onMetricChange }) {
  const [localMetric, setLocalMetric] = useState(0);
  const metricIndex = controlledMetric ?? localMetric;
  const setMetricIndex = onMetricChange || setLocalMetric;
  const clipId = useId();
  const metrics = profileMetrics.map((item, index) => index === 0 && info.coverageLabel ? { ...item, label: info.coverageLabel } : item);
  const metric = metrics[metricIndex];
  const { value, regionShare } = summaryMetric(info.summary, metricIndex);
  const height = Math.max(0, Math.min(100, regionShare)) * 1.18;
  const percent = (number) => Number(number) > 0 && Number(number) < 0.1 ? "<0.1" : Number(number || 0).toFixed(1).replace(/\.0$/, "");

  return <div className="profile-section"><div className="profile-layout">
    <div className="profile-map" data-guide-target="profile-result" tabIndex={-1}><svg viewBox="0 0 204 118" aria-hidden="true" focusable="false">
      <defs><clipPath id={clipId}><path d={regionPath}/></clipPath></defs>
      <path d={regionPath} className="profile-svg-track"/>
      <rect x="33.5" y={118 - height} width="137" height={height} fill={metric.color} clipPath={`url(#${clipId})`} className="profile-svg-fill"/>
      <path d={regionPath} className="profile-svg-outline"/>
    </svg><div className="profile-map-output" role="status"><span>{metric.label}: </span>{metricIndex === 0 ? `${percent(regionShare)}% of region cells` : `${percent(value)}% of mapped cells · ${regionShare >= 0.05 ? regionShare.toFixed(1) : "<0.1"}% of region cells`}</div></div>
    <div className="profile-buttons" data-guide-target="profile-metrics" role="group" aria-label="Profile metric">{metrics.map((item, index) => <button key={item.label} type="button" data-guide-target={index === 1 ? "profile-pressure" : undefined} className="profile-button" aria-pressed={metricIndex === index} style={metricIndex === index ? { backgroundColor: item.color, color: (metricIndex === 0 || metricIndex === 3) ? "#fff" : "#191d25" } : undefined} onClick={() => setMetricIndex(index)}>{item.label}</button>)}</div>
  </div></div>;
}

function ValueScales({ info }) {
  return <div className="value-scales" data-guide-target="value-scales" tabIndex={-1} role="group" aria-label="Value scales">{["pressure", "resource"].map((axis) => {
    const low = Number(info.breaks?.[`${axis}_break_low`]), high = Number(info.breaks?.[`${axis}_break_high`]), max = Number(info.max?.[axis]);
    if (![low, high, max].every(Number.isFinite)) return null;
    const colors = axis === "pressure" ? ["#f2f2f2", "#dab6e9", "#c579db"] : ["#f2f2f2", "#ced995", "#a8be38"];
    const segments = [Math.max(low, 0), Math.max(high - low, 0), Math.max(max - high, 0)];
    return <div className="value-scale" key={axis}>
      <div className="value-scale-title"><strong>{info.source?.[axis]?.label || axis}</strong><span>{info[`${axis}Unit`]}</span></div>
      <div className="value-scale-bar" aria-hidden="true">{segments.map((segment, index) => <i key={index} style={{ flex: `${Math.max(segment, 0.01)} 1 0`, background: colors[index] }}/>)}</div>
      <div className="value-scale-ranges">Low &lt; {formatValue(low)} · Med {formatValue(low)}–&lt;{formatValue(high)} · High ≥ {formatValue(high)} · max {formatValue(max)} {info[`${axis}Unit`] || ""}</div>
    </div>;
  })}<p className="value-scale-note">The markers show where Low, Medium and High begin. Labels are rounded; map classes use the full values. Bars in cell details show position within one class.</p></div>;
}

function DetailSection({ title, tone = "neutral", label, initiallyOpen = false, children }) {
  const [open, setOpen] = useState(initiallyOpen);
  return <details className="source-section" data-tone={tone} open={open} onToggle={(event) => {
    const next = event.currentTarget.open;
    if (next !== open) setOpen(next);
  }}><summary className="source-heading"><span>{label && <span className="source-kind">{label}</span>}<span className="source-title">{title}</span></span><span className="source-chevron" aria-hidden="true">{open ? "−" : "+"}</span></summary><div className="source-copy">{children}</div></details>;
}

function InfoPanel({ info, regionPath, profileMetric, setProfileMetric, onOpenMethods, onOpenAbout }) {
  const separateLimitations = info?.servicePair === marshPair;
  return <div className="info-content">{["pressure", "resource"].map((axis) => {
    const source = info?.source?.[axis];
    if (!source) return null;
    return <section className="source-section source-static" key={axis} data-tone={axis}>
      <h3 className="source-heading"><span><span className="source-kind">{axis === "pressure" ? "Pressure" : "Resources"}</span><span className="source-title">{source.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}</span></span></h3>
      <div className="source-copy"><p>{sourceOverviewText(source)}</p><div className="dataset-source-footer"><SourceCredit credit={source.sourceCredit} note={source.sourceCreditNote}/><p className="source-links">{(source.links || []).map((link,index)=><a className="source-link" key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} for ${source.label} (opens in a new tab)`}>{link.label} <span aria-hidden="true">↗</span></a>)}</p></div></div>
    </section>;
  })}{info && <>
    <section className="source-section source-static" data-tone="conflict"><h3 className="source-heading">What the overlap means</h3><div className="source-copy"><p>{info.interpretation}</p>{!separateLimitations && info.dataNote && <p>{info.dataNote}</p>}</div></section>
    {separateLimitations && info.dataNote && <DetailSection title="Data limitations"><p>{info.dataNote}</p></DetailSection>}
    <DetailSection title="Coverage & regional profile"><PairProfile info={info} regionPath={regionPath} metricIndex={profileMetric} onMetricChange={setProfileMetric}/></DetailSection>
    <DetailSection title="Class boundaries & units"><ValueScales info={info}/></DetailSection>
    <div className="comparison-info-actions"><button type="button" className="methods-context-link" onClick={onOpenAbout}><NavigationIcon kind="sources"/><span>About this comparison</span></button><button type="button" className="methods-context-link" aria-haspopup="dialog" onClick={() => onOpenMethods("methods-classes")}><MethodsIcon/><span>How to interpret levels and class breaks</span></button></div>
  </>}</div>;
}

function MapPinIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
}

function LayersIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>;
}

function OverviewIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M13 8 9 12l4 4M9 12h9"/></svg>;
}

function LandingScreen({ selectedCell, onDeselectCell, categoryHistory, onOpenCategory, view, info, regionPath, onEnter, onResume, canResume, pairDetails, onOpenDocs, onOpenAbout, onHelp, onSearch, onOpenSite, onChooseView, error, tab, setTab, profileMetric, setProfileMetric, tourStep, guideChapter, onEndTour, onPreviousTourStep, onNextTourStep, onGuideChapter, mapRef, practiceStatus, onRetryPractice, practiceCell }) {
  const tabs = [["sources", "Data sources"], ["interpretation", "Conflict interpretation"], ["profile", "Profile & scales"]];
  return <main className="landing-screen" id="main-content" tabIndex={-1}>
    <header className="landing-header"><a className="landing-brand" href="#landing-home" aria-label="APNEP Data Inventory Conflicts Viewer home"><img src={logoUrl} alt=""/><span><strong>SOUND Plan</strong><small>APNEP Data Inventory Conflicts Viewer</small></span></a><nav className="landing-header-actions" aria-label="Viewer navigation and tools">{canResume && <button className="landing-viewer-return" type="button" aria-label="Return to viewer" title="Return to your saved viewer workspace" onClick={onResume}><NavigationIcon kind="map"/><span>Return to viewer</span></button>}<div className="landing-utilities" role="group" aria-label="Viewer tools"><SearchButton onClick={onSearch}/><button className="landing-doc-link methods-header-link" type="button" aria-haspopup="dialog" onClick={onOpenDocs}><MethodsIcon/><span>Methods</span></button><button className="landing-help" type="button" onClick={onHelp}><HelpIcon/> Help</button></div></nav></header>
    <div className="landing-content" id="landing-home">
      <section className="landing-hero">
        <div className="landing-intro"><p className="landing-eyebrow">DATA INVENTORY · CONFLICTS VIEWER</p><h1 tabIndex={-1}>Explore where pressures overlap with coastal and community resources.</h1><p className="landing-lede"><span>Conflict pairs show where activities, environmental conditions or community vulnerability coincide with ecological and community resources across the Albemarle–Pamlico region.</span><span className="landing-lede-action">Choose a <span className="landing-lede-pill pressure">Pressure</span><span aria-hidden="true"> × </span><span className="sr-only"> and </span><span className="landing-lede-pill resource">Resources</span> pairing, then review its sources and inspect individual map hexagons.</span></p>
          {error ? <p className="landing-status" role="alert">{error}</p> : !info && <p className="landing-status" role="status">Loading comparison details…</p>}
        </div>
        <div className="landing-visual" data-guide-target="legend"><div className="landing-legend-intro"><h2>How the map colors work</h2><p>Each color combines a pressure level and a resource level, from Low to High. Levels are relative to each indicator; High does not by itself mean harm.</p></div><MapLegend info={info} landing/></div>
      </section>
      <section className="landing-selector" aria-label="Choose a comparison"><ComparisonSelect value={view} onChange={onChooseView} details={pairDetails}/><div className="landing-actions"><button className="landing-cta" data-guide-target="enter-viewer" type="button" disabled={!info} onClick={onEnter}>Open conflict viewer <span aria-hidden="true">→</span></button></div></section>
      {selectedCell&&<div className="landing-retained-cell" role="group" aria-label="Selected location"><p><strong>Cell <code>{selectedCell.h3_index}</code> selected.</strong><span>Opening a comparison will keep this location.</span></p><button type="button" className="summary-back" onClick={onDeselectCell}>Deselect cell</button></div>}
      <section className="landing-guide" id="comparison-guide" aria-label="Comparison details">
        <div className="landing-comparison-heading"><div><p className="landing-eyebrow">SELECTED COMPARISON</p><h2><ComparisonName name={view || "Selected comparison"}/></h2></div><button type="button" className="methods-context-link landing-about-link" onClick={onOpenAbout}><NavigationIcon kind="sources"/><span>About this comparison</span></button></div>
        <p className="landing-comparison-description">Read what the measures represent, then explore their overlap.</p>
        <div className="landing-tabs" role="tablist" aria-label="Comparison information" onKeyDown={tabKeys}>{tabs.map(([key, label]) => <button key={key} type="button" role="tab" id={`overview-${key}`} aria-controls="overview-panel" tabIndex={tab === key ? 0 : -1} aria-selected={tab === key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>)}</div>
        {!info ? <p className="landing-status" role="status">Comparison details are loading.</p> : <div className="landing-tabpanel" role="tabpanel" data-guide-target={tab === "interpretation" ? "overview-interpretation" : undefined} id="overview-panel" aria-labelledby={`overview-${tab}`} tabIndex={0}>
          {tab === "sources" && <div className="landing-source-grid" data-guide-target="overview-sources">{["pressure", "resource"].map((axis) => { const source = info.source?.[axis]; return source && <article data-guide-target={`overview-source-${axis}`} className={`landing-source-card ${axis}`} key={axis}><span className="landing-card-label">{axis === "pressure" ? "Pressure" : "Resources"}</span><h3>{source.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}</h3><p>{sourceOverviewText(source).replace(/\s*↗(?:\s*·\s*↗)?\s*$/, "")}</p><div className="dataset-source-footer"><SourceCredit credit={source.sourceCredit} note={source.sourceCreditNote}/><div className="source-links">{(source.links || []).map((link, index) => <a key={`${link.url}-${index}`} aria-label={`${link.label} for ${source.label} (opens in a new tab)`} href={link.url} target="_blank" rel="noopener noreferrer">{link.label} <span aria-hidden="true">↗</span></a>)}</div></div></article>; })}</div>}
          {tab === "interpretation" && <article className="landing-interpretation"><span className="landing-card-label">CONFLICT INTERPRETATION</span><p>{info.interpretation}</p></article>}
          {tab === "profile" && <div className="landing-profile-grid"><article className="landing-data-card"><h3>Pair profile</h3><PairProfile info={info} regionPath={regionPath} metricIndex={profileMetric} onMetricChange={setProfileMetric}/></article><article className="landing-data-card"><h3>Value scales</h3><ValueScales info={info}/></article></div>}
        </div>}
      </section>
      <CategoryOverviewCard visitedCategories={categoryHistory} view={view} onOpen={onOpenCategory} disabled={!info || tourStep !== null}/>
      <footer className="landing-footer">SOUND Plan <SiteLinks onOpen={onOpenSite}/></footer>
    </div>
    {tourStep !== null && <TourGuide practiceStatus={practiceStatus} onRetry={onRetryPractice} practiceCell={practiceCell} mapRef={mapRef} chapter={guideChapter} step={tourStep} onEnd={onEndTour} onPrevious={onPreviousTourStep} onNext={onNextTourStep} onChapter={onGuideChapter} landing/>}
  </main>;
}

function DocumentationPage({ onBack, returnLabel, sourceDetails = {} }) {
  const sourceRecords = Object.values(sourceDetails).flatMap(info => Object.values(info.source || {})).filter((source, index, all) => all.findIndex(other => other.editionNote === source.editionNote && other.referenceNote === source.referenceNote) === index);
  return <main className="landing-screen documentation-screen" id="methods-content" tabIndex={-1}>
    <header className="landing-header"><div className="landing-brand"><img src={logoUrl} alt=""/><span><strong>SOUND Plan</strong><small>APNEP Data Inventory Conflicts Viewer</small></span></div><button className="landing-doc-link" type="button" onClick={onBack}><span aria-hidden="true">←</span> {returnLabel}</button></header>
    <div className="landing-content" id="documentation"><section className="landing-hero documentation-hero"><div className="landing-intro"><p className="landing-eyebrow">METHODS · TRANSPARENCY · REVIEW</p><h1 id="methods-heading" tabIndex={-1}>Methods &amp; data quality</h1><p className="landing-lede">Read what the comparisons show, how values are calculated, and what the data can tell you.</p></div></section>
      <section className="landing-guide documentation-section" aria-labelledby="method-title"><div className="landing-guide-head"><div><p className="landing-eyebrow">METHODOLOGY</p><h2 id="method-title">How to read the overlap</h2><p>A consistent way to compare pressure and resource measures across each view.</p></div></div><div className="documentation-copy"><h3>Pairing and displaying measures</h3><p>Values are summarized within a shared grid. Each comparison has its own sources, dates, units and limits. Open About this comparison for definitions, calculations and source links.</p><h3 id="methods-classes" tabIndex={-1}>Levels and class breaks</h3><p>A class is a group of indicator values, labeled Low, Medium or High. These are relative levels within each indicator's classification population, not health, safety or risk thresholds. The same level can represent different quantities in different comparisons. The two levels form one of nine overlap patterns; some patterns may have no cells. “Pressure” names the first comparison axis, which can describe an activity, environmental condition or community vulnerability rather than a causal human pressure.</p><p>Missing records and load failures are shown separately from measured values. A missing record does not establish zero activity. A source zero can also be unscored or outside coverage; read the indicator status in the table or cell details. Each axis was fitted independently on finite, supported, strictly positive full-precision values, before joint filtering. Supported genuine zero is Low and excluded from fitting; an unavailable or undefined axis has scientific class 0. Exact equality at an internal break enters the upper class. The viewer reads the persisted bins and classes, without refitting when the map, scope or filter changes.</p><p>Unavailable axes use the Low display color as a separate presentation mapping. That color does not replace scientific class 0, establish support or fill a missing numeric value. High and High–High filters and category counts use scientific classes, not fallback colors. Read support and status in the table or cell details.</p><h3>Current calculations and denominators</h3><p>SVI is an area-weighted mean of nationally ranked census-tract scores on a 0–100 scale, with at least 2% valid tract coverage required. It is not a national ranking of grid cells or a percentage of vulnerable residents. Soil salinity is 100 × agricultural pixels rated EC ≥2 dS/m ÷ agricultural pixels with an EC rating; its displayed unit is percent, not dS/m. The crop denominator excludes unrated pixels.</p><p>Marsh openness pools bare-ground and water areas and divides by vegetated area within mapped habitat. Valid areas with no vegetation still contribute to the numerator; no represented vegetation makes the ratio undefined. Biomass averages plant-carbon density in g C/m² over habitat areas with valid biomass data, weighted by the ground area each pixel covers. No additional vegetation-cover adjustment is applied. The two indicators use areas with valid data in each original dataset; these areas need not be the same. The biomass value is a density, not the cell's total carbon stock. EC and marsh methods rank positive values, include measured zero in Low, and retain unavailable values separately; marsh values equal to an internal class break enter the upper class.</p><p>For each marsh raster, habitat area overlapping valid pixels and area overlapping missing pixels are summed separately; their sum is the raster-represented habitat area. Area-closure checks compare that partition sum, and a separate sum of all pixel–habitat overlaps, with the habitat polygon area in the corresponding coordinate system: EPSG:5070 for UVVR and the biomass raster's own Albers system for biomass. Residuals are raster area minus polygon area in m². Summation order can produce slightly different signed residuals; these are geometric/computational checks, not missing-data amounts, shared valid-pixel coverage or ecological uncertainty estimates. Missing area is summed directly, without total-minus-valid subtraction or clamping.</p><p>AIS sums mapped transit counts, not unique vessels. VMS averages rendered activity categories 1–5, not calibrated fishing hours. Its RGB decoding selects the mapped category whose color is closest to each usable pixel's color. Access counts are recorded sites, not tourism use. SAV and ferry low-land percentages retain overlapping source features in their sums; protected-area coverage merges overlaps first so they count once. These measures keep their documented whole-cell denominators and threshold rules. Erosion sums clipped tagged-transect lengths after dropping direct cell sums below 0.01 km, then adds immediate neighbors. C-CAP averages valid categories 1–9 and excludes codes 0 and 10. The ferry comparison uses historical unconnected low_2ft areas at 2 ft above local MHHW and a route-length/terminal-count index with separate regional normalizations. It does not establish connected inundation or service failure. See About this comparison for the source-specific steps, units and limits.</p><h3>Mapped and classification populations</h3><p>Every comparison retains the same 12,715 canonical grid IDs. Default maps and tables include either-positive cells for seven pairs and mapped habitat for marsh, including cells with only one available axis. Exact cell-ID lookup and Selected cell only can inspect canonical records excluded from that footprint. For ferry, 1,442 displayed cells differ from 10,459 scientifically eligible cells, including 9,017 supported both-zero records; 2,256 other both-zero records are unavailable. Profile percentages use the configured display population. Map/table scope changes do not refit bins.</p><p>Category overview maps use whole H3 cells. Comparison maps use their documented geometry, including the study-clipped marsh grid. A cell's map center comes from its H3 identifier and is shared across comparisons; it can lie outside a study-clipped fragment.</p><h3>Source windows and interpretation</h3><p>Source dates can identify an observation period, an imagery window, a dataset edition, a service update or an extraction. These roles differ. Open Source provenance and records below, or Source provenance in About, for exact editions, dates and source notices.</p><details className="methods-source-provenance"><summary>Source provenance and records</summary><div className="source-edition-details">{sourceRecords.length === 0 && <p role="status">Source records are loading.</p>}{sourceRecords.map((source, index) => <section key={index}><h4>{source.label}</h4>{source.editionNote && <p className="source-edition-note">{source.editionNote}</p>}{source.referenceNote?.split("\n\n").map((paragraph, i) => <p key={i}>{paragraph}</p>)}{source.referenceLinks?.length > 0 && <ul>{source.referenceLinks.map(link => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>}</section>)}</div></details><h3>Interpreting the map</h3><p>The comparisons are analyzed separately; the viewer does not calculate one overall conflict score across pairs. The map shows where the selected pair’s measures coincide spatially. It is an exploratory comparison; an overlap class by itself does not establish cause, impact, or a management priority. Review source descriptions, units, scales, and interpretation before drawing conclusions.</p></div></section>
      <section className="landing-guide documentation-section" aria-labelledby="qa-title"><div className="landing-guide-head"><div><p className="landing-eyebrow">DATA QUALITY</p><h2 id="qa-title">Data quality and limitations</h2><p>Read each comparison with its source coverage and processing limits.</p></div></div><div className="documentation-copy"><p>Shared grid IDs do not guarantee identical source coverage or valid-data areas. Missing data, an unrecorded feature and a measured zero have different meanings. Source completeness and scientific suitability require review beyond successful software checks.</p><div className="landing-qa-grid"><article><h3>Inputs &amp; provenance</h3><p>Source editions, dates, spatial references, coverage and resolution differ. Source credits and links identify the supplied inputs; separate attribution and use conditions still apply.</p></article><article><h3>Processing &amp; classification</h3><p>Clipping, source masks and valid-data rules affect the denominator. Positive classification populations can differ from mapped or jointly available cells; a color alone cannot establish support.</p></article><article><h3>Output validation</h3><p>Agreement between table values, map tiles and summaries is an engineering check. It does not establish source completeness, impact, causal relationships or scientific acceptance.</p></article><article><h3>Review record</h3><p>Accessibility review is ongoing. Automated checks do not establish conformance; native assistive-technology, zoom and human comprehension checks remain necessary.</p></article></div></div></section>
      <footer className="landing-footer">SOUND Plan <span>Methods and data quality</span></footer>
    </div>
  </main>;
}


function MethodsPanel({ onClose, returnLabel, section, sourceDetails }) {
  const dialog = useRef(null);
  useEffect(() => {
    const opener = document.activeElement, node = dialog.current;
    node.showModal();
    const heading = section ? node.querySelector(`#${section}`) : node.querySelector("h1");
    heading?.focus({ preventScroll: true });
    if (section) heading?.scrollIntoView({ block: "start" });
    return () => { node.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={dialog} className="methods-dialog" aria-labelledby="methods-heading" onClick={(event) => event.stopPropagation()} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <DocumentationPage onBack={onClose} returnLabel={returnLabel} sourceDetails={sourceDetails}/>
  </dialog>;
}

function MapLegend({ selectedCell, info, landing = false }) {
  const [active, setActive] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({});
  const tooltipId = useId();
  const selectedKey = legendClasses.find(([, number]) => number === displayBivariateClass(selectedCell))?.[0];
  function explainClass(event, key) {
    const swatch = event.currentTarget.getBoundingClientRect();
    const diamond = event.currentTarget.parentElement.getBoundingClientRect();
    const figure = event.currentTarget.closest("figure").getBoundingClientRect();
    setTooltipPosition({ left: Math.max(0, Math.min(figure.width - 200, swatch.left + swatch.width / 2 - figure.left - 100)), top: diamond.top - figure.top - 8 });
    setActive(key);
  }
  return <figure className="diamond-legend" onPointerLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) setActive(null); }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(":hover")) setActive(null); }} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setActive(null); } }}>
    <figcaption><ComparisonName name="Pressure x Resources"/></figcaption>
    <div className="legend-directions"><p className="pressure"><b aria-hidden="true">↖</b><span>Pressure: low → high<span className="sr-only"> toward the upper left</span></span></p><p className="resource"><b aria-hidden="true">↗</b><span>Resources: low → high<span className="sr-only"> toward the upper right</span></span></p></div>
    <div className="legend-diamond-stage"><span className="legend-corner top" aria-hidden="true">High pressure<br/>High resources</span><span className="legend-corner left" aria-hidden="true">High pressure<br/>Low resources</span><span className="legend-corner right" aria-hidden="true">Low pressure<br/>High resources</span><span className="legend-corner bottom" aria-hidden="true">Low pressure<br/>Low resources</span><div className="legend-swatches" role="group" aria-label="Overlap classes: hover, focus, or tap a color for its meaning">{legendClasses.map(([key, number]) => <button key={key} type="button" className={displayBivariateClass(selectedCell) === number ? "selected-swatch" : ""} style={{ backgroundColor: colors[key] }} aria-label={legendLabels[key]} aria-describedby={active === key ? tooltipId : undefined} onPointerEnter={(event) => explainClass(event, key)} onFocus={(event) => explainClass(event, key)} onClick={(event) => explainClass(event, key)}/>)}</div></div>
    {info?.unclassifiedNote && <p className="legend-unclassified">{!info.displayMissingAsLow && <span aria-hidden="true"/>} {landing ? "Some missing values use the Low color. Check cell details for availability." : info.unclassifiedNote}</p>}
    {selectedKey && <p className="legend-selection" style={{ "--selected-class-color": colors[selectedKey] }}><span className="legend-selection-swatch" aria-hidden="true"/><span><strong>Selected cell:</strong> {(axisUnavailableLabel(selectedCell, info, "pressure") || axisUnavailableLabel(selectedCell, info, "resource")) ? `Pressure: ${axisLevelText(selectedCell, info, "pressure")}; resources: ${axisLevelText(selectedCell, info, "resource")}` : legendLabels[selectedKey]}</span></p>}
    <div className="legend-tooltip-slot">{active && <div className="class-tooltip" style={tooltipPosition} id={tooltipId} role="tooltip"><strong>{legendLabels[active]}</strong></div>}</div>
    <p className="legend-instruction">Hover, focus, or tap a color to read its levels.</p>
  </figure>;
}



function PopupDetails({ cell, pair, info, headingRef, onOpenAbout }) {
  return <><div className="popup-summary"><div><h3 ref={headingRef} className="popup-title" tabIndex={-1}><span className="sr-only">Cell details. </span><ComparisonName name={pair?.label}/></h3></div>
    <div className="popup-matrix" aria-hidden="true">
      {legendClasses.map(([key, klass]) => {
        const index = klass - 1;
        const pressure = Math.floor(index / 3), resource = index % 3;
        return <i key={klass} className={displayBivariateClass(cell) === klass ? "selected" : ""} style={{ left: 31 + 13.5 * (resource - pressure), top: 31 + 13.5 * (2 - resource - pressure), background: colors[key] }} />;
      })}
    </div></div>
    <CellMeasures cell={cell} info={info}/>
    <div className="comparison-info-actions popup-comparison-actions" role="group" aria-label="Comparison information"><button type="button" className="methods-context-link" onClick={onOpenAbout}><NavigationIcon kind="sources"/><span>About this comparison</span></button></div>
    <p className="popup-note">Bars show position within each class, relative to this comparison. Overlap alone does not establish impact or management priority.</p>
    <dl className="popup-attributes">{[["Approximate center", <CellCoordinates latitude={cell.latitude} longitude={cell.longitude}/>], ["Cell ID", <a href={cellSummaryHref(cell.h3_index, pair.label)} aria-label={`Grid cell summary for ${cell.h3_index}`}>{cell.h3_index}</a>], ["Grid", "H3 resolution 7"]].map(([label, value]) => <React.Fragment key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></React.Fragment>)}</dl>
  </>;
}


function Viewer() {
  const [state, dispatch] = useReducer(reduceViewerState, initialState);
  const [pairs, setPairs] = useState([]);
  const [details, setDetails] = useState({});
  const [loadError, setLoadError] = useState("");
  const [loadRetry, setLoadRetry] = useState(0);
  const [loadingViewer, setLoadingViewer] = useState(true);
  const viewerRetryButton = useRef(null);
  const viewerRetryFocus = useRef(false);
  const [opacity, setOpacity] = useState(82);
  const pair = pairs.find((item) => item.label === state.view);
  const info = details[state.view];
  const selectionReady = state.selectedCell && (!state.selectedCell.availability || state.selectedCell.availability === "ready");
  const selectionExcluded = Boolean(selectionReady && !matchesFilter(state.selectedCell, state.filter));
  const [basemap, setBasemap] = useState("light");
  const [showLanding, setShowLanding] = useState(() => { const query = new URLSearchParams(location.search); return !query.has("explore") && !query.has("cell"); });
  const [categoryOverview, setCategoryOverview] = useState(() => { const id = new URLSearchParams(location.search).get("category-map"); return !new URLSearchParams(location.search).has("cell") && overviewCategories.some(category => category.id === id) ? id : null; });
  const categoryOverviewMemory = useRef(new Map());
  const categoryPickerFocus = useRef(false);
  const categoryEntry = useRef(null);
  const categorySeed = useRef(null);
  const categoryComparisonFocus = useRef(false);
  const comparisonByCategory = useRef(new Map());
  const landingCategoryContext = useRef(null);
  const hasEnteredViewer = useRef(!showLanding);
  const workspaceReturn = useRef(null);
  const [showDocs, setShowDocs] = useState(false);
  const [aboutView, setAboutView] = useState(() => new URLSearchParams(location.search).get("about"));
  const aboutCurrent = useRef(aboutView); aboutCurrent.current = aboutView;
  const aboutReturn = useRef(null);
  useEffect(() => {
    document.querySelector('.skip-link')?.setAttribute('href', aboutView ? '#comparison-information-main' : '#main-content');
  }, [aboutView]);
  const [landingTab, setLandingTab] = useState("sources");
  const [profileMetric, setProfileMetric] = useState(0);
  const [displayMode, setDisplayMode] = useState("map");
  const [tableOpened, setTableOpened] = useState(false);
  const [tableTarget, setTableTarget] = useState(null);
  const [panelMode, setPanelMode] = useState(null);
  const [compactLayout, setCompactLayout] = useState(() => window.matchMedia("(max-width:1100px)").matches);
  const [dockedLayout, setDockedLayout] = useState(() => window.matchMedia("(width > 1100px), (width > 759px) and (orientation:landscape)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width:1100px)");
    const dock = window.matchMedia("(width > 1100px), (width > 759px) and (orientation:landscape)");
    const update = () => { setCompactLayout(query.matches); setDockedLayout(dock.matches); };
    query.addEventListener("change", update);
    dock.addEventListener("change", update);
    return () => { query.removeEventListener("change", update); dock.removeEventListener("change", update); };
  }, []);
  const informationOpen = panelMode === "sources" || panelMode === "selected";
  const workspacePanels = useRef({ map: null, table: null });
  const lastInformationMode = useRef("sources");
  useEffect(() => { if (informationOpen) lastInformationMode.current = panelMode; }, [panelMode, informationOpen]);
  const panelMemory = useRef(new Map());
  const tableMemory = useRef(new Map());
  const [selectionRetry, setSelectionRetry] = useState(0);
  const [legendVisible, setLegendVisible] = useState(true);
  const legendShown = legendVisible && !["places", "display", "filters"].includes(panelMode) && !(compactLayout && informationOpen);
  const [summaryCell, setSummaryCell] = useState(() => new URLSearchParams(location.search).get("cell"));
  const [summaryCategoryName, setSummaryCategoryName] = useState(null);
  const summaryOpener = useRef(null);
  useEffect(() => {
    const restore = () => {
      const query = new URLSearchParams(location.search), id = query.get("category-map");
      const nextAbout = query.get("about");
      if (nextAbout || aboutCurrent.current) {
        setAboutView(nextAbout);
        if (!nextAbout) restoreAboutFocus();
        return;
      }
      setSummaryCell(query.get("cell")); setSummaryCategoryName(null);
      setShowLanding(!query.has("explore") && !query.has("cell"));
      setCategoryOverview(!query.has("cell") && overviewCategories.some(category => category.id === id) ? id : null);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const panelOpener = useRef(null);
  const panelCloseFocus = useRef(null);
  const selectionHeading = useRef(null);
  const selectionSummary = useRef(null);
  const guideOpener = useRef(null);
  const guideReturnFocus = useRef(null);
  const helpOpener = useRef(null);
  const [showHelp, setShowHelp] = useState(false);
  const [siteSection, setSiteSection] = useState(null);
  const siteOpener = useRef(null);
  const openSite = (section, event) => { if (!siteSection) siteOpener.current = event.currentTarget; setSiteSection(section); };
  const closeSite = () => { setSiteSection(null); requestAnimationFrame(() => { if (siteOpener.current?.isConnected) siteOpener.current.focus({ preventScroll: true }); }); };
  const openHelp = (event) => { helpOpener.current = event.currentTarget; setShowHelp(true); };
  const closeHelp = () => { setShowHelp(false); requestAnimationFrame(() => helpOpener.current?.focus({ preventScroll: true })); };
  const [tourStep, setTourStep] = useState(null);
  useEffect(() => { if (tourStep !== null) return; const category = overviewCategories.find(item => item.views.includes(state.view)); if (category) comparisonByCategory.current.set(category.id, state.view); }, [state.view, tourStep]);
  useEffect(() => {
    if (tourStep !== null || summaryCell) return;
    const url = new URL(location.href);
    if (categoryOverview) url.searchParams.set("category-map", categoryOverview);
    else url.searchParams.delete("category-map");
    if (!showLanding && !categoryOverview) url.searchParams.set("explore", "1");
    else url.searchParams.delete("explore");
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }, [showLanding, categoryOverview, summaryCell, tourStep]);
  const [guideChapter, setGuideChapter] = useState("overview");
  const [guideSession, setGuideSession] = useState(0);
  const tourSnapshot = useRef(null);
  const practiceData = useRef(null);
  const [practiceStatus, setPracticeStatus] = useState("loading");
  const [practiceRetry, setPracticeRetry] = useState(0);
  const summaryCamera = useRef(null);
  const summaryLocation = useRef(null);
  const summaryReading = useRef(new Map());
  const [sourceProfileMetric, setSourceProfileMetric] = useState(0);
  useEffect(() => {
    document.title = aboutView ? `${spokenComparisonName(pairs.find(item => item.label.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-") === aboutView)?.label || "Comparison information")} — SOUND Plan` : categoryOverview ? `${overviewTitle(overviewCategories.find(item => item.id === categoryOverview))} — SOUND Plan` : showDocs ? "Methods & data quality — SOUND Plan" : summaryCell ? `Cell ${summaryCell} — SOUND Plan` : `${showLanding ? "Overview" : spokenComparisonName(state.view)} — SOUND Plan`;
  }, [showDocs, showLanding, state.view, summaryCell, categoryOverview, aboutView, pairs]);
  useEffect(() => {
    if (tourStep !== null) return;
    const saved = guideReturnFocus.current;
    guideReturnFocus.current = null;
    if (saved) {
      // A guide can replace the screen that contained its original Help opener.
      const fallback = document.querySelector(saved.showLanding ? ".landing-help" : saved.summaryCell ? ".summary-guide-start" : ".brand-actions > button:last-child");
      [guideOpener.current, fallback].find((node) => node?.isConnected && node.checkVisibility() && !node.closest("[inert]"))?.focus({ preventScroll: true });
    } else document.querySelector("main h1")?.focus();
  }, [showLanding, tourStep]);
  useEffect(() => {
    if (panelMode || !panelCloseFocus.current) return;
    const { information, opener } = panelCloseFocus.current;
    panelCloseFocus.current = null;
    if (tourStep !== null) return;
    [opener, information ? document.querySelector(".information-edge-toggle") : null, document.getElementById(`presentation-${displayMode}`)].find((node) => node?.isConnected && node.checkVisibility() && !node.closest("[inert]"))?.focus({ preventScroll: true });
  }, [panelMode, displayMode, tourStep]);
  const [visible, setVisible] = useState(true);
  const [mapMessage, setMapMessage] = useState("");
  const completeTableTarget = useCallback((message) => { setTableTarget(null); setMapMessage(message); }, []);
  const [mapError, setMapError] = useState(null);
  const mapRef = useRef(null);
  const tableMapArea = useRef(null);
  const captureTableMapArea = () => {
    const map = mapRef.current, canvas = map?.getCanvas();
    if (canvas?.clientWidth && canvas.clientHeight) tableMapArea.current = [[0, 0], [canvas.clientWidth, 0], [canvas.clientWidth, canvas.clientHeight], [0, canvas.clientHeight]].map(point => map.unproject(point).toArray());
  };
  const savedCamera = useRef(homeView);
  const selectionFilter = useRef(state.filter);
  selectionFilter.current = state.filter;
  useEffect(() => {
    if (!summaryCell && summaryOpener.current) requestAnimationFrame(() => {
      mapRef.current?.resize();
      if (summaryOpener.current?.isConnected) summaryOpener.current.focus();
      summaryOpener.current = null;
    });
  }, [summaryCell]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingViewer(true);
    Promise.all([fetch(new URL("./data/pairs.json", document.baseURI), { signal: controller.signal }), fetch(new URL("./data/pair-details.json", document.baseURI), { signal: controller.signal })])
      .then(async ([pairResponse, detailResponse]) => {
        if (!pairResponse.ok || !detailResponse.ok) throw new Error("Map data could not be loaded.");
        const [pairData, detailData] = await Promise.all([pairResponse.json(), detailResponse.json()]);
        if (controller.signal.aborted) return;
        if (!Array.isArray(pairData) || !pairData.every((item) => item && typeof item.label === "string" && typeof item.file === "string") || !detailData || typeof detailData !== "object" || !groups.flatMap((group) => group.views).every((view) => pairData.some((item) => item.label === view) && detailData[view])) throw new Error("Invalid viewer data");
        for (const item of pairData) {
          if(item.schema_version!==integrationSchema || detailData[item.label]?.schema_version!==integrationSchema || item.canonicalCount!==12715 || item.populationId!==detailData[item.label]?.summary?.populationId) throw new Error('Mixed viewer package');
          summaryMetric(detailData[item.label]?.summary, 0);
        }
        viewerRetryFocus.current = viewerRetryButton.current === document.activeElement;
        setPairs(pairData);
        setDetails(detailData);
        setLoadError(""); setLoadingViewer(false);
        const requested = new URLSearchParams(location.search).get("views");
        const selected = pairData.find((item) => item.label.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-") === requested) || pairData.find((item) => item.label === groups[0].views[0]);
        if (selected) dispatch({ type: "view", value: selected.label, group: groups.findIndex((group) => group.views.includes(selected.label)) });
      })
      .catch(() => { if (!controller.signal.aborted) { setLoadError("Map data could not be loaded."); setLoadingViewer(false); } });
    return () => controller.abort();
  }, [loadRetry]);
  useLayoutEffect(() => {
    if (loadError) document.getElementById("viewer-error-title")?.focus();
  }, [loadError]);
  useLayoutEffect(() => {
    if (!loadError && viewerRetryFocus.current) {
      viewerRetryFocus.current = false;
      if (document.hasFocus() && document.activeElement === document.body) document.querySelector("main h1")?.focus();
    }
  }, [loadError]);
  useEffect(() => {
    const cell = state.selectedCell;
    if (!pair || !cell || !["loading", "error"].includes(cell.availability)) return;
    const controller = new AbortController();
    const filename = pair.file.split("/").pop().replace(/\.geojson$/, ".results.json");
    fetch(new URL(`./data/${filename}`, document.baseURI), { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Unavailable"); return response.json(); })
      .then(rows=>validateResults(rows,pair.schema_version))
      .then((records) => {
        if (controller.signal.aborted) return;
        const record = records.find((row) => row.h3_index === cell.h3_index);
        dispatch({ type: "selectionRecord", view: state.view, cellId: cell.h3_index, record });
        setMapMessage(record ? `Cell selection retained. Values updated for ${spokenComparisonName(state.view)}.${!matchesFilter(record, selectionFilter.current) ? " Selected cell is outside the current filter." : ""}` : `Cell selection retained. No record in this comparison; this does not establish zero activity.`);
      })
      .catch((error) => { if (error.name !== "AbortError" && !controller.signal.aborted) { dispatch({ type: "selectionRecord", view: state.view, cellId: cell.h3_index, error: true }); setMapMessage("Selected-cell values could not be loaded. The location is retained; retry is available in its details."); } });
    return () => controller.abort();
  }, [state.view, state.selectedCell?.h3_index, selectionRetry]);
  const selectFeature = (feature, moveFocus = false) => {
    if (tourStep !== null) { const current = guideChapters[guideChapter].steps[tourStep]; if (current.review || (current.mapFeature && feature.h3_index !== practice.cellId)) return false; }
    workspacePanels.current[displayMode] = "selected";
    panelOpener.current = moveFocus && displayMode === "table" ? document.activeElement : mapRef.current?.getCanvas();
    setPanelMode("selected");
    dispatch({ type: "selectedCell", value: { ...feature, comparison: state.view, availability: "ready" } });
    setMapMessage(moveFocus ? "" : `Cell selected. Pressure ${axisLevelText(feature, info, "pressure")}; resources ${axisLevelText(feature, info, "resource")}.`);
    requestAnimationFrame(() => {
      if (moveFocus) (selectionSummary.current || selectionHeading.current)?.focus();
    });
  };
  const clearFeature = () => {
    setTableTarget(null);
    for (const mode of ["map", "table"]) if (workspacePanels.current[mode] === "selected") workspacePanels.current[mode] = null;
    setPanelMode((mode) => mode === "selected" ? null : mode);
    dispatch({ type: "selectedCell", value: null });
    setMapMessage("No cell selected. Choose a cell on the map or view a row's details in the data table.");
  };
  const clearSelection = () => {
    clearFeature();
    document.getElementById(`presentation-${displayMode}`)?.focus();
  };
  const changeFilter = (filter) => {
    setTableTarget(null);
    dispatch({ type: "setFilter", value: filter });
    setMapMessage(selectionReady && !matchesFilter(state.selectedCell, filter) ? "" : "Cell filter updated. Selection is retained.");
  };
  const showAllCells = (event) => {
    const focusTarget = event.currentTarget.closest(".selection-panel") ? selectionHeading.current : document.getElementById("table-heading");
    changeFilter("all");
    requestAnimationFrame(() => focusTarget?.focus());
  };
  const changeDisplay = (mode) => {
    if (mode === displayMode) return;
    setTableTarget(null);
    workspacePanels.current[displayMode] = panelMode;
    setPanelMode(workspacePanels.current[mode] === "selected" && !state.selectedCell ? null : workspacePanels.current[mode]);
    if (mode === "table") { captureTableMapArea(); setTableOpened(true); }
    setDisplayMode(mode);
  };
  const chooseView = (view) => {
    if (tourStep !== null) { const current = guideChapters[guideChapter].steps[tourStep]; const expected = current.title === "Choose a category" ? "Fishing x Nursery Areas" : current.title === "Choose a comparison" ? practice.view : null; if (expected && view !== expected) return; }
    if (view === state.view) return;
    setTableTarget(null);
    dispatch({ type: "view", value: view, group: groups.findIndex((group) => group.views.includes(view)) });
    setMapMessage(`${spokenComparisonName(view)}. The active cell filter and map location are kept.${state.selectedCell ? " Selected grid cell retained; loading its values for this comparison." : ""}`);
    dispatch({ type: "tab", value: "info" });
    const url = new URL(location.href);
    url.searchParams.set("views", view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-"));
    history.replaceState(null, "", url);
  };
  const goGuideStep = (chapter, step) => {
    const steps = guideChapters[chapter].steps;
    setGuideChapter(chapter);
    setTourStep(step);
    setTableTarget(null);
    const current = guideChapters[chapter].steps[step];
    const demo = practiceData.current?.cell;
    if (chapter === "summary" && step === 0 && demo) {
      summaryCamera.current = { center: [demo.longitude, demo.latitude], zoom: 11 };
      summaryLocation.current = demo;
      setSummaryCell(practice.cellId); setSummaryCategoryName("Fisheries & Vessels");
      const url = new URL(location.href); url.searchParams.set("cell", practice.cellId); url.searchParams.set("views", "vessel-count-x-submerged-aquatic-vegetation"); history.replaceState(history.state, "", url);
      setGuideSession((value) => value + 1);
    }
    if (current.review) { if (current.filterDemo) setPanelMode(null); return; }
    if (chapter === "summary" && current.title === "Compare another category") setSummaryCategoryName("Fisheries & Vessels");
    if (chapter === "summary" && current.title === "Look up another cell") { setSummaryCell(practice.cellId); const url = new URL(location.href); url.searchParams.set("cell", practice.cellId); history.replaceState(history.state, "", url); }
    if (demo && (chapter === "overview" || chapter === "workspace" || chapter === "maptools")) {
      const view = current.title === "Choose a category" ? "Community Vulnerability x Conservation" : current.title === "Choose a comparison" ? "Fishing x Nursery Areas" : practice.view;
      if (state.view !== view) dispatch({ type: "view", value: view, group: groups.findIndex((group) => group.views.includes(view)) });
      const url = new URL(location.href); url.searchParams.set("views", view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-")); history.replaceState(history.state, "", url);
      if (current.requiresSelection || current.needsRecord || current.filterDemo) dispatch({ type: "selectedCell", value: { ...demo, comparison: practice.view, availability: "ready" } });
      if (current.mapFeature || current.display === "table" || current.filterDemo) dispatch({ type: "setFilter", value: "all" });
      if (current.requiresExcluded) dispatch({ type: "setFilter", value: "conflict" });
      if (current.filterDemo) { setVisible(true); setOpacity(82); savedCamera.current = { center: practice.filterCenter, zoom: practice.filterZoom }; requestAnimationFrame(() => mapRef.current?.jumpTo(savedCamera.current)); }
      if (current.mapFeature) { dispatch({ type: "selectedCell", value: null }); setVisible(true); savedCamera.current = { center: [demo.longitude, demo.latitude], zoom: 11 }; requestAnimationFrame(() => mapRef.current?.jumpTo(savedCamera.current)); }
    }
    if (current.title === "Adjust cell opacity") setOpacity(82);
    if (current.title === "Change the basemap") setBasemap("light");
    if (current.title === "Explore the regional profile") setProfileMetric(0);
    if (current.filterDemo && state.filter === current.filterDemo) dispatch({ type: "setFilter", value: "all" });
    if (chapter === "overviewDetails") {
      setShowLanding(true); setShowDocs(false); setSummaryCell(null);
      setLandingTab(current.tab || "sources");
    }
    if (chapter === "workspace" || chapter === "maptools") {
      setShowLanding(false); setShowDocs(false); setSummaryCell(null);
      const display = current.needsRecord && !selectionReady && !demo ? "table" : current.display || "map";
      setDisplayMode(display);
      if (display === "table") setTableOpened(true);
      setPanelMode(current.panel === "selection" ? demo || selectionReady || (state.selectedCell && !current.needsRecord) ? "selected" : null : current.panel === "filters" ? window.matchMedia("(max-width:1100px)").matches ? "filters" : null : current.panel || null);
      if (current.legend) setLegendVisible(true);
      if (current.hideLegend) setLegendVisible(false);
      if (current.ensureVisible) setVisible(true);
      if (current.ensureHidden) setVisible(false);
      if (current.title === "Explore cells by keyboard") { setVisible(true); dispatch({ type: "setFilter", value: "all" }); if (demo) { savedCamera.current = { center: [demo.longitude, demo.latitude], zoom: 11 }; requestAnimationFrame(() => mapRef.current?.jumpTo(savedCamera.current)); } setGuideSession((value) => value + 1); }
    }
  };
  const practiceActive = tourStep !== null;
  useEffect(() => {
    if (!practiceActive) return;
    const controller = new AbortController();
    setPracticeStatus("loading"); practiceData.current = null;
    Promise.all(["vessel-sav", "fishing-nursery", "erosion-wetland"].map(async (name) => {
      const response = await fetch(new URL(`./data/${name}.results.json`, document.baseURI), { signal: controller.signal });
      if (!response.ok) throw new Error("Practice data unavailable");
      return response.json().then(rows=>validateResults(rows,integrationSchema));
    })).then(([vessels, fishing, erosion]) => {
      if (controller.signal.aborted) return;
      const cell = vessels.find((row) => row.h3_index === practice.cellId && Number(row.biv_class) === 1);
      if (!cell || !Object.entries(practice.filterCells).every(([filter, id]) => vessels.some((row) => row.h3_index === id && matchesFilter(row, filter))) || ![practice.cellId, practice.lookupId].every((id) => vessels.some((row) => row.h3_index === id) && fishing.some((row) => row.h3_index === id) && erosion.some((row) => row.h3_index === id))) throw new Error("Practice prerequisites changed");
      practiceData.current = { cell }; setPracticeStatus("ready");
    }).catch((error) => { if (error.name !== "AbortError" && !controller.signal.aborted) setPracticeStatus("error"); });
    return () => controller.abort();
  }, [practiceActive, practiceRetry]);
  useEffect(() => { if (practiceActive && practiceStatus === "ready") goGuideStep(guideChapter, tourStep); }, [practiceStatus]);
  const startTour = (event) => {
    practiceData.current = null;
    setPracticeStatus("loading");
    if (!tourSnapshot.current) {
      guideOpener.current = event?.currentTarget || document.activeElement;
      const map = mapRef.current;
      tourSnapshot.current = { tableMapArea: tableMapArea.current, state, visible, opacity, basemap, showLanding, showDocs, landingTab, profileMetric, displayMode, tableOpened, panelMode, legendVisible, summaryCell, summaryCategoryName, url: location.href, history: history.state, camera: map ? { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() } : savedCamera.current, panels: workspacePanels.current, reading: panelMemory.current, table: tableMemory.current, summaryCamera: summaryCamera.current, summaryLocation: summaryLocation.current, summaryReading: summaryReading.current, sourceProfileMetric, informationMode: lastInformationMode.current, scroll: window.scrollY };
      workspacePanels.current = { ...workspacePanels.current };
      panelMemory.current = new Map(panelMemory.current);
      tableMemory.current = new Map(tableMemory.current);
      summaryReading.current = new Map(summaryReading.current);
      setGuideSession((value) => value + 1);
    }
    goGuideStep(summaryCell ? "summary" : showLanding ? "overview" : "workspace", 0);
  };
  const endTour = () => {
    const saved = tourSnapshot.current;
    if (!saved) return;
    tourSnapshot.current = null;
    guideReturnFocus.current = saved;
    setTourStep(null);
    dispatch({ type: "restore", value: saved.state });
    setVisible(saved.visible); setOpacity(saved.opacity); setBasemap(saved.basemap);
    setShowLanding(saved.showLanding); setShowDocs(saved.showDocs); setLandingTab(saved.landingTab); setProfileMetric(saved.profileMetric);
    setDisplayMode(saved.displayMode); setTableOpened(saved.tableOpened); setPanelMode(saved.panelMode);
    setLegendVisible(saved.legendVisible); setSummaryCell(saved.summaryCell); setSummaryCategoryName(saved.summaryCategoryName);
    setTableTarget(null); setMapMessage("Guide closed. Your starting settings are restored.");
    workspacePanels.current = saved.panels; panelMemory.current = saved.reading; tableMemory.current = saved.table;
    savedCamera.current = saved.camera; tableMapArea.current = saved.tableMapArea; summaryCamera.current = saved.summaryCamera; summaryLocation.current = saved.summaryLocation; summaryReading.current = saved.summaryReading; setSourceProfileMetric(saved.sourceProfileMetric); lastInformationMode.current = saved.informationMode;
    history.replaceState(saved.history, "", saved.url);
    setGuideSession((value) => value + 1);
    requestAnimationFrame(() => {
      mapRef.current?.jumpTo(saved.camera);
      window.scrollTo(0, saved.scroll);
    });
  };
  const previousTourStep = () => { const steps = guideChapters[guideChapter].steps; let step = Math.max(0, tourStep - 1); while (step > 0 && (steps[step].review)) step--; goGuideStep(guideChapter, step); };
  const nextTourStep = (completed = false) => {
    const steps = guideChapters[guideChapter].steps;
    const nextStep = tourStep + (!completed && steps[tourStep].event && steps[tourStep + 1]?.review ? 2 : 1);
    if (nextStep < steps.length) goGuideStep(guideChapter, nextStep);
    else if (guideChapter === "overview") goGuideStep("workspace", guideChapters.workspace.steps.findIndex((item) => item.title === "Read the legend"));
    else if (guideChapter === "maptools") goGuideStep("overviewDetails", 0);
    else endTour();
  };
  const returnToOverview = () => {
    if (tourStep !== null) { goGuideStep("overviewDetails", 0); return; }
    const map = mapRef.current;
    workspaceReturn.current = { state, displayMode, panelMode, sourceProfileMetric, panels: { ...workspacePanels.current }, tableMapArea: tableMapArea.current, camera: map ? { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() } : savedCamera.current, url: location.href, history: history.state };
    setShowLanding(true);
  };
  const resumeViewer = (cell = state.selectedCell) => {
    landingCategoryContext.current = null;
    const saved = workspaceReturn.current;
    if (!saved) return;
    const selectedCell = overviewComparisonCell(cell && { cellId: cell.h3_index, longitude: cell.longitude ?? cell.mapPosition?.[0], latitude: cell.latitude ?? cell.mapPosition?.[1] });
    const changed = cell?.h3_index !== saved.state.selectedCell?.h3_index;
    const nextPanel = selectedCell ? changed ? "selected" : saved.panelMode : saved.panelMode === "selected" ? null : saved.panelMode;
    dispatch({ type: "restore", value: { ...saved.state, selectedCell } });
    setSelectionRetry(value => value + 1);
    setDisplayMode(saved.displayMode); setPanelMode(nextPanel); setSourceProfileMetric(saved.sourceProfileMetric);
    workspacePanels.current = { ...saved.panels };
    if (!selectedCell) for (const mode of ["map", "table"]) if (workspacePanels.current[mode] === "selected") workspacePanels.current[mode] = null;
    workspacePanels.current[saved.displayMode] = nextPanel;
    savedCamera.current = saved.camera; tableMapArea.current = saved.tableMapArea;
    history.replaceState(saved.history, "", saved.url);
    setTableTarget(null); setMapMessage("Returned to your saved viewer workspace with the current selection."); setShowDocs(false); setShowLanding(false);
  };
  const enterViewer = () => {
    if (tourStep !== null) { goGuideStep("workspace", 0); return; }
    if (landingCategoryContext.current) {
      const context = landingCategoryContext.current;
      if (context.camera) savedCamera.current = context.camera;
      dispatch({ type: "setFilter", value: "all" });
      setDisplayMode("map"); setTableTarget(null); setMapError(null);
      workspacePanels.current.map = state.selectedCell ? "selected" : window.matchMedia("(min-width:701px)").matches ? "sources" : null;
      setPanelMode(workspacePanels.current.map);
      categoryComparisonFocus.current = Boolean(state.selectedCell);
      hasEnteredViewer.current = true;
      landingCategoryContext.current = null;
    }
    if (!hasEnteredViewer.current) {
      if (window.matchMedia("(min-width:701px)").matches && !state.selectedCell) {
        workspacePanels.current.map = "sources";
        setPanelMode("sources");
      }
      hasEnteredViewer.current = true;
    }
    setShowDocs(false);
    setShowLanding(false);
  };

  const summaryViewSlug = new URLSearchParams(location.search).get("views");
  const summaryCategory = groups.find((group) => group.name === summaryCategoryName) || groups.find((group) => group.views.some((view) => view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-") === summaryViewSlug)) || groups.find((group) => group.views.includes(state.view)) || groups[0];

  const deselectLandingCell = () => {
    const cellId = state.selectedCell?.h3_index;
    for (const [id, saved] of categoryOverviewMemory.current) {
      if (saved.selected?.cellId === cellId) categoryOverviewMemory.current.set(id, { ...saved, selected: null, panel: "sources" });
    }
    const saved = workspaceReturn.current;
    if (saved?.state.selectedCell?.h3_index === cellId) workspaceReturn.current = { ...saved, state: { ...saved.state, selectedCell: null }, panelMode: saved.panelMode === "selected" ? null : saved.panelMode, panels: Object.fromEntries(Object.entries(saved.panels).map(([mode, panel]) => [mode, panel === "selected" ? null : panel])) };
    clearFeature();
    requestAnimationFrame(() => document.querySelector(".landing-cta")?.focus({ preventScroll: true }));
  };
  const openCategoryOverview = (id) => {
    categoryPickerFocus.current = false;
    categoryEntry.current = { scroll: window.scrollY, opener: document.activeElement.id, landing: showLanding };
    if (!showLanding) workspaceReturn.current = { state, displayMode, panelMode, sourceProfileMetric, panels: { ...workspacePanels.current }, tableMapArea: tableMapArea.current, camera: savedCamera.current, url: location.href, history: history.state };
    categorySeed.current = state.selectedCell;
    setCategoryOverview(id);
  };
  const closeCategoryOverview = ({ category, selected, camera, destination }) => {
    const cell = overviewComparisonCell(selected);
    setCategoryOverview(null);
    if (destination === "viewer") {
      resumeViewer(cell);
      requestAnimationFrame(() => document.getElementById("comparison-category-return")?.focus({ preventScroll: true }));
      return;
    }
    chooseView(overviewComparisonView(category, state.view, comparisonByCategory.current.get(category.id)));
    if (cell) {
      dispatch({ type: "selectedCell", value: cell });
      setSelectionRetry(value => value + 1);
    } else clearFeature();
    landingCategoryContext.current = { category: category.id, camera };
    setShowLanding(true);
    requestAnimationFrame(() => {
      window.scrollTo(0, categoryEntry.current?.landing ? categoryEntry.current.scroll : 0);
      document.getElementById("category-overview-entry")?.focus({ preventScroll: true });
    });
  };
  const openOverviewComparison = (view, cell, camera, presentation) => {
    tableMapArea.current = null;
    landingCategoryContext.current = null;
    chooseView(view);
    dispatch({ type: "selectedCell", value: overviewComparisonCell(cell) });
    dispatch({ type: "setFilter", value: "all" });
    setSelectionRetry(value => value + 1);
    if (camera) savedCamera.current = camera;
    setDisplayMode(presentation); setTableOpened(presentation === "table");
    setTableTarget(cell && presentation === "table" ? { cellId: cell.cellId } : null);
    workspacePanels.current[presentation] = cell ? "selected" : "sources";
    setPanelMode(workspacePanels.current[presentation]); setMapError(null);
    categoryComparisonFocus.current = presentation === "map";
    hasEnteredViewer.current = true;
    const url = new URL(location.href); url.searchParams.set("explore", "1"); url.searchParams.delete("cell");
    url.searchParams.set("views", view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-"));
    history.replaceState(history.state, "", url);
    setCategoryOverview(null); setShowLanding(false);
  };
  useLayoutEffect(() => {
    if (!categoryComparisonFocus.current || categoryOverview || showLanding || state.selectedCell?.availability === "loading") return;
    categoryComparisonFocus.current = false;
    const active = document.activeElement;
    if (active === document.body || active === document.querySelector("main h1")) requestAnimationFrame(() => (selectionSummary.current || selectionHeading.current || document.querySelector("main h1"))?.focus());
  }, [categoryOverview, showLanding, state.selectedCell?.availability]);

  const helpDialog = showHelp && <HelpPanel overview={showLanding} summary={Boolean(summaryCell)} onOpenSite={(section) => { if (!siteSection) siteOpener.current = helpOpener.current; setShowHelp(false); setSiteSection(section); }} onClose={closeHelp} onOpenMethods={() => setShowDocs(true)} onStartTour={() => { if (siteSection) helpOpener.current = siteOpener.current; setSiteSection(null); setShowHelp(false); startTour({ currentTarget: helpOpener.current }); }}/>;
  const methodsDialog = showDocs && <MethodsPanel sourceDetails={details} section={typeof showDocs === "string" ? showDocs : undefined} onClose={() => setShowDocs(false)} returnLabel={categoryOverview ? "Return to search & site information" : showHelp ? "Return to Help" : siteSection ? "Return to search & site information" : showLanding ? "Return to overview" : summaryCell ? "Return to cell comparison" : "Return to viewer"}/>;
  const siteDialog = siteSection && <SiteInformation section={siteSection} onOpen={openSite} onClose={closeSite} pairs={pairs} details={details} onHelp={openHelp} onMethods={() => setShowDocs(true)}/>;
  function restoreAboutFocus() {
    requestAnimationFrame(() => {
      mapRef.current?.resize();
      const saved = aboutReturn.current;
      if (saved?.opener?.isConnected) saved.opener.focus({ preventScroll: true });
      else document.querySelector('[data-comparison-workspace] main h1')?.focus({ preventScroll: true });
      if (saved) window.scrollTo(saved.scrollX, saved.scrollY);
    });
  }
  function openComparisonAbout(view, event) {
    const url = new URL(location.href);
    aboutReturn.current = { opener: event?.currentTarget || document.activeElement, scrollX: scrollX, scrollY: scrollY };
    const slug = view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-");
    url.searchParams.set("about", slug);
    history.pushState({ ...history.state, apnepAbout: true }, "", url);
    setAboutView(slug);
  }
  function closeComparisonAbout() {
    if (aboutReturn.current && history.state?.apnepAbout) history.back();
    else {
      const url = new URL(location.href); url.searchParams.delete("about");
      history.replaceState(history.state, "", url); setAboutView(null); restoreAboutFocus();
    }
  }
  const aboutPair = pairs.find(item => item.label.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-") === aboutView);
  const withAbout = (content) => <><div data-comparison-workspace hidden={Boolean(aboutView)} inert={aboutView ? true : undefined} style={{ height: "100%" }}>{content}</div>{aboutView && (aboutPair ? <ComparisonInformation logoUrl={logoUrl} pair={aboutPair} info={details[aboutPair.label]} onBack={closeComparisonAbout} returnLabel={summaryCell ? "Return to cell summary" : showLanding ? "Return to overview" : "Return to viewer"}/> : <main id="comparison-information-main" className="comparison-information"><div className="comparison-information-content"><h1>{loadingViewer ? "Loading comparison information…" : "Comparison not found"}</h1><button type="button" onClick={closeComparisonAbout}>Return to viewer</button></div></main>)}</>;
  if (loadError) return withAbout(<main id="main-content" className="viewer-load-error"><h1 id="viewer-error-title" tabIndex={-1}>Viewer could not start</h1><p role="alert">{loadError}</p><p>The comparison list and source descriptions are unavailable. Check your connection and try again. Your current page link is retained.</p><p role="status">{loadingViewer ? "Retrying viewer data…" : loadRetry > 0 ? "Viewer data is still unavailable. You can retry or email the project contact for assistance." : ""}</p><button ref={viewerRetryButton} type="button" aria-disabled={loadingViewer ? "true" : undefined} onClick={() => { if (loadingViewer) return; setLoadingViewer(true); setLoadRetry((value) => value + 1); }}>Retry loading viewer</button><p>Project contact: {projectContact.name}, {projectContact.institution} — <a href={`mailto:${projectContact.email}`} aria-label={`Email ${projectContact.name} at ${projectContact.email} for assistance (opens your email app)`}>{projectContact.email}</a></p></main>);
  if (categoryOverview) return withAbout(<CategoryOverview pickerFocus={categoryPickerFocus} logoUrl={logoUrl} comparisonDetails={details} key={categoryOverview} category={overviewCategories.find(item => item.id === categoryOverview)} comparisonPairs={pairs} onMethods={() => setShowDocs(true)} methodsDialog={methodsDialog} memory={categoryOverviewMemory} initialCell={categorySeed.current} onCategoryChange={(id, selected) => { categoryPickerFocus.current = true; categorySeed.current = overviewComparisonCell(selected); setCategoryOverview(id); }} onBack={closeCategoryOverview} canReturnToViewer={hasEnteredViewer.current && Boolean(workspaceReturn.current)} onOpenComparison={openOverviewComparison}/>);
  if (showLanding) return withAbout(<><LandingScreen selectedCell={state.selectedCell} onDeselectCell={deselectLandingCell} categoryHistory={categoryOverviewMemory.current} onOpenCategory={openCategoryOverview} practiceStatus={practiceStatus} onRetryPractice={() => setPracticeRetry((value) => value + 1)} practiceCell={practiceData.current?.cell} profileMetric={profileMetric} setProfileMetric={setProfileMetric} tab={landingTab} setTab={setLandingTab} view={state.view} info={info} regionPath={details.__apnepRegionPath} error={loadError} onOpenDocs={() => setShowDocs(true)} onOpenAbout={(event) => openComparisonAbout(state.view, event)} onHelp={openHelp} onSearch={(event) => openSite("search", event)} onOpenSite={openSite} onChooseView={chooseView} onEnter={enterViewer} pairDetails={details} onResume={() => resumeViewer()} canResume={hasEnteredViewer.current && Boolean(workspaceReturn.current)} tourStep={tourStep} guideChapter={guideChapter} onEndTour={endTour} onPreviousTourStep={previousTourStep} onNextTourStep={nextTourStep} onGuideChapter={(chapter) => goGuideStep(chapter, 0)} mapRef={mapRef}/>{siteDialog}{helpDialog}{methodsDialog}</>);

  const showCellOnMap = (cell, event) => {
    const keyboard = event?.detail === 0;
    if (!cell) return;
    const keepDetailsPosition = panelMode === "selected" && state.selectedCell?.h3_index === cell.h3_index;
    setTableTarget(null);
    workspacePanels.current[displayMode] = panelMode;
    workspacePanels.current.map = "selected";
    setDisplayMode("map");
    setPanelMode("selected");
    if (!keepDetailsPosition) selectFeature(cell);
    requestAnimationFrame(() => {
      const map = mapRef.current;
      if (!map) return;
      map.resize();
      const viewport = map.getContainer().getBoundingClientRect();
      const card = selectionHeading.current?.closest(".floating-panel")?.getBoundingClientRect();
      const overlapWidth = card ? Math.max(0, Math.min(viewport.right, card.right) - Math.max(viewport.left, card.left)) : 0;
      const bottomSheet = overlapWidth > viewport.width * .6;
      const offset = !card ? [0, 0] : bottomSheet
        ? [0, -Math.max(0, Math.min(viewport.height - 40, viewport.bottom - card.top)) / 2]
        : [overlapWidth * (card.left < viewport.left ? 1 : -1) / 2, 0];
      const center = cell.longitude != null ? [cell.longitude, cell.latitude] : cell.mapPosition;
      if (center) map.easeTo({ center, zoom: 10, offset, duration: 0 });
      panelOpener.current = map.getCanvas();
      if (keyboard) map.getCanvas().focus({ preventScroll: true });
      else if (!keepDetailsPosition) (selectionSummary.current || selectionHeading.current)?.focus();
      setMapMessage("Selected cell located on the map. Its details are open.");
    });
  };
  const viewCellInTable = () => {
    if (!state.selectedCell) return;
    if (displayMode === "map") captureTableMapArea();
    workspacePanels.current[displayMode] = panelMode;
    workspacePanels.current.table = null;
    setPanelMode(null);
    setDisplayMode("table");
    setTableOpened(true);
    setTableTarget({ cellId: state.selectedCell.h3_index });
    setMapMessage("Opening the data table and locating the selected cell.");
  };
  const openPanel = (mode) => {
    panelOpener.current = document.activeElement;
    const opening = panelMode !== mode;
    workspacePanels.current[displayMode] = opening ? mode : null;
    setPanelMode(opening ? mode : null);
    if (opening) requestAnimationFrame(() => {
      document.getElementById(["selected", "sources"].includes(mode) ? `information-tab-${mode}` : "floating-heading")?.focus({ preventScroll: ["selected", "sources"].includes(mode) });
    });
  };
  const closePanel = (event) => {
    const opener = panelMode === "sources" ? document.querySelector(".sources-trigger") : panelOpener.current;
    panelCloseFocus.current = { information: informationOpen, opener: !informationOpen || event?.key === "Escape" ? opener : null };
    workspacePanels.current[displayMode] = null;
    setPanelMode(null);
    if (panelMode === "selected") setMapMessage("Details closed. The cell remains selected.");
  };
  const filterOptions = (name) => <fieldset className="filter-chips"><legend className="sr-only">Filter by</legend>{[["all", "All cells"], ["pressure", "High pressure"], ["resource", "High resources"], ["conflict", "High overlap"]].map(([value, label]) => <label data-guide-target={`filter-${value}`} key={value} className={`filter-chip ${value} ${state.filter === value ? "chosen" : ""}`}><input type="radio" name={name} value={value} checked={state.filter === value} onChange={() => changeFilter(value)}/><span className="filter-dot" aria-hidden="true"/><span>{label}</span></label>)}</fieldset>;
  const openSummary = (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) return;
    const url = new URL(link.href);
    const cellId = url.searchParams.get("cell");
    if (url.origin !== location.origin || url.pathname !== location.pathname || !cellId) return;
    event.preventDefault();
    summaryOpener.current = link;
    if (tourStep !== null) { history.replaceState(history.state, "", url); setGuideChapter("summary"); setTourStep(0); }
    else history.pushState({ apnepSummary: true }, "", url);
    summaryCamera.current = null; summaryLocation.current = null;
    setSummaryCategoryName(null);
    setSummaryCell(cellId);
  };
  return withAbout(<div className={`map-first-app ${summaryCell ? "summary-open" : ""}`} onClick={openSummary} onKeyDown={(event) => { if (event.key === "Escape" && panelMode && !summaryCell && !showHelp && !showDocs && !siteSection) { event.stopPropagation(); closePanel(event); } }}>
    <header className="map-first-header" hidden={Boolean(summaryCell)}><div className="brand-identity"><img src={logoUrl} alt="Albemarle-Pamlico National Estuary Partnership"/><strong>SOUND Plan</strong></div><ComparisonSelect value={state.view} onChange={chooseView} details={details} categoryHint/><div className="brand-actions"><div className="category-overview-entry"><button id="comparison-category-return" type="button" aria-label="Category overview" title="Explore high indicators across the selected category" disabled={!state.view||tourStep!==null} onClick={()=>openCategoryOverview(overviewCategories.find(item=>item.views.includes(state.view)).id)}><NavigationIcon kind="map"/><span className="category-overview-full">Category overview</span><span className="category-overview-short">Overview</span></button></div><button className="header-utility" type="button" onClick={returnToOverview}><NavigationIcon kind="home"/><span>Home</span></button><SearchButton onClick={(event) => openSite("search", event)}/><button className="header-utility" type="button" onClick={openHelp}><HelpIcon/><span>Help</span></button></div>
      <div className="comparison-toolbar"><div className="presentation-tabs" data-guide-target="presentations" role="tablist" aria-label="Comparison presentation" onKeyDown={tabKeys}>{[["map", "Map"], ["table", "Data table"]].map(([mode, label]) => <button key={mode} type="button" role="tab" data-guide-target={mode === "table" ? "table-tab" : "map-tab"} id={`presentation-${mode}`} aria-controls={`panel-${mode}`} aria-selected={displayMode === mode} tabIndex={displayMode === mode ? 0 : -1} onClick={() => changeDisplay(mode)}><NavigationIcon kind={mode === "map" ? "map" : "table"}/><span>{label}</span></button>)}</div><div className="inline-filters" data-guide-target="filters"><span className="filter-label" aria-hidden="true">Filter by</span>{filterOptions("toolbar-filter")}</div><div className="toolbar-actions"><button className="filter-menu-trigger" data-guide-target="filter-menu" type="button" aria-expanded={panelMode === "filters"} onClick={() => openPanel("filters")}>Filter: {({ all: "All cells", pressure: "High pressure", resource: "High resources", conflict: "High overlap" })[state.filter]}</button><div data-guide-target="selection-status" className={`selection-toolbar ${selectionExcluded ? "is-excluded" : ""}`}><button hidden={informationOpen} className="selected-cell-trigger" data-guide-target="cell-details" aria-label={state.selectedCell ? `Cell details: 1 cell selected${selectionExcluded ? "; hidden by filter" : ""}` : "Cell details"} title={selectionExcluded ? "Selected cell hidden by filter; open details" : "Cell details"} disabled={!state.selectedCell} type="button" aria-expanded={panelMode === "selected"} onClick={() => openPanel("selected")}><NavigationIcon kind="details"/><span className="selection-label">Cell details</span>{selectionExcluded && !informationOpen && <span className="selection-filter-status">Hidden by filter</span>}</button>{informationOpen && state.selectedCell && <span className="selection-status-text">1 cell selected{selectionExcluded && <span className="selection-filter-status">Hidden by filter</span>}</span>}{state.selectedCell && <button data-guide-target="deselect-cell" className="toolbar-clear-selection" type="button" aria-label="Deselect cell" title="Deselect cell" onClick={clearSelection}>Deselect</button>}</div><button hidden={informationOpen} type="button" className="sources-trigger" data-guide-target="sources-toggle" aria-label="Sources & info" title="Sources & info" aria-expanded={panelMode === "sources"} onClick={() => openPanel("sources")}><NavigationIcon kind="sources"/><span>Sources &amp; info</span></button></div></div>
      {mapError && displayMode === "map" && <div className="map-error" role="status"><p>{mapError.message}</p><button type="button" onClick={() => { const map = mapRef.current; if (map) { map.setStyle(map.getStyle(), { diff: false }); map.getCanvas().focus({ preventScroll: true }); } setMapMessage("Retrying map tiles."); }}>Retry map tiles</button></div>}
    </header>
    <main className="map-first-main" id={summaryCell ? "comparison-content" : "main-content"} hidden={Boolean(summaryCell)} tabIndex={-1}>
      <h1 className="sr-only" tabIndex={-1}>{state.view ? <ComparisonName name={state.view}/> : "Conflict viewer"}</h1>
      {!summaryCell && pair && <WorkspaceSkipLinks table={displayMode === "table"} informationOpen={informationOpen}/>}
      <p className="sr-only" role="status">{mapMessage}</p>
      <p className="sr-only" role="status" aria-atomic="true">{selectionExcluded ? "Selected cell hidden by the current filter. Your selection is retained. Choose Show all cells in selected-cell details to include it." : ""}</p>
      <p className="sr-only" id="map-description">{spokenComparisonName(state.view)}. {info?.dataNote}  Hexagons show pressure and resource overlap across the Albemarle–Pamlico region. Select a colored cell to inspect it. When the map has keyboard focus, arrow keys pan, + / − zoom, and Tab leaves. For keyboard cell selection, use Data table. The diamond legend describes all nine overlap classes on hover, focus, or tap. Sources &amp; info explains the measures and classification.</p>
      <div className="map-first-workspace" data-mode={displayMode} data-information-open={informationOpen}>
        <section className="view-panel workspace-map" id="panel-map" role="tabpanel" aria-labelledby="presentation-map" hidden={displayMode !== "map"} tabIndex={-1}>
          <div className="map-viewport" data-guide-target="map-area"><MapView measurementInfo={info} ref={mapRef} initialView={savedCamera.current} onMove={(map) => { savedCamera.current = { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }; }} cellExplorer={displayMode === "map" && !summaryCell} pair={pair} filter={state.filter} selectedCell={state.selectedCell} onSelect={selectFeature} onEmptyClick={() => { if (state.selectedCell) { setPanelMode(null); setMapMessage("Details closed. The cell remains selected; use Cell details to reopen its details or Deselect to remove it."); } }} onError={setMapError} basemap={basemap} visible={visible} opacity={opacity}/></div>
          <div className="map-controls" role="group" aria-label="Map controls"><div className="map-tools"><button type="button" data-guide-target="legend-toggle" aria-label={legendShown ? "Hide legend" : "Show legend"} aria-pressed={legendShown} onClick={() => { if ((compactLayout && informationOpen) || ["places", "display", "filters"].includes(panelMode)) { closePanel(); setLegendVisible(true); } else setLegendVisible((current) => !current); }} title="Legend"><LegendIcon/></button><button type="button" data-guide-target="places-toggle" aria-label="Browse places" aria-expanded={panelMode === "places"} onClick={() => openPanel("places")} title="Places"><MapPinIcon/></button><button type="button" data-guide-target="display-toggle" aria-label="Map display" aria-expanded={panelMode === "display"} onClick={() => openPanel("display")} title="Map display"><LayersIcon/></button></div>
          <div className="map-zoom" data-guide-target="map-zoom"><button type="button" data-guide-target="map-zoom-in" aria-label="Zoom in" title="Zoom in" onClick={() => mapRef.current?.zoomIn()}>+</button><button type="button" data-guide-target="map-zoom-out" aria-label="Zoom out" title="Zoom out" onClick={() => mapRef.current?.zoomOut()}>−</button><button type="button" data-guide-target="map-reset" aria-label="Reset extent" title="Reset extent" onClick={() => mapRef.current?.jumpTo(homeView)}><ResetViewIcon/></button></div></div>
          {legendShown && <div data-guide-target="legend" className={`map-legend-anchor ${panelMode ? "with-panel" : ""}`}><MapLegend info={info} selectedCell={state.selectedCell}/></div>}
        </section>
        <section className="view-panel table-panel" id="panel-table" role="tabpanel" aria-labelledby="presentation-table" hidden={displayMode !== "table"} tabIndex={0} onChangeCapture={(event) => { if (panelMode === "selected" && event.target.closest(".table-controls")) { workspacePanels.current.table = null; setPanelMode(null); } }}>{tableOpened && !pair && <p role="status">Loading comparison data…</p>}{tableOpened && pair && <ResultsPanel mapArea={tableMapArea.current} onDeselect={clearSelection} onShowAll={showAllCells} practiceCellId={tourStep !== null && practiceStatus === "ready" ? practice.cellId : null} memory={tableMemory} key={`${guideSession}:${state.view}`} pair={pair} info={info} filter={state.filter} selectedCell={state.selectedCell} onSelect={(cell) => selectFeature(cell, true)} onShowMap={showCellOnMap} places={places} active={displayMode === "table"} targetCell={tableTarget} onTargetHandled={completeTableTarget}/>}</section>
        {(dockedLayout || !informationOpen) && <button className="information-edge-toggle" type="button" data-guide-target={informationOpen ? panelMode === "selected" ? "close-details" : "close-sources" : "expand-information"} aria-label={informationOpen ? "Hide panel" : lastInformationMode.current === "selected" ? "Show cell details" : "Show sources & info"} aria-expanded={informationOpen} aria-controls={informationOpen ? "information-content" : undefined} title={informationOpen ? "Hide panel; keep selection" : lastInformationMode.current === "selected" ? "Show cell details" : "Show sources & info"} onClick={() => { if (informationOpen) closePanel(); else { openPanel(lastInformationMode.current); requestAnimationFrame(() => document.querySelector(".information-edge-toggle")?.focus()); } }}><NavigationIcon kind="collapse"/></button>}
        {panelMode && <aside data-guide-target={panelMode === "sources" ? "sources" : panelMode === "filters" ? "filters" : panelMode === "selected" ? "selected-panel" : panelMode === "display" ? "display-panel" : undefined} className={`floating-panel ${informationOpen ? "information-panel" : ""} ${panelMode === "selected" ? "selection-panel" : ""} ${panelMode === "sources" ? "sources-panel" : ""}`} aria-labelledby={panelMode === "selected" ? "selection-heading" : "floating-heading"}><div data-guide-target={panelMode === "selected" ? "selection" : undefined} className="floating-panel-header"><h2 className={informationOpen ? "sr-only" : undefined} id={panelMode === "selected" ? "selection-heading" : "floating-heading"} tabIndex={-1}>{({ selected: "Selected cell", sources: "Sources & info", places: "Places", display: "Map display", filters: "Filter cells" })[panelMode]}</h2>{informationOpen && <div className="information-tabs" role="tablist" aria-label="Cell and source information" onKeyDown={tabKeys}>{[["sources", "Sources & info"], ["selected", "Cell details"]].map(([mode, label]) => <button key={mode} type="button" role="tab" aria-label={label} id={`information-tab-${mode}`} ref={mode === "selected" ? selectionHeading : undefined} aria-controls="information-content" aria-selected={panelMode === mode} tabIndex={panelMode === mode ? 0 : -1} onClick={() => { workspacePanels.current[displayMode] = mode; setPanelMode(mode); }}>{mode === "sources" ? "Sources" : label}</button>)}</div>}{(!informationOpen || !dockedLayout) && <button type="button" data-guide-target={panelMode === "selected" ? "close-details" : panelMode === "sources" ? "close-sources" : undefined} className="close-floating" aria-label={informationOpen ? "Hide panel" : "Close panel"} title={informationOpen ? "Hide panel; keep selection" : "Close panel"} onClick={closePanel}>{informationOpen ? <><NavigationIcon kind="collapse"/><span>Hide panel</span></> : "×"}</button>}</div>{panelMode === "selected" && selectionExcluded && <div data-guide-target="selection-notice" className="selection-notice selection-filter-notice"><div className="selection-notice-heading"><span aria-hidden="true">ⓘ</span><strong>Selected cell hidden by filter</strong></div><p>Your selection is outside the current filter. It remains selected.</p><button data-guide-target="show-all-selection" type="button" onClick={showAllCells}>Show all cells</button></div>}{panelMode === "selected" && state.selectedCell?.availability === "missing" && <MissingSelectionNotice cell={state.selectedCell} comparison={state.view} onDeselect={clearSelection}/>}<ReadingPanel role={informationOpen ? "tabpanel" : undefined} id={informationOpen ? "information-content" : undefined} aria-labelledby={informationOpen ? `information-tab-${panelMode}` : undefined} ready={panelMode !== "selected" || !["loading", "error"].includes(state.selectedCell?.availability)} key={`${guideSession}:${state.view}:${panelMode}:${panelMode === "selected" ? state.selectedCell?.h3_index : ""}`} memory={panelMemory} memoryKey={`${state.view}:${panelMode}:${panelMode === "selected" ? state.selectedCell?.h3_index : ""}`}>
          {panelMode === "selected" && !state.selectedCell && <div className="selection-empty"><h3>No cell selected</h3><p>Select a colored cell on the map, or use View details in the Data table to inspect its values.</p></div>}
          {panelMode === "selected" && state.selectedCell && <>{state.selectedCell.availability === "loading" ? <p>Loading selected cell for <ComparisonName name={state.view}/>…</p> : state.selectedCell.availability === "error" ? <div><p role="alert">This cell’s values could not be loaded. Its location is retained.</p><button type="button" onClick={() => { dispatch({ type: "selectedCell", value: { ...state.selectedCell, availability: "loading" } }); setSelectionRetry((value) => value + 1); selectionHeading.current?.focus(); }}>Retry selected cell</button></div> : state.selectedCell.availability === "missing" ? null : <PopupDetails cell={state.selectedCell} pair={pair} info={info} headingRef={selectionSummary} onOpenAbout={(event) => openComparisonAbout(state.view, event)}/>}
          <div className="selection-actions">{selectionReady && <><div className="selection-navigation" role="group" aria-label="Locate selected cell"><button type="button" onClick={(event) => showCellOnMap(state.selectedCell, event)}><NavigationIcon kind="locate"/><span>Show on map</span></button><button type="button" onClick={viewCellInTable}><NavigationIcon kind="table"/><span>{displayMode === "table" ? "Return to row" : "View in table"}</span></button></div><a className="compare-cell-link" data-guide-target="compare-cell" href={cellSummaryHref(state.selectedCell.h3_index, state.view)}>Compare this cell across views</a></>}<div className="selection-footer"><small>Closing details keeps your selection. Use Deselect in the toolbar to remove it.</small></div></div></>}
          {panelMode === "sources" && <>{info && <InfoPanel onOpenAbout={(event) => openComparisonAbout(state.view, event)} onOpenMethods={(section) => setShowDocs(section)} profileMetric={sourceProfileMetric} setProfileMetric={setSourceProfileMetric} key={state.view} info={info} regionPath={details.__apnepRegionPath}/>}</>}
          {panelMode === "places" && <div className="place-list" data-guide-target="places-list">{Object.keys(places).map((name) => <button type="button" data-guide-target={name === "Washington" ? "practice-place" : undefined} key={name} onClick={() => { mapRef.current?.jumpTo({ center: places[name], zoom: 10 }); setMapMessage(`Map centered on ${name}. Table scope is unchanged.`); closePanel(); }}><MapPinIcon/>{name}</button>)}</div>}
          {panelMode === "display" && <div className="map-settings"><label><input data-guide-target="cell-visibility" type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)}/> Show comparison cells</label><label htmlFor="opacity">Cell opacity: {opacity}%</label><input data-guide-target="cell-opacity" id="opacity" type="range" min="20" max="100" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))}/><div className="comparison-select map-basemap-picker"><div className="picker-field"><label htmlFor="basemap-choice">Basemap</label><select id="basemap-choice" data-guide-target="basemap" value={basemap} onChange={(event) => setBasemap(event.target.value)}><option value="light">Light gray</option><option value="streets">OpenStreetMap streets</option><option value="dark">Dark gray</option></select></div></div></div>}
          {panelMode === "filters" && <><p className="panel-intro">Applies to both map and data table.</p>{filterOptions("panel-filter")}</>}
        </ReadingPanel></aside>}


      </div>
    </main>
    {summaryCell && <CellSummary onOpenAbout={openComparisonAbout} tourActive={tourStep !== null} readingMemory={summaryReading} practiceLookupId={tourStep !== null && guideChapters[guideChapter].steps[tourStep].title === "Look up another cell" ? practice.lookupId : null} key={guideSession} cameraMemory={summaryCamera} locationMemory={summaryLocation} onStartTour={openHelp} onSearch={(event) => openSite("search", event)} cellId={summaryCell} category={summaryCategory.name} categories={groups} onCategoryChange={(name) => { const group = groups.find((item) => item.name === name); if (!group || (tourStep !== null && guideChapters[guideChapter].steps[tourStep].expectedSelect && name !== guideChapters[guideChapter].steps[tourStep].expectedSelect)) return; const url = new URL(location.href); url.searchParams.set("views", group.views[0].toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-")); history.replaceState(history.state, "", url); setSummaryCategoryName(name); }} views={summaryCategory.views} pairs={pairs} details={details} onCellChange={(cellId) => { if (tourStep !== null && guideChapters[guideChapter].steps[tourStep].expectedCell && cellId !== guideChapters[guideChapter].steps[tourStep].expectedCell) return; const url = new URL(location.href); url.searchParams.set("cell", cellId); history.replaceState(history.state, "", url); setSummaryCell(cellId); }} onBack={(event) => { if (tourStep !== null && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); const url = new URL(location.href); url.searchParams.delete("cell"); history.replaceState(history.state, "", url); goGuideStep("workspace", guideChapters.workspace.steps.findIndex((step) => step.title === "Reopen cell details")); return; } if (history.state?.apnepSummary && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); workspacePanels.current[displayMode] = panelMode; setPanelMode(workspacePanels.current.map === "selected" && !state.selectedCell ? null : workspacePanels.current.map); setDisplayMode("map"); setTableTarget(null); summaryOpener.current = document.getElementById("presentation-map"); history.back(); } }}/> }
    {siteDialog}{helpDialog}{methodsDialog}
    {tourStep !== null && <TourGuide practiceStatus={practiceStatus} onRetry={() => setPracticeRetry((value) => value + 1)} practiceCell={practiceData.current?.cell} mapRef={mapRef} chapter={guideChapter} step={tourStep} onEnd={endTour} onPrevious={previousTourStep} onNext={nextTourStep} onChapter={(chapter) => goGuideStep(chapter, 0)}/>}
  </div>);
}

const previewRoot = import.meta.hot?.data.root || createRoot(document.getElementById("root"));
if (import.meta.hot) import.meta.hot.data.root = previewRoot;
previewRoot.render(<><a className="skip-link" href="#main-content">Skip to main content</a><div className="preview-stage"><Viewer/></div></>);

