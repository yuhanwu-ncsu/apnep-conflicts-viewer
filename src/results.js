import { marshPair, validMarshRecord } from "./marsh-status.js";
import { isIntegrated, validIntegratedRecord, displayIncluded } from './integration-schema.js';

export const filterFields = {
  pressure: ["Pressure_Level", 3],
  resource: ["Resource_Level", 3],
  conflict: ["biv_class", 9],
};

export function validateResults(records, expectedSchema) {
  if (!Array.isArray(records) || !records.every((row) => row && typeof row.h3_index === "string" && /^[0-9a-f]{15}$/i.test(row.h3_index) && [row.latitude, row.longitude].every(Number.isFinite) && Math.abs(row.latitude)<=90 && Math.abs(row.longitude)<=180 && (isIntegrated(row) ? validIntegratedRecord(row) : row.pair === marshPair ? validMarshRecord(row) : Number.isFinite(row.resource) && validPressure(row)))) {
    throw new Error("Invalid cell data");
  }
  if (new Set(records.map(row=>row.h3_index)).size!==records.length) throw new Error('Duplicate cell data');
  if (expectedSchema && records.some(row=>row.schema_version!==expectedSchema)) throw new Error('Cell data package does not match metadata');
  return records;
}

function validPressure(row) {
  if (row.pressure_status === undefined) return Number.isFinite(row.pressure);
  if (row.pressure_status === 'valid-rendered-classes' || row.pressure_status === 'no-valid-rendered-class') {
    if (!Number.isInteger(row.valid_pixels) || row.valid_pixels < 0) return false;
    return row.pressure_status === 'valid-rendered-classes'
      ? row.valid_pixels > 0 && Number.isFinite(row.pressure) && row.pressure >= 1 && row.pressure <= 5
      : row.valid_pixels === 0 && row.pressure === 0;
  }
  if (row.pressure_status === 'valid-tract-mean' || row.pressure_status === 'below-2-percent-valid-tract-coverage') {
    const coverage = row.svi_valid_area_fraction;
    // Overlay arithmetic may put a full-coverage fraction just above one.
    if (!Number.isFinite(coverage) || coverage < 0 || coverage > 1 + 1e-9) return false;
    return row.pressure_status === 'valid-tract-mean'
      ? coverage >= .02 && Number.isFinite(row.pressure) && row.pressure >= 0 && row.pressure <= 100
      : coverage < .02 && row.pressure === 0;
  }
  if (!['unrated', 'partial', 'rated'].includes(row.pressure_status)) return false;
  const {cropland_pixels: crop, rated_pixels: rated, ge2_pixels: saline} = row;
  if (![crop, rated, saline].every(Number.isInteger) || crop <= 0 || saline < 0 || saline > rated || rated > crop) return false;
  if (rated === 0) return row.pressure_status === 'unrated' && row.pressure === null;
  return row.pressure_status === (rated < crop ? 'partial' : 'rated') && Number.isFinite(row.pressure) && Math.abs(row.pressure - 100 * saline / rated) < 1e-9;
}

export function matchesFilter(row, filter) {
  const condition = filterFields[filter];
  return !condition || Number(row[condition[0]]) === condition[1];
}

export function filterResults(records, filter, search, includeExcluded = false) {
  const query = search.trim().toLowerCase();
  return records.filter((row) => (includeExcluded || displayIncluded(row) || query===row.h3_index.toLowerCase()) && matchesFilter(row, filter) && row.h3_index.toLowerCase().includes(query));
}

export function distanceKm(row, location) {
  const radians = Math.PI / 180;
  const latitude = (row.latitude - location[1]) * radians;
  const longitude = (row.longitude - location[0]) * radians;
  const a = Math.sin(latitude / 2) ** 2 + Math.cos(location[1] * radians) * Math.cos(row.latitude * radians) * Math.sin(longitude / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}


// Use cell centers, not tile availability; corners are captured before hiding the map.
export function cellWithinMapArea(row, corners) {
  if (!corners?.length) return false;
  const mercator = latitude => Math.log(Math.tan(Math.PI / 4 + Math.max(-85.05112878, Math.min(85.05112878, latitude)) * Math.PI / 360));
  const x = row.longitude + 360 * Math.round((corners[0][0] - row.longitude) / 360), y = mercator(row.latitude);
  let inside = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [ax, latitudeA] = corners[j], [bx, latitudeB] = corners[i];
    const ay = mercator(latitudeA), by = mercator(latitudeB);
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (Math.abs(cross) < 1e-9 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return true;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}
