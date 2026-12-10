import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Marker } from "maplibre-gl";
import { matchesFilter, validateResults } from "./results.js";
import { displayIncluded } from './integration-schema.js';
import { mapReadingArea } from "./map-reading-area.js";
import { nextDirectionalCell } from "./keyboard-cells.js";
import { axisLevelText, overlapClassText } from "./axis-status.js";

export function KeyboardCellExplorer({ map, pair, info, filter, selectedCell, onSelect, helpId, cells, describeCell, outlineField = "h3_index" }) {
  const [active, setActive] = useState(false);
  const [showFocusHelp, setShowFocusHelp] = useState(() => document.activeElement === map.getCanvas());
  useEffect(() => {
    const canvas = map.getCanvas();
    const focus = () => setShowFocusHelp(true), blur = () => setShowFocusHelp(false);
    canvas.addEventListener("focus", focus); canvas.addEventListener("blur", blur);
    return () => { canvas.removeEventListener("focus", focus); canvas.removeEventListener("blur", blur); };
  }, [map]);
  const [records, setRecords] = useState(null);
  const [preview, setPreview] = useState(null);
  const previewRef = useRef(null), announcementPreview = useRef(null), followPreview = useRef(false);
  const showPreview = (cell) => { previewRef.current = cell; announcementPreview.current = cell; setPreview(cell); };
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const select = useRef(onSelect);
  select.current = onSelect;
  const points = (cells) => cells.map((cell) => ({ ...map.project([cell.longitude, cell.latitude]), cell }));
  const startPreview = available => {
    const area = mapReadingArea(map);
    const visible = points(available).filter(({ x, y }) => area && x >= area.left && y >= area.top && x <= area.right && y <= area.bottom);
    const center = area ? { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 } : { x: 0, y: 0 };
    const nearest = visible.reduce((best, point) => !best || Math.hypot(point.x - center.x, point.y - center.y) < Math.hypot(best.x - center.x, best.y - center.y) ? point : best, null);
    showPreview(nearest?.cell || null);
  };

  useEffect(() => {
    if (!active) { followPreview.current = false; showPreview(null); return; }
    const controller = new AbortController();
    setRecords(null);
    setError(false);
    const filename = pair?.file.split("/").pop().replace(/\.geojson$/, ".results.json");
    const load = cells ? Promise.resolve(cells) : fetch(new URL(`./data/${filename}`, document.baseURI), { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Unavailable"); return response.json(); })
      .then(rows=>validateResults(rows,pair.schema_version).filter(displayIncluded).filter(cell=>matchesFilter(cell,filter)));
    load
      .then((data) => {
        if (controller.signal.aborted) return;
        const available = data;
        setRecords(available);
        if (!cells) startPreview(available);
      })
      .catch((failure) => { if (failure.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, [active, retry, cells]);

  useLayoutEffect(() => {
    if (active && records && cells) startPreview(records);
  }, [active, records, cells]);

  const description = cell => describeCell ? describeCell(cell) : `Pressure ${axisLevelText(cell, info, "pressure")}. Resources ${axisLevelText(cell, info, "resource")}.`;

  useEffect(() => {
    const canvas = map.getCanvas();
    const previousRole = canvas.getAttribute("role");
    if (active) canvas.setAttribute("role", "application");
    return () => {
      if (previousRole) canvas.setAttribute("role", previousRole); else canvas.removeAttribute("role");
    };
  }, [active]);

  useEffect(() => {
    const canvas = map.getCanvas();
    const handleKey = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      if (!active && event.key !== "Enter") return;
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "Escape"].includes(event.key)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Escape") { setShowFocusHelp(false); setActive(false); return; }
      if (event.key === "Enter") {
        if (event.repeat) return;
        if (!active) { map.stop(); setActive(true); }
        else if (previewRef.current) { const cell = previewRef.current; select.current({ ...cell, mapPosition: [cell.longitude, cell.latitude] }); }
        return;
      }
      const current = previewRef.current;
      if (!current || !records) return;
      const next = nextDirectionalCell(points(records), map.project([current.longitude, current.latitude]), event.key);
      if (next) { followPreview.current = true; showPreview(next); }
      else { announcementPreview.current = null; setAnnouncement("No available cell in that direction. Try another arrow, or Escape to pan the map."); }
    };
    canvas.addEventListener("keydown", handleKey, true);
    return () => canvas.removeEventListener("keydown", handleKey, true);
  }, [active, records, preview]);

  useEffect(() => {
    if (!preview || !active) return;
    const element = document.createElement("span");
    element.className = "keyboard-cell-cursor";
    element.setAttribute("aria-hidden", "true");
    const marker = new Marker({ element }).setLngLat([preview.longitude, preview.latitude]).addTo(map);
    if (map.getLayer("keyboard-cell-outline")) map.setFilter("keyboard-cell-outline", ["==", ["get", outlineField], preview.h3_index]);
    let frame;
    const keepVisible = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!followPreview.current || !map.getCanvas().closest('.map-viewport,.overview-map-area')?.matches(':focus-within')) return;
        const area = mapReadingArea(map);
        if (!area) return;
        const point = map.project([preview.longitude, preview.latitude]);
        // Entry keeps the camera; arrow navigation follows the preview without queued motion.
        const x = (area.left + area.right) / 2, y = (area.top + area.bottom) / 2;
        if (Math.abs(point.x - x) > 1 || Math.abs(point.y - y) > 1) map.panBy([point.x - x, point.y - y], { duration: 0 });
      });
    };
    keepVisible();
    const workspace = map.getCanvas().closest('.map-first-workspace,.overview-workspace');
    const resize = new ResizeObserver(keepVisible);
    resize.observe(map.getCanvas());
    const changes = new MutationObserver(() => {
      for (const node of workspace.querySelectorAll('.floating-panel,.map-legend-anchor,.cell-explorer,.maplibregl-ctrl-attrib,.overview-details,.overview-map-legend')) resize.observe(node);
      keepVisible();
    });
    changes.observe(workspace, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'data-information-open'] });
    map.on('resize', keepVisible); map.on('moveend', keepVisible); map.getCanvas().addEventListener('focus', keepVisible);
    window.addEventListener('scroll', keepVisible, true);
    // A later boundary key can supersede this preview before or after its effect runs.
    const timer = setTimeout(() => { if (announcementPreview.current === preview) setAnnouncement(`Preview cell. ${description(preview)} Enter selects and opens details.`); }, 200);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame); resize.disconnect(); changes.disconnect(); map.off('resize', keepVisible); map.off('moveend', keepVisible); map.getCanvas().removeEventListener('focus', keepVisible); window.removeEventListener('scroll', keepVisible, true);
      marker.remove();
      if (map.getLayer("keyboard-cell-outline")) map.setFilter("keyboard-cell-outline", ["==", ["get", "h3_index"], "__no_selection__"]);
    };
  }, [active, preview]);

  const keyboardHint = active ? "Hint: Arrows preview cells · Enter selects · Escape returns to panning · Tab leaves. Arrow navigation centers the preview in the clear map area. Previewing keeps your current selection; Enter replaces it. Movement follows screen direction and can skip gaps." : "Hint: Enter on the map starts cell exploration. Arrows normally pan; Tab leaves the map. Screen reader users: use focus or interaction mode for map keys. In NVDA, press NVDA+Space if needed. Data table provides another route to cell values.";
  return <>
    <p id={helpId} className="sr-only">{keyboardHint}</p>
    {/* Keep the live region mounted outside the visually hidden exploration panel. */}
    <p id={`${helpId}-status`} className="sr-only keyboard-cell-status" role="status" aria-live="polite" aria-atomic="true">{!active ? showFocusHelp ? "Map keyboard controls: screen reader users need focus or interaction mode. In NVDA, press NVDA+Space if needed. Enter explores cells; Data table is also available." : "" : error ? "" : !records ? "Loading cells for exploration." : !preview ? "No cell preview is available in this map area. Press Escape, pan or hide panels, then Enter to try again. Data table remains available." : announcement}</p>
    <section className="cell-explorer" data-active={active} data-ready={Boolean(records)} aria-label="Explore map cells">
    {active && <strong className="cell-explorer-mode">Explore cells · preview before selecting</strong>}
    {active && <p><strong>Hint:</strong> <span className="map-hint-action"><kbd>Arrows</kbd> preview and center cells</span> · <span className="map-hint-action"><kbd>Enter</kbd> selects</span> · <span className="map-hint-action"><kbd>Escape</kbd> pans</span> · <span className="map-hint-action"><kbd>Tab</kbd> leaves the canvas.</span> </p>}
    {active && <>
      {error ? <p role="alert">Cell exploration could not load. <button type="button" onClick={() => { setRetry((value) => value + 1); map.getCanvas().focus(); }}>Retry exploration</button> Escape returns to panning; Data table is also available.</p> : !records ? <p>Loading cells for exploration…</p> : !preview ? <p>No cell preview is available in this map area. Press Escape, pan or hide panels, then Enter to try again. Data table remains available.</p> : <button type="button" className="cell-explorer-preview" onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setActive(false); requestAnimationFrame(() => map.getCanvas().focus()); } }} aria-label={`Select preview cell. ${description(preview)}`} onClick={() => { map.getCanvas().focus(); select.current({ ...preview, mapPosition: [preview.longitude, preview.latitude] }); }}><strong>Preview: <code>{preview.h3_index}</code></strong><span>{describeCell ? description(preview) : overlapClassText(preview, info)}</span><small>Select preview · opens cell details</small></button>}
    </>}
  </section></>;
}
