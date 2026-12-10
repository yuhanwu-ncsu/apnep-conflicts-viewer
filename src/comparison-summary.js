import { marshPair, validMarshRecord } from "./marsh-status.js";
import { isIntegrated, validIntegratedRecord, displayIncluded } from './integration-schema.js';

// Counts describe exported map records, including retained records with an unavailable axis.
export function countComparisonCells(rows, regionCells) {
  rows=rows.filter(displayIncluded);
  const ids = new Set();
  const result = { regionCells, mappedCells: rows.length, pressureHighCells: 0, resourceHighCells: 0, highHighCells: 0 };
  for (const row of rows) {
    if (!row.h3_index || ids.has(row.h3_index)) throw Error('Duplicate or missing summary cell ID');
    ids.add(row.h3_index);
    const p = Number(row.Pressure_Level), r = Number(row.Resource_Level), b = Number(row.biv_class);
    if (isIntegrated(row) ? !validIntegratedRecord(row) : row.pair === marshPair ? !validMarshRecord(row) : ![p, r].every(value => Number.isInteger(value) && value >= 1 && value <= 3) || b !== (p - 1) * 3 + r) throw Error('Invalid summary class');
    if (p === 3) result.pressureHighCells++;
    if (r === 3) result.resourceHighCells++;
    if (b === 9) result.highHighCells++;
  }
  summaryPercentages(result);
  return result;
}

export function summaryPercentages(summary) {
  const {regionCells: total, mappedCells: n, pressureHighCells: p, resourceHighCells: r, highHighCells: h} = summary;
  if (![total,n,p,r,h].every(Number.isSafeInteger) || total <= 0 || n < 0 || n > total || p < 0 || r < 0 || h < 0 || p > n || r > n || h > Math.min(p,r)) throw Error('Invalid summary counts');
  return [100 * n / total, n ? 100 * p / n : 0, n ? 100 * r / n : 0, n ? 100 * h / n : 0];
}

export function summaryMetric(summary, index) {
  if (!Number.isInteger(index) || index < 0 || index > 3) throw Error('Invalid profile metric');
  const value = summaryPercentages(summary)[index];
  const count = [summary.mappedCells, summary.pressureHighCells, summary.resourceHighCells, summary.highHighCells][index];
  return {value, regionShare: 100 * count / summary.regionCells};
}
