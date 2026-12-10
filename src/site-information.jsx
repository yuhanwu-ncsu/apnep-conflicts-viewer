import { ComparisonName } from "./comparison-name.jsx";
import React, { useEffect, useRef, useState } from "react";
import { comparisonSearchHref, searchSite } from "./site-content.js";
import { projectContact } from "./project-contact.js";

export function SearchButton({ onClick }) {
  return <button className="site-search-trigger" type="button" aria-haspopup="dialog" onClick={onClick}><svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>Search</span></button>;
}

export function SiteLinks({ onOpen }) {
  return <nav className="site-links" aria-label="Accessibility and site information">
    <button type="button" aria-haspopup="dialog" onClick={(event) => onOpen("accessibility", event)}>Accessibility</button>
    <button type="button" aria-haspopup="dialog" onClick={(event) => onOpen("privacy", event)}>Privacy</button>
    <button type="button" aria-haspopup="dialog" onClick={(event) => onOpen("terms", event)}>Terms &amp; use</button>
    <a href={`mailto:${projectContact.email}`} aria-label={`Contact us: email ${projectContact.name} at ${projectContact.email} (opens your email app)`}>Contact us</a>
  </nav>;
}

export function SiteInformation({ section, onOpen, onClose, pairs, details, onHelp, onMethods }) {
  const dialog = useRef(null), search = useRef(null), heading = useRef(null);
  const [query, setQuery] = useState("");
  const results = searchSite(pairs, details, query);
  const titles = { search: "Search the viewer", accessibility: "Accessibility & assistance", privacy: "Privacy & data use", terms: "Terms & use" };
  function focusSection() {
    (section === "search" ? search.current : heading.current)?.focus({ preventScroll: true });
    dialog.current.querySelector(".help-content").scrollTop = 0;
  }
  function openSection(next, event) {
    if (next === section) focusSection();
    else onOpen(next, event);
  }
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(focusSection, [section]);
  return <dialog ref={dialog} className="viewer-help site-information" aria-labelledby="site-information-title" onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); } }} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <header><div><p className="help-context">SOUND Plan</p><h2 id="site-information-title" ref={heading} tabIndex={-1}>{titles[section]}</h2></div><button type="button" aria-label={section === "search" ? "Close search" : "Close site information"} onClick={onClose}>×</button></header>
    <div className="help-content">
      {section === "search" ? <>
        <form role="search" onSubmit={(event) => event.preventDefault()}><label htmlFor="site-search">Search site content</label><input ref={search} id="site-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-describedby="site-search-help" autoComplete="off"/><p id="site-search-help">Search comparisons, dataset descriptions and guidance topics. Use the Data table or cell summary to look up a grid cell ID.</p></form>
        <p role="status" aria-atomic="true">{query.trim() ? `${results.length} ${results.length === 1 ? "result" : "results"}` : "Enter a name or topic to begin."}</p>
        {!pairs.length && <p>Comparison descriptions are loading. Guidance topics are available now.</p>}
        {query.trim() && !results.length && <p>Try a dataset name such as “fishing”, or a topic such as “keyboard”, “class breaks” or “privacy”.</p>}
        <ul className="site-search-results">{results.map((entry) => <li key={`${entry.kind}:${entry.title}`}><h3>{entry.kind === "comparison" ? <a href={comparisonSearchHref(entry.view)}><ComparisonName name={entry.view}/><span className="sr-only"> — open map and data table</span></a> : <button type="button" onClick={(event) => entry.kind === "methods" ? onMethods() : entry.kind === "help" ? onHelp(event) : openSection(entry.kind, event)}>{entry.title}</button>}</h3><p>{entry.text}</p></li>)}</ul>
      </> : <>
        <button className="site-back-search" type="button" onClick={(event) => openSection("search", event)}>← Back to search</button>
        {section === "accessibility" && <>
          <p>Use these options to explore the comparisons and request accessibility assistance.</p>
          <h3>Ways to use the viewer</h3><p>Use the Data table to find a cell and read its pressure, resource and overlap values without selecting it on the map. Cell summaries provide measurements and source descriptions below their maps.</p>
          <p>Tab and Shift+Tab move between controls. Enter activates a button; Escape closes a dialog or the tour. A focused main map supports panning, zooming and cell exploration. Screen reader users may need focus or interaction mode for map keys. Animation follows the reduced-motion preference.</p>
          <button className="methods-context-link" type="button" onClick={onHelp}>Read Help &amp; keyboard controls</button>
          <h3>Current review</h3><p>Accessibility review is ongoing. Automated checks do not establish conformance. Final native zoom, screen-reader and speech checks, Windows scrollbar and theme behavior, mobile reading order and human comprehension review remain open. Geographic patterns may need additional explanation beyond a cell's numeric values.</p>
          <h3>Project contact</h3><p><strong>{projectContact.name}</strong><br/>Principal investigator, {projectContact.institution}<br/><a href={`mailto:${projectContact.email}`} aria-label={`Email ${projectContact.name} at ${projectContact.email} for accessibility assistance (opens your email app)`}>{projectContact.email}</a></p>
          <p>For feedback, assistance or to report an accessibility barrier, include the page or comparison, what you tried to do and where you became unable to continue. Browser and assistive-technology details are helpful if available. Do not include sensitive personal information.</p>
        </>}
        {section === "privacy" && <>
          <h3>Files and external services</h3><p>Comparison data load from the site serving this viewer. Map backgrounds are requested from OpenStreetMap, and the APNEP logo is requested from the U.S. Fish and Wildlife Service. External providers receive information with those requests, so the absence of a submission form does not mean that no request data are collected.</p>
          <p>See the <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noopener noreferrer">OpenStreetMap privacy policy (opens in a new tab)</a> and <a href="https://www.fws.gov/program/privacy/what-we-do" target="_blank" rel="noopener noreferrer">U.S. Fish and Wildlife Service privacy information (opens in a new tab)</a> for their practices. These references do not establish the final host's policy.</p>
          <h3>Search, location and saved choices</h3><p>Site search matches content already loaded in your browser; it does not send the search text to a search service. Places uses a fixed list of locations. Locate selected cell moves to that grid cell, not your device location.</p>
          <p>The reviewed app code has no analytics, account sign-in or device-location requests and does not write cookies, local storage or session storage. Search and cell-lookup forms run in the page rather than posting entries to an app endpoint. Choices are held in page memory. Comparison and cell IDs can appear in page URLs and browser history.</p>
          <h3>Links and contact</h3><p>Source links open other websites. Contact us opens your email application; the viewer does not send an email for you. Do not include sensitive personal information in a message.</p>
          <p>This explanation describes the viewer's behavior. The site serving it and external providers may process request information under their own policies.</p>
        </>}
        {section === "terms" && <>
          <p>Use the comparisons to explore the supplied pressure and resource measurements. Views use different units, years, coverage and class boundaries. A missing record is different from a measured zero.</p>
          <p>An overlap class alone does not establish impact or management priority. Review source descriptions and methods before drawing conclusions; follow each source's attribution and use conditions.</p>
          <button className="methods-context-link" type="button" onClick={onMethods}>Read methods &amp; data quality</button>
          <h3>Attribution and permissions</h3><p>When using a comparison, identify its source datasets, editions, units and methods. Dataset, basemap, image and software permissions are separate; this page does not grant a blanket license for them. Check each source's attribution and use conditions.</p>
          
        </>}
      </>}
      <SiteLinks onOpen={openSection}/>
    </div>
  </dialog>;
}
