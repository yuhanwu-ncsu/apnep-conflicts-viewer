import { spokenComparisonName } from "./comparison-name.js";
import React, { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { Map as MapLibreMap, Marker } from "maplibre-gl";
import { filterFields } from "./results.js";
import { marshPair } from "./marsh-status.js";
import { KeyboardCellExplorer } from "./keyboard-cell-explorer.prototype.jsx";

export function MapKeyboardHelp({ map, id, alternative = "Use Data table to select a cell." }) {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!map) return;
    const canvas = map.getCanvas();
    const focus = () => setFocused(true), blur = () => setFocused(false);
    setFocused(document.activeElement === canvas);
    canvas.addEventListener("focus", focus); canvas.addEventListener("blur", blur);
    return () => { canvas.removeEventListener("focus", focus); canvas.removeEventListener("blur", blur); };
  }, [map]);
  return <p id={id} className="sr-only map-navigation-status" aria-live="polite" aria-atomic="true">{focused ? `Map keyboard controls: screen reader users need focus or interaction mode. In NVDA, press NVDA+Space if needed. Arrows pan; plus and minus zoom; Tab leaves the map. ${alternative}` : ""}</p>;
}

export const colors = { LL: "#f2f2f2", LM: "#ced996", LH: "#a9bf39", ML: "#dbb6e8", MM: "#ad9d91", MH: "#7d926d", HL: "#c47add", HM: "#7b72ab", HH: "#5064a0" };
export const homeView = { center: [-76.66, 35.28], zoom: 8.1 };

function featureFilter(pair, filter) {
  const base = ["==", ["get", "pair"], pair.pair];
  const condition = filterFields[filter];
  return condition ? ["all", base, ["==", ["get", condition[0]], condition[1]]] : base;
}


export const MapView = forwardRef(function MapView({ pair, measurementInfo, filter, onSelect, onEmptyClick, onError, selectedCell, basemap, visible, opacity, cellExplorer = false, initialView = homeView, descriptionId = "map-description", diagnosticKey = "main", onReady, onMove, cooperativeGestures = false }, forwardedRef) {
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const element = useRef(null);
  const map = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const keyboardHelpId = useId();
  const explorationAvailable = Boolean(cellExplorer && visible && loaded && pair);
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const opacityRef = useRef(opacity);
  opacityRef.current = opacity;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onEmptyClickRef = useRef(onEmptyClick);
  onEmptyClickRef.current = onEmptyClick;
  useImperativeHandle(forwardedRef, () => map.current, [loaded]);

  useEffect(() => {
    const instance = new MapLibreMap({
      container: element.current,
      center: initialView.center,
      zoom: initialView.zoom,
      bearing: initialView.bearing || 0,
      pitch: initialView.pitch || 0,
      cooperativeGestures,
      style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>' } }, layers: [{ id: "basemap", type: "raster", source: "osm", paint: { "raster-saturation": -1, "raster-brightness-min": 0.32 } }] },
    });
    // Collapse once on entry to the compact layout; leave the user's subsequent toggle alone.
    let creditsWereCompact = false;
    const fitCredits = () => {
      const compact = window.matchMedia("(max-width:759px), (max-width:1100px) and (orientation:portrait)").matches;
      const attribution = instance.getContainer().querySelector(".maplibregl-ctrl-attrib");
      if (compact && !creditsWereCompact && attribution?.classList.contains("maplibregl-compact-show")) {
        attribution.querySelector(".maplibregl-ctrl-attrib-button")?.click();
      }
      creditsWereCompact = compact;
    };
    instance.on("load", fitCredits);
    instance.on("resize", fitCredits);
    map.current = instance;
    if (diagnosticKey === "main") instance.getCanvas().setAttribute("data-guide-target", "map-canvas");
    if (import.meta.env.DEV) {
      if (diagnosticKey === "main") window.__apnepMap = instance;
      else (window.__apnepSummaryMaps ||= {})[diagnosticKey] = instance;
    }
    const failures = new Map();
    const failureKey = (event) => `${event.sourceId || "map"}:${event.tile?.tileID?.toString() || ""}`;
    const reportFailure = () => onError(failures.values().next().value || null);
    instance.on("error", (event) => {
      if (import.meta.env.DEV && diagnosticKey === "main") window.__apnepMapError = event.error?.message || String(event.error);
      const message = event.sourceId === "osm" ? "Some background map tiles could not load. Comparison cells and the Data table remain available."
        : event.sourceId === "hexes" ? "Some comparison cells could not load. Use the Data table for their values, or retry the map."
        : "The map encountered a loading error. Use the Data table or retry the map.";
      failures.set(failureKey(event), { sourceId: event.sourceId, message });
      reportFailure();
    });
    instance.on("sourcedata", (event) => {
      if (event.sourceDataType === "metadata") {
        for (const [key, failure] of failures) if (failure.sourceId === event.sourceId) failures.delete(key);
        reportFailure();
      } else if (event.tile?.state === "loaded" && failures.delete(failureKey(event))) reportFailure();
    });
    instance.on("load", () => { setLoaded(true); onReadyRef.current?.(instance); });
    instance.on("move", () => onMoveRef.current?.(instance));
    instance.on("click", "conflicts", (event) => { const accepted = onSelectRef.current({ ...event.features[0].properties, mapPosition: [event.lngLat.lng, event.lngLat.lat] }, true); if (accepted !== false) instance.getCanvas().dispatchEvent(new CustomEvent("guide-cell-selected", { bubbles: true })); });
    instance.on("click", (event) => {
      if (!instance.getLayer("conflicts")) return;
      if (!instance.queryRenderedFeatures(event.point, { layers: ["conflicts"] }).length) onEmptyClickRef.current();
    });
    instance.on("mouseenter", "conflicts", () => { instance.getCanvas().style.cursor = "pointer"; });
    instance.on("mousemove", "conflicts", (event) => {
      const id = event.features[0]?.properties.h3_index;
      if (id && instance.getLayer("hover-cell-outline")) instance.setFilter("hover-cell-outline", ["==", ["get", "h3_index"], id]);
    });
    instance.on("mouseleave", "conflicts", () => {
      instance.getCanvas().style.cursor = "";
      if (instance.getLayer("hover-cell-outline")) instance.setFilter("hover-cell-outline", ["==", ["get", "h3_index"], "__no_selection__"]);
    });
    const resize = new ResizeObserver(() => instance.resize());
    resize.observe(element.current);
    return () => {
      resize.disconnect();
      onReadyRef.current?.(null);
      instance.remove();
      map.current = null;
      if (import.meta.env.DEV) {
        if (diagnosticKey === "main") delete window.__apnepMap;
        else delete window.__apnepSummaryMaps?.[diagnosticKey];
      }
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!loaded || !pair || !instance?.isStyleLoaded()) return;
    for (const layer of ["keyboard-cell-outline", "selected-cell-outline", "selected-cell-casing", "hover-cell-outline", "conflicts"]) if (instance.getLayer(layer)) instance.removeLayer(layer);
    if (instance.getSource("hexes")) instance.removeSource("hexes");
    const slug = pair.tileSlug || pair.file.split("/").pop().replace(/\.geojson$/, "");
    const tiles = new URL(`./tiles/${slug}/`, document.baseURI).href + "{z}/{x}/{y}.pbf";
    instance.addSource("hexes", { type: "vector", tiles: [tiles], bounds: pair.bounds, minzoom: 6, maxzoom: 12 });
    const colorClass = pair.schema_version === 'all8-r02-v1' ? ['get','presentation_bivariate_class'] : pair.label === marshPair
      ? ["+", ["*", ["-", ["max", 1, ["coalesce", ["get", "Pressure_Level"], 0]], 1], 3], ["max", 1, ["coalesce", ["get", "Resource_Level"], 0]]]
      : ["get", "biv_class"];
    instance.addLayer({
      id: "conflicts", type: "fill", source: "hexes", "source-layer": "conflict_hexes",
      filter: featureFilter(pair, filterRef.current),
      layout: { visibility: visibleRef.current ? "visible" : "none" },
      paint: { "fill-color": ["match", colorClass, 1, colors.LL, 2, colors.LM, 3, colors.LH, 4, colors.ML, 5, colors.MM, 6, colors.MH, 7, colors.HL, 8, colors.HM, 9, colors.HH, "#ccc"], "fill-opacity": opacityRef.current / 100, "fill-outline-color": "rgba(80,85,90,.2)" },
    });
    instance.addLayer({ id: "hover-cell-outline", type: "line", source: "hexes", "source-layer": "conflict_hexes", filter: ["==", ["get", "h3_index"], "__no_selection__"], paint: { "line-color": "#f8fbfc", "line-width": 3, "line-opacity": 0.72, "line-blur": 0.8 } });
    instance.addLayer({ id: "selected-cell-casing", type: "line", source: "hexes", "source-layer": "conflict_hexes", filter: ["==", ["get", "h3_index"], selectedCell?.h3_index || "__no_selection__"], paint: { "line-color": "#f8fafc", "line-width": 5, "line-opacity": 0.88, "line-blur": 0.45 } });
    instance.addLayer({ id: "selected-cell-outline", type: "line", source: "hexes", "source-layer": "conflict_hexes", filter: ["==", ["get", "h3_index"], selectedCell?.h3_index || "__no_selection__"], paint: { "line-color": "#173f5f", "line-width": 3, "line-opacity": 1 } });
    instance.addLayer({ id: "keyboard-cell-outline", type: "line", source: "hexes", "source-layer": "conflict_hexes", filter: ["==", ["get", "h3_index"], "__no_selection__"], paint: { "line-color": "#884100", "line-width": 4, "line-dasharray": [2, 1] } });
  }, [loaded, pair]);

  useEffect(() => {
    const instance = map.current;
    if (instance?.getLayer("conflicts") && pair) instance.setFilter("conflicts", featureFilter(pair, filter));
  }, [filter, pair]);

  useEffect(() => {
    const instance = map.current;
    const filter = ["==", ["get", "h3_index"], selectedCell?.h3_index || "__no_selection__"];
    for (const layer of ["selected-cell-casing", "selected-cell-outline"]) if (instance?.getLayer(layer)) instance.setFilter(layer, filter);
  }, [selectedCell, loaded]);

  useEffect(() => {
    if (!loaded || !visible || selectedCell?.availability !== "missing") return;
    const position = selectedCell.longitude != null ? [selectedCell.longitude, selectedCell.latitude] : selectedCell.mapPosition;
    if (!position) return;
    const element = document.createElement("span");
    element.className = "summary-cell-marker selected-location-marker";
    element.setAttribute("aria-hidden", "true");
    const marker = new Marker({ element }).setLngLat(position).addTo(map.current);
    return () => marker.remove();
  }, [loaded, selectedCell, visible]);

  useEffect(() => {
    const instance = map.current;
    if (!instance?.getLayer("basemap")) return;
    const paint = basemap === "streets" ? { "raster-saturation": 0, "raster-brightness-min": 0 } : basemap === "dark" ? { "raster-saturation": -1, "raster-brightness-min": 0, "raster-brightness-max": 0.48 } : { "raster-saturation": -1, "raster-brightness-min": 0.32, "raster-brightness-max": 1 };
    for (const [key, value] of Object.entries(paint)) instance.setPaintProperty("basemap", key, value);
  }, [basemap, loaded]);

  useEffect(() => {
    if (map.current?.getLayer("conflicts")) map.current.setPaintProperty("conflicts", "fill-opacity", opacity / 100);
  }, [opacity]);

  useEffect(() => {
    for (const layer of ["conflicts", "selected-cell-casing", "selected-cell-outline", "hover-cell-outline", "keyboard-cell-outline"]) {
      if (map.current?.getLayer(layer)) map.current.setLayoutProperty(layer, "visibility", visible ? "visible" : "none");
    }
  }, [visible, loaded, pair]);

  useEffect(() => {
    if (!map.current) return;
    const canvas = map.current.getCanvas();
    canvas.setAttribute("aria-label", `${spokenComparisonName(pair?.label || "Comparison")} interactive map`);
    canvas.setAttribute("aria-describedby", [descriptionId, explorationAvailable && keyboardHelpId, explorationAvailable && `${keyboardHelpId}-status`].filter(Boolean).join(" "));
  }, [pair, descriptionId, explorationAvailable, keyboardHelpId]);
  return <><div ref={element} className="map" />{!explorationAvailable && <MapKeyboardHelp id={`${keyboardHelpId}-navigation`} map={loaded ? map.current : null} alternative={diagnosticKey === "main" ? "Use Data table to select a cell." : "Use the grid cell ID field to choose a cell."}/>}<p className="map-keyboard-hint" aria-hidden="true"><strong>Hint:</strong> Map focused · <span className="map-hint-action"><kbd>Arrows</kbd> pan</span> · <span className="map-hint-action"><kbd>+</kbd> / <kbd>−</kbd> zoom</span> · {explorationAvailable && <><span className="map-hint-action"><kbd>Enter</kbd> explores</span> · </>}<span className="map-hint-action"><kbd>Tab</kbd> leaves</span></p>{explorationAvailable && <KeyboardCellExplorer key={`${pair.label}:${filter}`} helpId={keyboardHelpId} map={map.current} info={measurementInfo} pair={pair} filter={filter} selectedCell={selectedCell} onSelect={(cell) => onSelectRef.current(cell, true)}/>}</>;
});
