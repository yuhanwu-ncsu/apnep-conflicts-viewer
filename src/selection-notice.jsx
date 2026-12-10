import { ComparisonName } from "./comparison-name.jsx";
import { CellCoordinates } from "./cell-coordinates.jsx";
import React from "react";

export function MissingSelectionNotice({ cell, comparison, onDeselect }) {
  const latitude = cell.latitude ?? cell.mapPosition?.[1];
  const longitude = cell.longitude ?? cell.mapPosition?.[0];
  return <div className="selection-notice selection-filter-notice selection-missing-notice">
    <div className="selection-notice-heading"><span aria-hidden="true">ⓘ</span><strong>No record in this comparison</strong></div>
    <p>Cell <code>{cell.h3_index}</code> remains selected in <ComparisonName name={comparison}/>.
      {Number.isFinite(latitude) && Number.isFinite(longitude) && <> Location: <CellCoordinates latitude={latitude} longitude={longitude}/></>}</p>
    <p>This can reflect data coverage or records omitted from this comparison. A missing record is different from a measured zero.</p>
    <button type="button" onClick={onDeselect}>Deselect cell</button>
  </div>;
}
