import React, { useEffect, useRef, useState } from "react";

export const practice = { view: "Vessel Count x Submerged Aquatic Vegetation", cellId: "872af1594ffffff", lookupId: "872af30c4ffffff", filterCenter: [-75.575, 35.84], filterZoom: 10, filterCells: { pressure: "872af3969ffffff", resource: "872af159dffffff", conflict: "872af1593ffffff" } };

export const guideChapters = {
  overview: { label: "Overview guide", steps: [
    { title: "Choose a category", text: "Choose Fisheries & Vessels for this practice example. Categories organize comparisons; they do not filter cells.", targets: ["category"] },
    { title: "Choose a comparison", text: "Choose Vessel Count and Submerged Aquatic Vegetation. This example pairs AIS vessel activity with a coastal resource measure.", targets: ["comparison-view"] },
    { title: "Read the legend", text: "The nine colors combine pressure and resource levels. Hover, focus or tap a square to read its class; Next continues the guide. Class breaks differ between comparisons.", targets: ["legend"] },
    { title: "Explore the viewer", text: "Open conflict viewer opens the map and data table. Continue below to try their controls; your starting settings will be restored when you finish.", targets: ["enter-viewer"] },
  ] },
  workspace: { label: "Map & table guide", steps: [
    { title: "Choose a category", text: "Choose Fisheries & Vessels for this practice example. Your original comparison and selection will be restored when the guide ends.", targets: ["category"] },
    { title: "Choose a comparison", text: "Choose Vessel Count and Submerged Aquatic Vegetation for the walkthrough. Later steps use one verified low-pressure, low-resource cell.", targets: ["comparison-view"] },
    { title: "Read the legend", text: "Pressure increases toward the upper left; resources toward the upper right. Hover, focus or tap a color to read its class; Next continues the guide.", targets: ["legend"], legend: true },
    { title: "Check the sources", text: "Read the pressure and resources definitions, dates and links. Expand interpretation, profile and value scales for context before interpreting an overlap.", targets: ["sources-toggle"] },
    { title: "Close the source panel", text: "Collapse Sources & info to make room for selecting a map cell. Its reading position will be remembered.", targets: ["close-sources"], panel: "sources" },
    { title: "Select a map cell", text: "Click the circled example cell. Empty map space does not advance this step. You can skip ahead to the keyboard-accessible table route.", targets: ["map-canvas"], allow: ["map-area"], mapFeature: true },
    { title: "Close details", text: "Use the edge handle to collapse the information panel while keeping its cell selected. On smaller screens, use the down-arrow in the panel.", targets: ["close-details"], panel: "selection", requiresSelection: true },
    { title: "Reopen cell details", text: "Use Cell details to reopen the retained selection. If no cell is selected, use a table row to select one.", targets: ["cell-details"], requiresSelection: true },
    { title: "Deselect a cell", text: "Deselect in the toolbar removes the selected cell. Collapsing the information panel keeps it selected.", targets: ["deselect-cell"], panel: "selection", requiresSelection: true },
    { title: "Switch Map and Data table", text: "Switch presentations using these tabs. Both retain the comparison, filter and selected location; the table covers the full comparison independently of the map extent.", targets: ["table-tab"] },
    { title: "Inspect a table cell", text: "Use View details to inspect this row's variables, units, values and class. You can also select a colored cell directly on the map.", targets: ["inspect-cell", "table"], ideal: "inspect-cell", display: "table" },
    { title: "Return to Map", text: "Choose Map to return to the same selected cell before trying the filters. The table search and cell selection are retained.", targets: ["map-tab"], display: "table", panel: "selection", requiresSelection: true },
    { title: "Filter high pressure", text: "Show cells in the high-pressure class. This class filter applies to both the map and table; it does not change the comparison.", targets: ["filter-pressure"], filterDemo: "pressure", panel: "filters" },
    { title: "Filter high resources", text: "Switch to cells with high resource values. The selection remains stored even when this filter excludes it.", targets: ["filter-resource"], filterDemo: "resource", panel: "filters" },
    { title: "Filter high overlap", text: "High overlap shows the class where both axes are high. All cells removes the class filter. These classes are specific to the current comparison.", targets: ["filter-conflict"], filterDemo: "conflict", panel: "filters" },
    { title: "Recover a filtered selection", text: "A hidden-by-filter notice means the selected location and values are retained. Show all cells includes it again. If there is no selection, choose View details to try one.", targets: ["selection-notice"], ideal: "show-all-selection", panel: "selection", requiresSelection: true, requiresExcluded: true },
    { title: "Open a cell summary", text: "Use the selected cell link or a table grid ID to compare a location across a category. The summary has its own guide. You can also continue with the detailed map controls guide below.", targets: ["compare-cell", "summary-link", "table"], event: "click", navigation: true, panel: "selection", needsRecord: true },
  ] },
  maptools: { label: "Map controls guide", steps: [
    { title: "Hide the legend", text: "For this example the legend starts visible. Hide it to make room while keeping your selection.", targets: ["legend-toggle"], legend: true },
    { title: "Show the legend", text: "Bring the nine-class key back. This changes its visibility without changing the comparison or selection.", targets: ["legend-toggle"], hideLegend: true },
    { title: "Browse places", text: "Open Places to find a familiar location. The next step lets you try one; your starting map extent will be restored when the guide ends.", targets: ["places-toggle"] },
    { title: "Go to a place", text: "Choose Washington to move the example map. This changes the map extent, not the table's geographic scope.", targets: ["practice-place"], panel: "places" },
    { title: "Open map display", text: "Open Map display before changing layer visibility, opacity or the basemap.", targets: ["display-toggle"] },
    { title: "Hide comparison cells", text: "For this example the colored cells start visible. Hide them to inspect the basemap; comparison, filter and selection are retained.", targets: ["cell-visibility"], panel: "display", ensureVisible: true },
    { title: "Show comparison cells", text: "Turn the comparison layer back on. The data, class filter and selected cell remain the same.", targets: ["cell-visibility"], panel: "display", ensureHidden: true },
    { title: "Adjust cell opacity", text: "Adjust how strongly cell colors cover the basemap. Use the slider or its arrow keys; the values and classes stay the same.", targets: ["cell-opacity"], panel: "display" },
    { title: "Change the basemap", text: "Try a different background. The comparison cells and their meaning stay the same.", targets: ["basemap"], panel: "display" },
    { title: "Explore cells by keyboard", text: "Go to the map canvas. Arrows pan and + / − zoom. Screen reader users: switch to focus or interaction mode first (NVDA+Space in NVDA). Enter activates cell exploration: arrows preview cells and Enter selects one. Tab leaves the canvas; Escape closes this guide.", targets: ["map-canvas"], allow: ["map-area"] },
    { title: "Zoom in", text: "Use + to examine a smaller area without changing the comparison or table scope.", targets: ["map-zoom-in"] },
    { title: "Zoom out", text: "Use − to see more of the region without changing the selected cell or class filter.", targets: ["map-zoom-out"] },
    { title: "Reset the map extent", text: "Reset extent returns to the starting regional view. It retains the comparison, class filter and selected location.", targets: ["map-reset"] },
  ] },
  overviewDetails: { label: "Sources & profile guide", steps: [
    { title: "Read the interpretation", text: "Read what the selected overlap can suggest and its limitations. An overlap class alone does not establish an impact or management priority.", targets: ["overview-interpretation"], tab: "interpretation" },
    { title: "Explore the regional profile", text: "Choose High pressure for this demonstration. The graphic will show its regional share; Coverage, High resources and Conflict are also available outside this step.", targets: ["profile-pressure"], tab: "profile" },
    { title: "Read the value scales", text: "Review the low, medium and high boundaries for each axis. These breaks belong to this comparison; they are not shared thresholds across all views.", targets: ["value-scales"], tab: "profile" },
    { title: "Read the pressure source", text: "Review the pressure definition, dates and provenance. Metadata and data links open in a new tab.", targets: ["overview-source-pressure"], tab: "sources" },
    { title: "Read the resources source", text: "Review the resources definition, dates and provenance. Interpret this measure in its own units.", targets: ["overview-source-resource"], tab: "sources" },
    { title: "Return to the viewer", text: "Open conflict viewer opens the map and table. Finish guide restores the settings from before your walkthrough.", targets: ["enter-viewer"] },
  ] },
  summary: { label: "Cell comparison guide", steps: [
    { title: "Cell summary", text: "This page compares one grid cell across the views in a category. Continue to try its controls.", targets: ["summary-title"], review: true },
    { title: "Compare another category", text: "Choose Coast & Climate to compare the same example cell across its views. Your selected location and linked map extent stay in place.", targets: ["summary-category"] },
    { title: "Read the shared legend", text: "Numbers connect each comparison to its class and map. Missing records are labeled separately from zero. Each comparison keeps its own units, years and class breaks.", targets: ["summary-legend"] },
    { title: "Look up another cell", text: "The example ID 872af30c4ffffff is filled in. Choose Show cell to look up that location. The selected location and values update without automatically moving the maps.", targets: ["summary-lookup"], action: "summary-show-cell" },
    { title: "Zoom linked maps in", mapAction: true, text: "Use + to zoom every comparison map together. Selecting another cell updates values without automatically zooming.", targets: ["summary-zoom-in"] },
    { title: "Zoom linked maps out", mapAction: true, text: "Use − to widen the extent of every comparison map together.", targets: ["summary-zoom-out"] },
    { title: "Recenter the selected cell", mapAction: true, text: "Recenter cell moves all comparison maps to the selected location without changing the selected cell or values.", targets: ["summary-recenter"] },
    { title: "Inspect comparison sources", text: "Read the variables, units, values and ranges below each map. Expand Sources and methods for definitions, dates and links. Missing records are not zero values.", targets: ["summary-source-toggle"] },
    { title: "Return to the map", text: "Return to map reopens the workspace. Finish guide restores the category, cell and map extent from before this practice session.", targets: ["summary-return"] },
  ] },
};

// Each interaction is followed by one result-reading step; Next can always skip a demonstration.
const interactions = {
  "Choose a category": { event: "change", result: ["comparison-view"], title: "Available comparisons", text: "This picker lists the comparisons in the chosen category. Continue to try a pairing." },
  "Choose a comparison": { event: "change", result: ["legend"], title: "Comparison context", text: "The legend and comparison context belong to this pairing. Its class boundaries and measurements may differ from other views." },
  "Check the sources": { event: "click", result: ["sources"], title: "Read the source panel", text: "Read the variables, dates and provenance here. These definitions explain the measures behind the map. The separate Sources & profile chapter covers interpretation and scales." },
  "Close the source panel": { event: "click", result: ["map-area"], title: "Room to select a cell", text: "The source panel is collapsed. Next will highlight the practice cell on the map." },
  "Return to Map": { event: "click", result: ["map-area"], title: "Map and selection retained", text: "The map is visible again with the same cell selected. Next will introduce the class filters." },
  "Open map display": { event: "click", result: ["display-panel"], title: "Layer and background controls", text: "These controls change the map appearance. The following demonstrations use them one at a time." },
  "Switch Map and Data table": { event: "click", result: ["table"], title: "Read the data table", text: "The table lists matching cells across the comparison, independently of the map extent. Selection does not narrow it unless Selected cell only is enabled." },
  "Select a map cell": { event: "guide-cell-selected", result: ["selected-panel"], title: "Selected map cell", text: "The panel shows the cell you selected, including its variable names, values, units and class. Selection does not narrow the table." },
  "Inspect a table cell": { event: "click", result: ["selected-panel"], title: "Read the selected cell", text: "Review the variable names, units, values and overlap class. A location can remain selected when a filter excludes it." },
  "Filter high pressure": { event: "change", result: ["map-area"], title: "High-pressure cells", text: "The map uses the high-pressure filter. A selected location is retained even when it is outside this filter." },
  "Filter high resources": { event: "change", result: ["map-area"], title: "High-resource cells", text: "The map uses the high-resources filter. This changes which cells are shown, not their values or the comparison." },
  "Filter high overlap": { event: "change", result: ["map-area"], title: "High-overlap cells", text: "The darkest overlap class has both axes high in this comparison. It does not represent one combined score across all views." },
  "Recover a filtered selection": { event: "click", result: ["selected-panel"], title: "Retained selection", text: "The selected location and its own comparison values remain available. Missing records are distinguished from zero." },
  "Close details": { event: "click", result: ["cell-details"], title: "Selection retained", text: "Cell details remains available while the panel is closed. The cell has not been deselected." },
  "Reopen cell details": { event: "click", result: ["selected-panel"], title: "Cell details reopened", text: "The panel shows the retained selection. Closing details and removing the selection are separate actions." },
  "Deselect a cell": { event: "click", result: ["selection-status"], title: "Selection controls", text: "Cell details is unavailable when no cell is selected. Select another map cell or table row to inspect it." },
  "Hide the legend": { event: "click", result: ["map-area"], title: "Map without the legend", text: "The legend can be hidden to make room. Its visibility does not change the selected comparison or cell." },
  "Show the legend": { event: "click", result: ["legend"], title: "Legend restored", text: "The nine-class key is visible again, using the same comparison and selected class." },
  "Browse places": { event: "click", result: ["places-list"], title: "Preset places", text: "These locations move the map without narrowing the table. The following step lets you try a place." },
  "Go to a place": { event: "click", result: ["map-area"], title: "Map location", text: "The map is centered on the chosen place. The class filter and table scope are retained." },
  "Hide comparison cells": { event: "change", result: ["map-area"], title: "Comparison layer visibility", text: "Layer visibility changes the display. It does not clear the comparison, filter or selected location." },
  "Show comparison cells": { event: "change", result: ["map-area"], title: "Comparison cells restored", text: "The same comparison layer is visible again with its existing class filter and selection." },
  "Adjust cell opacity": { event: "change", result: ["map-area"], title: "Cell appearance", text: "Opacity changes how strongly cell colors cover the basemap; measurements and class assignments are retained." },
  "Change the basemap": { event: "change", result: ["map-area"], title: "Background map", text: "The basemap provides geographic context. Comparison values and classes remain the same." },
  "Explore cells by keyboard": { event: "keydown", result: ["map-area"], title: "Keyboard map exploration", text: "The focused map supports keyboard exploration. Preview and selection are distinct; Escape closes this guide and restores the starting session." },
  "Zoom in": { event: "click", result: ["map-area"], title: "Map extent", text: "Zoom changes the scale and Reset extent returns to the region. These actions do not change the table scope." },
  "Zoom out": { event: "click", result: ["map-area"], title: "Wider map extent", text: "The map shows a wider area while retaining the cell selection and table scope." },
  "Reset the map extent": { event: "click", result: ["map-area"], title: "Regional extent", text: "The map returns to the regional extent. Your selection and comparison are retained." },
  "Explore the regional profile": { event: "click", result: ["profile-result"], title: "Regional profile", text: "The graphic and percentage describe the selected metric for this comparison. Review the stated denominator alongside the share." },
  "Compare another category": { event: "change", result: ["summary-legend"], title: "Same cell across the category", text: "Numbers identify each view's class for the same cell. No-record labels do not establish zero activity." },
  "Look up another cell": { event: "submit", result: ["summary-legend", "summary-status"], title: "Cell comparison results", text: "The lookup updates the cell and values while preserving map extent. Use Recenter cell when you want to locate it." },
  "Zoom linked maps in": { event: "click", result: ["summary-map-result"], title: "Linked map extent", text: "The maps move together. Their rings mark the same selected location, including comparisons with missing records." },
  "Zoom linked maps out": { event: "click", result: ["summary-map-result"], title: "Wider linked extent", text: "All comparison maps use the same wider extent and retain the selected location." },
  "Recenter the selected cell": { event: "click", result: ["summary-map-result"], title: "Selected location on all maps", text: "The linked maps are centered on the selected location. Missing comparison records remain labeled separately." },
  "Inspect comparison sources": { event: "click", validate: "disclosure-open", result: ["summary-source-content"], title: "Measurement context", text: "Review source definitions, units, dates and links. Class ranges are specific to the comparison." },
};
for (const chapter of Object.values(guideChapters)) chapter.steps = chapter.steps.flatMap((step) => {
  const interaction = interactions[step.title];
  if (!interaction) return [step];
  return [{ ...step, event: interaction.event, validate: interaction.validate, expectedSelect: step.title === "Choose a category" ? "Fisheries & Vessels" : step.title === "Choose a comparison" ? practice.view : step.title === "Compare another category" ? "Coast & Climate" : step.title === "Change the basemap" ? "dark" : undefined, expectedCell: step.title === "Look up another cell" ? practice.lookupId : undefined }, { ...step, title: interaction.title, text: interaction.text, targets: interaction.result, review: true, resultOf: step.title, event: null, mapFeature: false, allow: [] }];
});

export function TourGuide({ chapter, step, onEnd, onPrevious, onNext, onChapter, mapRef, practiceStatus = "ready", onRetry, practiceCell, definition: suppliedDefinition }) {
  const guide = useRef(null), heading = useRef(null), target = useRef(null), action = useRef(null);
  const end = useRef(onEnd), next = useRef(onNext);
  next.current = onNext;
  end.current = onEnd;
  const [layout, setLayout] = useState(null);
  const definition = suppliedDefinition || guideChapters[chapter], current = definition.steps[step];
  const GuideHeading = chapter === "categoryMap" ? "h1" : "h2";
  useEffect(() => {
    if (!current.review) heading.current?.focus({ preventScroll: true });
  }, [chapter, step, current]);
  useEffect(() => {
    let watchedMap, markedPicker, markedControl, readingTarget;
    let options = [];
    let radioOptions = [];
    let frame, advanceFrame, advancing = false, reviewFocused = false, scrolledTarget = null, preparedDisclosure = false, alive = true, paused = [];
    const restorePaused = () => { for (const [node, value] of paused) node.inert = value; paused = []; };
    const pauseOutside = () => {
      restorePaused();
      const allowed = [target.current, guide.current, ...(!current.review ? current.allow || [] : []).flatMap((name) => [...document.querySelectorAll(`[data-guide-target="${name}"]`)])].filter(Boolean);
      const walk = (node) => {
        if (allowed.includes(node)) {
          if (node !== guide.current && !current.event) for (const control of node.querySelectorAll("button,a,input,select,summary,canvas")) { if (current.targets.includes("legend") && control.matches(".legend-swatches button")) continue; paused.push([control, control.inert]); control.inert = true; }
          return;
        }
        if (allowed.some((item) => node.contains(item))) { for (const child of node.children) walk(child); }
        else if (node instanceof HTMLElement) { paused.push([node, node.inert]); node.inert = true; }
      };
      walk(document.body);
    };
    const measure = () => {
      frame = null;
      if (!alive || !guide.current) return;
      // Prepare after the comparison card exists, including revisiting the step.
      if (!preparedDisclosure && practiceStatus === "ready" && (current.validate === "disclosure-open" || current.resultOf === "Inspect comparison sources")) {
        const disclosure = document.querySelector('[data-guide-target="summary-source-toggle"]')?.closest("details");
        if (disclosure) { disclosure.open = Boolean(current.review); preparedDisclosure = true; }
      }
      const waitingForSummary = chapter === "summary" && Boolean(document.querySelector('.summary-record-status[data-loading="true"]'));
      target.current = practiceStatus !== "ready" || waitingForSummary ? null : current.targets.flatMap((name) => [...document.querySelectorAll(`[data-guide-target="${name}"]`)]).find((node) => {
        const bounds = node.getBoundingClientRect();
        return bounds.width && bounds.height && !node.closest("[hidden]") && !node.matches(":disabled");
      });
      const summaryPreview = current.mapAction ? document.querySelector(innerWidth >= 1100 ? ".linked-map-grid" : ".summary-map-frame") : null;
      if (current.mapAction && current.review && summaryPreview) target.current = summaryPreview;
      if (!current.event && target.current && target.current.getBoundingClientRect().height > innerHeight - 24) {
        readingTarget = target.current;
        readingTarget.classList.add("guide-reading-target");
      }
      if (current.expectedSelect && target.current) {
        const select = target.current.matches("select") ? target.current : target.current.querySelector("select");
        target.current = select?.closest(".picker-field") || target.current;
        if (markedPicker !== target.current) { markedPicker?.classList.remove("guide-picker-target"); markedPicker = target.current; markedPicker.classList.add("guide-picker-target"); }
      }
      if (target.current?.matches('input[type="checkbox"]')) target.current = target.current.closest("label") || target.current;
      if (target.current) resize.observe(target.current);
      const actionName = current.action || current.ideal;
      action.current = current.event && target.current ? actionName
        ? target.current.matches(`[data-guide-target="${actionName}"]`) ? target.current : target.current.querySelector(`[data-guide-target="${actionName}"]:not(:disabled)`)
        : current.expectedSelect ? [...target.current.querySelectorAll('input[type="radio"]')].find((input) => input.value === current.expectedSelect && input.getBoundingClientRect().width) || (target.current.matches("select") ? target.current : target.current.querySelector("select")) : target.current
        : null;
      const controlTarget = Boolean(current.event && target.current === action.current && target.current?.matches("button,a,summary,input,label"));
      if (markedControl !== (controlTarget ? target.current : null)) {
        markedControl?.classList.remove("guide-control-target");
        markedControl = controlTarget ? target.current : null;
        markedControl?.classList.add("guide-control-target");
      }
      if (!options.length && current.expectedSelect && target.current) {
        const select = target.current.matches("select") ? target.current : target.current.querySelector("select");
        if (select) { options = [...select.options].map((option) => [option, option.disabled, option.getAttribute("label")]); for (const [option] of options) {
          option.disabled = option.value !== current.expectedSelect && !option.selected;
          if (option.value === current.expectedSelect) { option.classList.add("guide-option-target"); option.label = `${option.label} — Tour choice`; }
        } }
      }
      if (!radioOptions.length && current.expectedSelect && target.current) {
        radioOptions = [...target.current.querySelectorAll('input[type="radio"]')].map((input) => [input, input.disabled]);
        for (const [input] of radioOptions) {
          input.disabled = input.value !== current.expectedSelect && !input.checked;
          input.closest("label").classList.toggle("guide-choice-target", input.value === current.expectedSelect);
        }
      }
      const card = guide.current.getBoundingClientRect(), gap = 12;
      let rect = target.current?.getBoundingClientRect();
      const map = mapRef?.current;
      if (map && watchedMap !== map) { watchedMap?.off("idle", schedule); watchedMap?.off("moveend", schedule); watchedMap = map; map.on("idle", schedule); map.on("moveend", schedule); }
      if (current.mapFeature && map?.getLayer("conflicts") && rect) {
        let sample;
        if (practiceCell) {
          const point = map.project([practiceCell.longitude, practiceCell.latitude]);
          if (map.queryRenderedFeatures([point.x, point.y], { layers: ["conflicts"] }).some((feature) => feature.properties.h3_index === practice.cellId)) sample = [point.x, point.y];
        }
        for (const y of (practiceCell ? [] : [.4, .55, .7])) { for (const x of [.35, .5, .65]) {
          const point = [rect.width * x, rect.height * y];
          if (map.queryRenderedFeatures(point, { layers: ["conflicts"] }).length) { sample = point; break; }
        } if (sample) break; }
        if (sample) rect = { left: rect.left + sample[0] - 14, top: rect.top + sample[1] - 14, right: rect.left + sample[0] + 14, bottom: rect.top + sample[1] + 14, width: 28, height: 28 };
      }
      if (current.mapAction && scrolledTarget !== target.current) {
        scrolledTarget = target.current;
        document.querySelector(".linked-map-controls")?.scrollIntoView({ block: "start", behavior: "instant" });
        rect = target.current?.getBoundingClientRect();
      }
      if (!current.mapAction && rect && scrolledTarget !== target.current && (current.validate === "disclosure-open" || rect.top < 8 || rect.bottom > innerHeight - 8 || rect.left < 8 || rect.right > innerWidth - 8)) {
        scrolledTarget = target.current;
        target.current.scrollIntoView({ block: current.validate === "disclosure-open" ? "center" : "start", inline: "nearest", behavior: "instant" });
        rect = target.current.getBoundingClientRect();
      }
      const clamp = (value, max) => Math.max(gap, Math.min(value, Math.max(gap, max)));
      const width = innerWidth, height = innerHeight;
      const actionRect = action.current?.getBoundingClientRect();
      const separateAction = Boolean(current.event && actionRect && !controlTarget && !current.mapFeature && !current.expectedSelect && !action.current.matches("canvas"));
      const padding = separateAction ? 20 : current.expectedSelect ? 8 : controlTarget ? 0 : 4;
      const context = rect && { left: rect.left - padding, top: rect.top - padding, right: rect.right + padding, bottom: rect.bottom + padding };
      const picker = action.current?.matches("select") ? action.current : target.current?.querySelector("select");
      const menu = picker?.matches(":open") ? [...picker.options].map((option) => option.getBoundingClientRect()).filter((box) => box.width && box.height).map((box) => ({ left: box.left - 10, top: box.top - 10, right: box.right + 10, bottom: box.bottom + 10 })) : [];
      const preview = summaryPreview?.getBoundingClientRect();
      const obstacles = [context, ...menu, preview].filter(Boolean);
      const area = obstacles.length ? { left: Math.min(...obstacles.map((box) => box.left)), top: Math.min(...obstacles.map((box) => box.top)), right: Math.max(...obstacles.map((box) => box.right)), bottom: Math.max(...obstacles.map((box) => box.bottom)) } : null;
      const candidates = area ? [
        ...(preview ? [[preview.left, preview.bottom + gap], [preview.right + gap, preview.top], [preview.left - card.width - gap, preview.top]] : []),
        [area.right + gap, area.top], [area.left - card.width - gap, area.top],
        [area.left, area.bottom + gap], [area.left, area.top - card.height - gap],
        [width - card.width - gap, height - card.height - gap], [gap, gap],
        [gap, height - card.height - gap], [width - card.width - gap, gap],
      ] : [[width - card.width - gap, height - card.height - gap]];
      const positions = candidates.map(([left, top]) => ({ left: clamp(left, width - card.width - gap), top: clamp(top, height - card.height - gap) }));
      const overlap = ({ left, top }) => obstacles.reduce((sum, box) => sum + Math.max(0, Math.min(left + card.width, box.right) - Math.max(left, box.left)) * Math.max(0, Math.min(top + card.height, box.bottom) - Math.max(top, box.top)), 0);
      const position = positions.reduce((best, candidate) => overlap(candidate) < overlap(best) ? candidate : best);
      const spot = context ? { left: Math.max(2, context.left), top: Math.max(2, context.top), width: Math.min(width - 2, context.right) - Math.max(2, context.left), height: Math.min(height - 2, context.bottom) - Math.max(2, context.top) } : null;
      if (spot && (controlTarget || current.expectedSelect)) spot.borderRadius = getComputedStyle(target.current).borderRadius;
      const actionSpot = separateAction ? { left: Math.max(2, actionRect.left), top: Math.max(2, actionRect.top), width: Math.min(width - 2, actionRect.right) - Math.max(2, actionRect.left), height: Math.min(height - 2, actionRect.bottom) - Math.max(2, actionRect.top), borderRadius: getComputedStyle(action.current).borderRadius } : null;
      const next = { actionSpot, controlTarget, pickerTarget: Boolean(current.expectedSelect && target.current), pickerOpen: menu.length > 0, settled: !current.resultOf || !current.targets.includes("map-area") || !map?.isMoving(), position, spot, waiting: waitingForSummary, available: Boolean(rect), actionAvailable: !current.event || Boolean(action.current) };
      pauseOutside();
      if (current.review && !reviewFocused) { reviewFocused = true; if (!target.current?.contains(document.activeElement)) heading.current?.focus({ preventScroll: true }); }
      setLayout((old) => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(guide.current);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "aria-expanded", "data-loading"] });
    const resized = () => { scrolledTarget = null; schedule(); };
    window.addEventListener("resize", resized);
    window.addEventListener("scroll", schedule, true);
    const pickerEvents = ["pointerup", "click", "keyup", "focusin"];
    pickerEvents.forEach((name) => document.addEventListener(name, schedule, true));
    const escape = (event) => { if (event.key === "Escape") { if (document.querySelector("select:open")) { event.stopPropagation(); schedule(); return; } event.preventDefault(); event.stopPropagation(); end.current(); } };
    document.addEventListener("keydown", escape, true);
    const legendReading = (event) => current.targets.includes("legend") && target.current?.contains(event.target) && event.target.closest?.(".legend-swatches button");
    const canReadScroll = (node, boundary) => {
      for (let item = node instanceof Element ? node : node?.parentElement; item; item = item.parentElement) {
        if (item.scrollHeight > item.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(item).overflowY)) return true;
        if (item === boundary) break;
      }
      return false;
    };
    const readingScroll = (event) => !current.event && target.current?.contains(event.target) && canReadScroll(event.target, target.current);
    const freezeKeys = (event) => {
      if (["PageUp", "PageDown", "Home", "End"].includes(event.key) && !guide.current?.contains(event.target) && !readingScroll(event) && !event.target.matches?.("input,select,textarea")) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key) && readingScroll(event)) return; if (legendReading(event) && ["Enter", " "].includes(event.key)) return; if (!current.event && event.key !== "Tab" && !guide.current?.contains(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); } };
    document.addEventListener("keydown", freezeKeys, true);
    const allowTarget = (event) => {
      if (["wheel", "touchmove"].includes(event.type) && !guide.current?.contains(event.target)) {
        const picker = target.current?.querySelector("select:open");
        const slider = event.type === "touchmove" && event.target.matches?.('input[type="range"]');
        if (!(picker?.contains(event.target) || slider || readingScroll(event))) { event.preventDefault(); event.stopPropagation(); return; }
      }
      if (!current.event && !legendReading(event) && !guide.current?.contains(event.target) && event.type !== "wheel") { event.preventDefault(); event.stopPropagation(); return; }
      const auxiliary = (current.allow || []).some((name) => event.target.closest?.(`[data-guide-target="${name}"]`));
      if (!auxiliary && !guide.current?.contains(event.target) && !target.current?.contains(event.target)) { event.preventDefault(); event.stopPropagation(); }
    };
    const pausedEvents = ["pointerdown", "click", "dblclick", "contextmenu", "wheel", "touchmove"];
    pausedEvents.forEach((name) => document.addEventListener(name, allowTarget, { capture: true, passive: false }));
    const interact = (event) => {
      if (!current.event || current.navigation || advancing || !target.current?.contains(event.target)) return;
      if (current.ideal && !event.target.closest?.(`[data-guide-target="${current.ideal}"]`)) return;
      if (current.event === "change" && !event.target.matches("input,select")) return;
      if (current.expectedSelect && event.target.value !== current.expectedSelect) return;
      if (current.expectedCell && event.target.querySelector("input")?.value.trim().toLowerCase() !== current.expectedCell) return;
      if (current.event === "keydown" && event.key !== "Enter") return;
      advancing = true;
      advanceFrame = requestAnimationFrame(() => { if (!alive) return; if (current.validate === "disclosure-open" && !target.current?.closest("details")?.open) { advancing = false; return; } if (current.event === "keydown" && !document.querySelector(".cell-explorer[data-active=true]")) { advancing = false; return; } next.current(true); });
    };
    if (current.event) document.addEventListener(current.event, interact, current.event === "keydown" || current.event === "change");
    schedule();
    return () => { for (const [input, disabled] of radioOptions) { input.disabled = disabled; input.closest("label")?.classList.remove("guide-choice-target"); } alive = false; readingTarget?.classList.remove("guide-reading-target"); markedPicker?.classList.remove("guide-picker-target"); markedControl?.classList.remove("guide-control-target"); for (const [option, disabled, label] of options) { option.disabled = disabled; option.classList.remove("guide-option-target"); if (label === null) option.removeAttribute("label"); else option.setAttribute("label", label); } watchedMap?.off("idle", schedule); watchedMap?.off("moveend", schedule); cancelAnimationFrame(frame); cancelAnimationFrame(advanceFrame); if (current.event) document.removeEventListener(current.event, interact, current.event === "keydown" || current.event === "change"); restorePaused(); resize.disconnect(); observer.disconnect(); pickerEvents.forEach((name) => document.removeEventListener(name, schedule, true)); window.removeEventListener("resize", resized); window.removeEventListener("scroll", schedule, true); document.removeEventListener("keydown", escape, true); document.removeEventListener("keydown", freezeKeys, true); pausedEvents.forEach((name) => document.removeEventListener(name, allowTarget, true)); };
  }, [chapter, step, current, practiceStatus]);
  const focusTarget = () => {
    const node = action.current || target.current;
    if (!node) return;
    const selector = "button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary,canvas,[tabindex]";
    if (!current.event) { if (!node.hasAttribute("tabindex")) node.tabIndex = -1; node.focus({ preventScroll: true }); return; }
    const control = node.matches(selector) ? node : [...node.querySelectorAll(selector)].find((item) => item.getClientRects().length);
    control?.focus({ preventScroll: true });
  };
  return <>
    {(layout?.pickerTarget || layout?.controlTarget) && layout?.spot?.height > 0 && <div className="guide-dimmer" aria-hidden="true" style={layout.spot}/>}
    {!layout?.pickerTarget && !layout?.controlTarget && layout?.spot?.height > 0 && layout.spot.width > 0 && <div data-result={Boolean(current.resultOf)} data-interactive={Boolean(current.event && layout.actionAvailable && !layout.actionSpot)} className="guide-spotlight" aria-hidden="true" style={{ ...layout.spot, borderRadius: current.mapFeature && layout.spot.width < 50 ? "50%" : undefined }}/>}
    {layout?.actionSpot && <div className="guide-action-spotlight" data-guide-action-target={current.action || current.ideal || "picker"} aria-hidden="true" style={layout.actionSpot}/>}
    <section ref={guide} data-guide-map-action={Boolean(current.mapAction)} data-guide-kind={layout?.pickerTarget ? "picker" : layout?.controlTarget ? "control" : "spotlight"} data-guide-picker-open={Boolean(layout?.pickerOpen)} data-guide-chapter={chapter} data-guide-step={step} data-guide-ready={layout?.waiting ? "loading" : practiceStatus} data-guide-stage={current.review ? "result" : current.event ? "action" : "reading"} className="quick-guide live-guide" role="region" aria-labelledby="guide-heading" style={layout ? { left: layout.position.left, top: layout.position.top, right: "auto", bottom: "auto" } : undefined}>
      <p className="guide-count">Practice · {definition.label} · Step {definition.steps.slice(0, step + 1).filter((item) => !item.resultOf).length} of {definition.steps.filter((item) => !item.resultOf).length} · {current.resultOf ? "Result" : current.event ? "Try it" : "Read"}</p>
      <GuideHeading id="guide-heading" tabIndex={-1} ref={heading}>{current.title}</GuideHeading>
      <p>{current.text}</p>
      <p className="guide-stage">{layout?.waiting ? "Wait for comparison values to load. Close guide remains available." : current.review ? "Review the highlighted result. Inputs are paused until you choose Next." : current.event && layout?.actionAvailable === false ? "No matching control is available. Skip this step or close the guide." : current.event ? "Use the highlighted control to advance." : "Read the highlighted area, then choose Next."}</p>
      {layout?.waiting ? <p className="guide-loading" role="status">Loading cell comparisons before this step…</p> : practiceStatus !== "ready" ? <p className="guide-unavailable">{practiceStatus === "loading" ? "Preparing the verified practice example…" : <>Practice data could not be prepared. <button type="button" onClick={onRetry}>Retry practice data</button></>}</p> : layout && !layout.available && <p className="guide-unavailable">This control is unavailable here. You can skip this demonstration or close the guide.</p>}
      <div className="guide-actions"><button type="button" onClick={onEnd}>Close guide</button>{step > 0 && <button type="button" onClick={onPrevious}>Previous</button>}<button type="button" className={`guide-next${current.event ? " guide-skip" : ""}`} disabled={Boolean(layout?.waiting || current.resultOf && layout?.settled === false)} onClick={() => onNext(false)}>{step < definition.steps.length - 1 ? current.event ? "Skip this step" : "Next" : chapter === "overview" ? "Continue in viewer" : chapter === "maptools" ? "Continue to Overview" : "Finish guide"}</button></div>
      <button type="button" className="guide-focus-target" disabled={!layout?.available} onClick={focusTarget}>Go to control</button>
      {chapter === "workspace" && step === definition.steps.length - 1 && <button type="button" className="guide-chapter-link" onClick={() => onChapter("maptools")}>Map controls guide</button>}
      {chapter === "overview" && step === definition.steps.length - 1 && <button type="button" className="guide-chapter-link" onClick={() => onChapter("overviewDetails")}>Sources &amp; profile guide</button>}
      <details className="keyboard-help"><summary>Keyboard controls</summary>{definition.keyboardText ? <p>{definition.keyboardText}</p> : <dl>
        <dt>Tab / Shift+Tab</dt><dd>Move between controls, including into and out of maps and panels.</dd>
        <dt>Left / Right, Home / End</dt><dd>Switch focused tabs. Native pickers, radios and sliders use their usual arrow keys.</dd>
        <dt>Enter / Space</dt><dd>Activate buttons. Enter follows links or submits a grid ID; Space toggles checkboxes and expandable details.</dd>
        <dt>Select a cell</dt><dd>Open Data table, search or browse, then use View details. A grid cell ID link opens its comparisons; Show cell accepts another ID without moving the summary maps. Use Recenter cell to locate it.</dd>
        <dt>Map arrows, + / −</dt><dd>When the map has focus, pan and zoom. Tab leaves the map. Enter starts keyboard cell exploration; use arrows to preview cells, Enter to select, and Escape to return to panning. Tab to Select preview to read the current cell and open details. Screen reader users: use focus or interaction mode for map keys; in NVDA, press NVDA+Space if needed. The Data table also provides keyboard cell selection.</dd>
        <dt>Escape</dt><dd>Close an open picker first; otherwise close the guide and restore your starting settings.</dd>
      </dl>}</details>
    </section>
  </>;
}
