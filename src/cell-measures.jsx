import React from "react";
import { axisStatusText, axisUnavailableLabel, axisClassText } from "./axis-status.js";
import { isIntegrated } from './integration-schema.js';

export const formatValue = (value, decimals = 2) => value == null || value === "" || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString("en-US", { maximumFractionDigits: decimals });
export const levelNames = ["", "Low", "Medium", "High"];
const popupColors = [["#cbd5e1", "#dab6e9", "#c579db"], ["#cbd5e1", "#ced995", "#a8be38"]];

export function CellMeasures({ cell, info }) {
  const measures = [
    { key: "pressure", name: info?.source?.pressure?.label?.replace(/^Pressure — /, "") || cell.pressure_name || "Pressure", value: cell.pressure, level: Number(cell.Pressure_Level), unit: info?.pressureUnit, color: popupColors[0] },
    { key: "resource", name: info?.source?.resource?.label?.replace(/^Resource — /, "") || cell.resource_name || "Resource", value: cell.resource, level: Number(cell.Resource_Level), unit: info?.resourceUnit, color: popupColors[1] },
  ];
  return <div className="cell-measures">
    {isIntegrated(cell)&&!cell.display_included&&<p className="popup-measure-context">This canonical cell is outside the provisional map display scope. Its retained values and availability are shown here; exclusion from the map does not establish missing scientific support.</p>}
    {measures.map((item) => {
      const role = item.key === "pressure" ? "Pressure" : "Resource";
      const unavailable = axisUnavailableLabel(cell, info, item.key);
      const status = axisStatusText(cell, info, item.key);
      const level = item.level, low = Number(info?.breaks?.[`${item.key}_break_low`]), high = Number(info?.breaks?.[`${item.key}_break_high`]), max = Number(info?.max?.[item.key]);
      const start = level === 1 ? 0 : level === 2 ? low : high, end = level === 1 ? low : level === 2 ? high : max, value = Number(item.value);
      const valid = !unavailable && level >= 1 && level <= 3 && Number.isFinite(value) && Number.isFinite(start) && Number.isFinite(end) && end > start;
      const percent = valid ? Math.max(0, Math.min(100, 100 * (value - start) / (end - start))) : 0;
      const color = item.color[level - 1] || "#94a3b8";
      return <section className="popup-measure" key={item.key}>
        <div className="popup-measure-head"><span className={`popup-measure-name ${item.key}`}>{item.name === role ? role : `${role} — ${item.name}`}</span>{!unavailable && <span className="popup-measure-level"><span className="sr-only">. Level: </span><i style={{ background: color }} />{axisClassText(cell, info, item.key)}</span>}</div>
        <div className={`popup-measure-value${unavailable ? " is-missing" : ""}`}><strong>{unavailable || formatValue(item.value, info?.[`${item.key}Decimals`] ?? 2)}</strong>{!unavailable && item.unit && <span className="popup-measure-unit">{<><span aria-hidden="true"> {item.unit}</span><span className="sr-only"> {item.unit.replaceAll("%", "percent")}</span></>}</span>}</div>
        {(info?.source?.[item.key]?.valueDescription || info?.source?.[item.key]?.description) && <p className="popup-measure-context">{(info.source[item.key].valueDescription || info.source[item.key].description).replace(/\s*↗(?:\s*·\s*↗)?\s*$/, "")}</p>}
        {status && <p className="popup-measure-context">{status}</p>}
        {valid && <div className="measure-range"><div className="popup-value-track" role="img" aria-label={`${item.name}: ${levelNames[level]} class range ${formatValue(start)} to ${formatValue(end)}${item.unit ? ` ${item.unit.replaceAll("%", "percent")}` : ""}; value ${formatValue(value)}`}><div className="popup-value-fill" aria-hidden="true" style={{ width: `${percent}%`, background: color }}/><span className="popup-value-marker" aria-hidden="true" style={{ left: `${percent}%`, borderColor: color }}/></div><div className="popup-range" aria-hidden="true"><span>{formatValue(start)}</span><span>{formatValue(end)}</span></div></div>}

      </section>;
    })}
    {measures.filter(item => axisUnavailableLabel(cell, info, item.key)).length === 1 && measures.some(item => !axisUnavailableLabel(cell, info, item.key) && Number(item.value) > 0) && <p className="popup-measure-context">This cell is included in the comparison because the other measure has a mapped value.</p>}
  </div>;
}
