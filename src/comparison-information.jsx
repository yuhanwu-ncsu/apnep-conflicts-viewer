import { SourceCredit } from "./source-credit.jsx";
import { ComparisonName } from "./comparison-name.jsx";
import React, { useEffect, useRef } from "react";
import { colors } from "./map-view.jsx";
import { axisStatusText } from "./axis-status.js";
import { sourceOverviewText } from "./source-overview.js";
import { NavigationIcon } from "./navigation-icons.jsx";
import "./comparison-information.css";

const displayBound = (value) => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumSignificantDigits: 5 }) : 'Not supplied';
const axes = ["pressure", "resource"];
const cleanDescription = (description = "") => description.replace(/\s*↗(?:\s*·\s*↗)?\s*$/, "");
export function ComparisonInformation({ pair, info, logoUrl, onBack, returnLabel = "Return to viewer" }) {
  const heading = useRef(null);
  const title = pair.label;
  useEffect(() => { heading.current?.focus(); }, [pair.label]);

  return <main id="comparison-information-main" className="comparison-information" aria-labelledby="comparison-information-title">
    <header className="landing-header comparison-information-header">
      <div className="landing-brand">{logoUrl && <img src={logoUrl} alt="Albemarle-Pamlico National Estuary Partnership"/>}<span><strong>SOUND Plan</strong><small>APNEP Data Inventory Conflicts Viewer</small></span></div>
      <button type="button" className="summary-back" onClick={onBack}><NavigationIcon kind="collapse"/><span>{returnLabel}</span></button>
    </header>
    <div className="comparison-information-scroll" role="region" aria-label="Comparison information content" tabIndex={0}>
    <div className="comparison-information-layout">
      <div className="comparison-information-content">
      <div className="landing-hero comparison-information-hero"><div className="landing-intro">
        <p className="landing-eyebrow">About this comparison</p>
        <h1 id="comparison-information-title" ref={heading} tabIndex={-1}><ComparisonName name={title}/></h1>
      </div></div>
      {!info ? <p role="status">Comparison information is loading. You can return to your workspace while you wait.</p> : <>
        <section className="landing-guide" aria-labelledby="comparison-information-shows">
          <h2 id="comparison-information-shows" tabIndex={-1}>What this comparison shows</h2>
          <div className="comparison-information-columns">{axes.map((axis) => {
            const source = info.source?.[axis];
            return source ? <div key={axis} className={`landing-source-card ${axis}`} data-tone={axis}><span className="landing-card-label">{axis === "pressure" ? "Pressure" : "Resources"}</span><h3>{source.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}</h3><p>{cleanDescription(sourceOverviewText(source))}</p></div> : null;
          })}</div>
          <div className="comparison-information-interpretation">
            <h3>How to read the overlap</h3>
            <figure className="comparison-overlap-example">
              <div className="comparison-overlap-matrix" aria-hidden="true">{["HH", "MH", "LH", "HM", "MM", "LM", "HL", "ML", "LL"].map(key => <i key={key} data-example={key === "HH"} style={{ backgroundColor: colors[key] }}/>)}</div>
              <figcaption><strong>High–High class example</strong><div className="comparison-overlap-axes">{axes.map(axis => <span key={axis}><b>{info.source?.[axis]?.label?.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "") || (axis === "pressure" ? "Pressure" : "Resources")}:</b> High</span>)}</div>{info.interpretation && <p>{info.interpretation}</p>}<p className="comparison-overlap-boundaries">Each measure uses its own class boundaries, listed below.</p></figcaption>
            </figure>
          </div>
        </section>
        <section className="landing-guide" aria-labelledby="comparison-information-sources">
          <h2 id="comparison-information-sources" tabIndex={-1}>Sources and dates</h2>
          <div className="comparison-information-columns">{axes.map((axis) => {
            const source = info.source?.[axis];
            return source ? <div key={axis} data-tone={axis}>
              <h3>{source.label}</h3><p>{cleanDescription(source.description)}</p><div className="dataset-source-footer"><SourceCredit credit={source.sourceCredit} note={source.sourceCreditNote}/>
              <ul className="comparison-information-links">{(source.links || []).map((link, index) => <li key={`${link.url}-${index}`}><a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} for ${source.label} (opens in a new tab)`}>{link.label}<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></a></li>)}</ul></div>
              {(source.editionNote || source.referenceNote || source.referenceLinks?.length > 0) && <details className="source-provenance">
                <summary>Source provenance: {source.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}</summary>
                {source.editionNote && <p className="source-edition-note">{source.editionNote}</p>}
                {source.referenceNote?.split("\n\n").map((paragraph, index) => <p className="source-reference-note" key={index}>{paragraph}</p>)}
                {source.referenceLinks?.length > 0 && <ul className="comparison-information-links comparison-reference-links">{source.referenceLinks.map((link, index) => <li key={`${link.url}-${index}`}><a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} for ${source.label} (opens in a new tab)`}>{link.label}<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></a></li>)}</ul>}
              </details>}
            </div> : null;
          })}</div>
        </section>
        <section className="landing-guide" aria-labelledby="comparison-information-calculation">
          <h2 id="comparison-information-calculation" tabIndex={-1}>How values are calculated</h2>
          <div className="comparison-information-columns">{axes.map((axis) => {
            const source = info.source?.[axis];
            return source ? <div key={axis} data-tone={axis}>
              <h3>{source.label}</h3><p>{cleanDescription(source.methodology || source.valueDescription || source.description)}</p>
              {source.regeneratedMeasure&&<p>{source.regeneratedMeasure}</p>}{source.regeneratedSupport&&<p>{source.regeneratedSupport}</p>}
              <dl className="comparison-information-values">
                <div><dt>Unit</dt><dd>{info[`${axis}Unit`] || "Not specified"}</dd></div>
                <div><dt>Low to Medium boundary</dt><dd>{displayBound(info.breaks?.[`${axis}_break_low`])}</dd></div>
                <div><dt>Medium to High boundary</dt><dd>{displayBound(info.breaks?.[`${axis}_break_high`])}</dd></div>
                <div><dt>Maximum supported value</dt><dd>{displayBound(info.max?.[axis])}</dd></div>
              </dl>
            </div> : null;
          })}</div>
          <p>Class boundaries use each measure's unit. Low, Medium and High describe relative levels within this comparison. Boundary labels are rounded; calculations use the full values.</p>
        </section>
        <section className="landing-guide" aria-labelledby="comparison-information-limitations">
          <h2 id="comparison-information-limitations" tabIndex={-1}>Missing data and limitations</h2>
          <p>A cell can remain visible when one measure is zero or missing, allowing you to inspect the other measure. For some indicators, missing values share the Low display color. The value and status in cell details distinguish them from measured low values or zeros.</p>
          {info.dataNote && <p>{info.dataNote}</p>}
          {axes.map((axis) => {
            const source = info.source?.[axis];
            return source?.zeroStatus ? <div key={axis}><h3>{source.label}</h3><p>{axisStatusText({ [axis]: 0 }, info, axis)}</p></div> : null;
          })}
        </section>
      </>}
      </div>
    </div>
    </div>
  </main>;
}
