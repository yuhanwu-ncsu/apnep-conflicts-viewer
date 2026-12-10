import { SiteLinks } from './site-information.jsx';
import React, { useEffect, useRef } from 'react';
import { TourGuide } from './guided-tour.jsx';

const definition={label:'Category map guide',keyboardText:'Tab and Shift+Tab move between controls. Enter or Space activates buttons. Screen reader users need focus or interaction mode for map keys. In NVDA use NVDA+Space if needed. Map arrows pan; + and minus zoom. Use Data table and View details for keyboard cell selection. During the guide only the highlighted area is available; Escape closes the guide and restores your settings.',steps:[
  {title:'Understand this category',text:'The map shows cells with at least one High indicator in this category. Counts describe overlap of High classes, not a combined impact score.',targets:['category-scope'],review:true},
  {title:'Open the legend',text:'Choose Legend to read the count colors.',targets:['category-legend-toggle'],event:'click'},
  {title:'Read the count colors',text:'Other indicators can be Low, Medium or unavailable. Blank areas are not verified Low. Community vulnerability is counted once.',targets:['category-legend'],review:true},
  {title:'Filter the mapped cells',text:'Filters limit cells by the number of High indicators. They retain your selected location, including outside the filter.',targets:['category-filters'],review:true},
  {title:'Open Data table',text:'Choose Data table to inspect cells without clicking the map.',targets:['category-table-toggle'],event:'click'},
  {title:'Inspect a cell',text:'Choose the highlighted View details button for the first cell in this category.',targets:['category-first-cell'],event:'click'},
  {title:'Read the cell values',text:'Each indicator retains its class and value. Missing records differ from zero. Show on map locates the cell; View in table locates its row.',targets:['category-information'],review:true},
  {title:'Read sources and interpretation',text:'Sources describe the indicator measurements and limits. How to read this map explains coverage and class counts.',targets:['category-information'],review:true},
  {title:'Explore a comparison',text:'These links pair pressure or vulnerability with resources in the conflict viewer and carry the selected cell. Finish the guide to restore your starting workspace.',targets:['category-comparisons'],review:true},
]};

export function CategoryMapGuide({step,onStep,onEnd}) {
  return <TourGuide definition={definition} chapter="categoryMap" step={step} onEnd={onEnd} onPrevious={()=>onStep(Math.max(0,step-1))} onNext={()=>step<definition.steps.length-1?onStep(step+1):onEnd()}/>;
}

export function CategoryMapHelp({onClose,onStart,ready,onOpenSite}) {
  const dialog=useRef(null);
  useEffect(()=>{dialog.current.showModal();},[]);
  return <dialog ref={dialog} className="viewer-help" aria-labelledby="category-help-title" onCancel={event=>{event.preventDefault();onClose();}}>
    <header><div><p className="help-context">CATEGORY OVERVIEW</p><h2 id="category-help-title">Help &amp; guidance</h2></div><button type="button" aria-label="Close help" onClick={onClose}>×</button></header>
    <div className="help-content"><section className="help-tour-card"><h3>Tour this category map</h3><p>Read the legend, inspect a cell and find its sources and comparisons.</p><button className="help-start-tour" type="button" disabled={!ready} onClick={onStart}>Start category map tour</button><small>Your selection, filters, map position and panel settings are restored when the guide closes.</small></section>
    <h3 className="help-reference-heading">Quick reference</h3>
    <section className="help-topic"><h4>Understand the mapped coverage</h4><p>Only cells with at least one High indicator are mapped. Counts show how many High indicators overlap in each cell; they are not a combined risk score. Blank areas may be missing or outside the filter, so they do not establish Low activity. Community vulnerability is counted once.</p></section>
    <section className="help-topic"><h4>Filter and inspect cells</h4><p>Filters change which cells appear and keep your selected location, even when it falls outside the filter. Use Data table, search a grid ID and choose View details to read values. Missing records differ from measured zero.</p></section>
    <section className="help-topic"><h4>Keyboard and map controls</h4><p>Tab moves between controls; Enter or Space activates buttons. Screen reader users need focus or interaction mode for map keys; in NVDA press NVDA+Space if needed. Arrow keys pan the focused map; + and − zoom; Tab leaves the map. Use Data table to select cells with the keyboard. Escape closes Help or the guide.</p></section>
    <section className="help-topic"><h4>Sources and destinations</h4><p>Sources explains measurement limits. Explore a comparison opens the conflict viewer with the selected location. Home opens the landing page. Return to viewer resumes your previous map and settings when available.</p></section><SiteLinks onOpen={onOpenSite}/></div>
  </dialog>;
}
