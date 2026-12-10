import { ComparisonName } from "./comparison-name.jsx";
import React, { useEffect, useRef, useState } from "react";
import { overlapClassText, displayBivariateClass } from "./axis-status.js";
import { Marker } from "maplibre-gl";
import { colors, MapView } from "./map-view.jsx";

const cameraOf = (map) => ({ center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() });
const classes = [["HH", 9], ["MH", 6], ["LH", 3], ["HM", 8], ["MM", 5], ["LM", 2], ["HL", 7], ["ML", 4], ["LL", 1]];

export function LinkedCellMaps({ pairs, cell, cellId, results, onSelect, cameraMemory, details }) {
  const maps = useRef(new Map());
  const camera = cameraMemory;
  const syncing = useRef(false);
  const [errors, setErrors] = useState({});
  const position = [cell.longitude, cell.latitude];
  const syncMove = (map) => {
    if (syncing.current || ![...maps.current.values()].some((entry) => entry.map === map)) return;
    camera.current = cameraOf(map);
    syncing.current = true;
    try { for (const entry of maps.current.values()) if (entry.map !== map) entry.map.jumpTo(camera.current); }
    finally { syncing.current = false; }
  };
  const ready = (pair, map) => {
    if (!map) { maps.current.get(pair.label)?.marker.remove(); maps.current.delete(pair.label); return; }
    const element = document.createElement("span");
    element.className = "summary-cell-marker";
    element.setAttribute("aria-hidden", "true");
    const marker = new Marker({ element }).setLngLat(position).addTo(map);
    maps.current.set(pair.label, { map, marker });
    if (camera.current) map.jumpTo(camera.current);
    else camera.current = cameraOf(map);
  };
  useEffect(() => {
    for (const { marker } of maps.current.values()) marker.setLngLat([cell.longitude, cell.latitude]);
  }, [cell.longitude, cell.latitude]);
  const changeZoom = (amount) => {
    const map = maps.current.values().next().value?.map;
    if (map) map.jumpTo({ zoom: Math.max(6, Math.min(14, map.getZoom() + amount)) });
  };
  const recenter = () => {
    const map = maps.current.values().next().value?.map;
    if (map) map.jumpTo({ center: position });
  };
  return <section className="linked-maps" aria-label="Linked comparison maps">
    <p id="summary-map-description" className="sr-only">Screen reader users need focus or interaction mode for map keys; in NVDA press NVDA+Space if needed. Arrows pan; plus and minus zoom; Tab leaves. Use the grid cell ID field to choose a cell. Maps move together. Selecting a cell keeps the current map extent. Recenter cell moves all maps to your selection. Rings mark the selected location, including where records are missing.</p>
    <section className="summary-combined-legend" data-guide-target="summary-legend" aria-label="Selected cell comparison legend">
      <div className="summary-legend-graphic" aria-hidden="true"><div className="summary-class-matrix">{classes.map(([key, number]) => {
        const markers = results.flatMap((result, index) => displayBivariateClass(result.cell) === number ? [index + 1] : []);
        return <span key={key} className={markers.length ? "selected" : ""} style={{ background: colors[key] }}>{markers.length > 0 && <b>{markers.join("·")}</b>}</span>;
      })}</div><p>Pressure ↖ · Resources ↗</p></div>
      <div><h2>Selected cell across views</h2><p>Numbers match the maps; class breaks differ by view.</p><ol className="summary-legend-views">{results.map((result, index) => <li key={result.view}><span className="summary-view-number" aria-hidden="true">{index + 1}</span><div><strong><ComparisonName name={result.view}/></strong><span>{result.cell ? overlapClassText(result.cell, details?.[result.view]) : result.loading ? "Loading cell values…" : result.error ? "Comparison unavailable" : "No record in this comparison"}</span></div></li>)}</ol></div>
    </section>
    <div className="linked-map-controls" data-guide-target="summary-controls"><span>Maps move together</span><div className="linked-map-actions" role="group" aria-label="Control linked maps"><button type="button" data-guide-target="summary-zoom-in" aria-label={`Zoom ${pairs.length === 2 ? "both" : "all"} maps in`} onClick={() => changeZoom(1)}>+</button><button type="button" data-guide-target="summary-zoom-out" aria-label={`Zoom ${pairs.length === 2 ? "both" : "all"} maps out`} onClick={() => changeZoom(-1)}>−</button><button type="button" data-guide-target="summary-recenter" onClick={recenter}>Recenter cell</button></div></div>
    <div className="linked-map-grid" data-guide-target="summary-map-area" tabIndex={-1}>{pairs.map((pair, index) => <figure className="summary-map-frame" key={pair.label}>
      <figcaption><span className="summary-view-number" aria-hidden="true">{index + 1}</span><ComparisonName name={pair.label}/>{pair.label === "Fishing x Nursery Areas" && <small>VMS mapped activity, 2015–2019</small>}{pair.label === "Vessel Count x Submerged Aquatic Vegetation" && <small>AIS transits, 2025</small>}</figcaption>
      <div className="summary-map-viewport" data-guide-target="summary-map-result" tabIndex={-1}><MapView pair={pair} filter="all" visible opacity={82} basemap="light" selectedCell={{ h3_index: cellId }} initialView={camera.current || { center: position, zoom: 11 }} descriptionId="summary-map-description" diagnosticKey={pair.label} cooperativeGestures onSelect={(feature) => onSelect(feature.h3_index)} onEmptyClick={() => {}} onError={(error) => setErrors((current) => ({ ...current, [pair.label]: error }))} onReady={(map) => ready(pair, map)} onMove={syncMove}/></div>

      {errors[pair.label] && <div className="summary-map-warning"><p>Map preview could not fully load. The values below remain available.</p><button type="button" onClick={() => { const map = maps.current.get(pair.label)?.map; if (map) map.setStyle(map.getStyle(), { diff: false }); }}>Retry map preview</button></div>}
    </figure>)}</div>
    <details className="summary-reading-help"><summary>How to read and use these maps</summary><p>Move one map to move the others. Selecting another cell updates values without changing the map extent. Use Recenter cell to locate the selection. Rings mark the same location, including where records are missing.</p><p>Purple emphasizes pressure, green emphasizes resources, and dark indigo means both are high. Class breaks differ between comparisons. Value bars show position within each class.</p></details>
  </section>;
}
