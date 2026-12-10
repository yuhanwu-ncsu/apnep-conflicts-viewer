import React from "react";

export function WorkspaceSkipLinks({ table = false, category = false, summary = false, informationOpen = false, mapAvailable = true }) {
  const jump = (event, selector) => {
    event.preventDefault();
    const target = [...document.querySelectorAll(selector)].find(node => node.checkVisibility());
    if (!target) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus();
  };
  const canvas = summary ? ".summary-map-viewport canvas" : category ? ".overview-map-area canvas" : ".workspace-map canvas";
  return <nav className="workspace-skip-links" aria-label="Skip viewer sections">
    {(table || mapAvailable) && <a className="workspace-skip-link" href="#main-content" onClick={event => jump(event, table ? category ? ".overview-table-scroll" : "#table-heading" : canvas)}>{table ? "Skip to data table" : summary ? "Skip to comparison maps" : "Skip to map"}</a>}
    {summary ? <a className="workspace-skip-link" href="#summary-values" onClick={event => jump(event, ".cell-comparison h2")}>{mapAvailable ? "Skip maps to values" : "Skip to comparison values"}</a> : informationOpen && <a className="workspace-skip-link" href={category ? "#overview-information" : "#information-content"} onClick={event => jump(event, category ? ".overview-details:not([hidden]) [role=tab][aria-selected=true]" : ".information-panel [role=tab][aria-selected=true]")}>Skip to cell details and sources</a>}
  </nav>;
}
