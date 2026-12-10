import React from "react";
import { formatCellCoordinates } from "./cell-coordinates.js";

export function CellCoordinates({ latitude, longitude }) {
  const location = formatCellCoordinates(latitude, longitude);
  return location ? <><span aria-hidden="true">{location.compact}</span><span className="sr-only">{location.spoken}</span></> : null;
}
