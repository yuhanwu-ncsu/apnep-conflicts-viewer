export function pressureLevelText(cell) {
  return cell?.pressure_status === 'unrated' ? 'EC unavailable' : ['', 'Low', 'Medium', 'High'][Number(cell?.Pressure_Level)] || 'no data';
}

export function pressureStatusText(cell, info) {
  if (!cell?.pressure_status) return '';
  const pixelArea = info?.source?.pressure?.pixelAreaM2;
  const area = (count) => (count * pixelArea / 10000).toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const hasArea = Number.isFinite(pixelArea) && pixelArea > 0 && Number.isInteger(cell.cropland_pixels) && cell.cropland_pixels > 0;
  if (cell.pressure_status === 'unrated') return `Soil salinity ratings are unavailable for ${hasArea ? `${area(cell.cropland_pixels)} hectares of mapped agricultural land` : 'this agricultural land'}. A missing rating is not a measured zero.`;
  if (![cell.rated_pixels, cell.cropland_pixels].every(Number.isFinite) || cell.cropland_pixels <= 0) return 'EC coverage is unavailable.';
  const coverage = (100 * cell.rated_pixels / cell.cropland_pixels).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const support = hasArea && Number.isInteger(cell.ge2_pixels) ? `Mapped soil salinity: ${area(cell.ge2_pixels)} hectares of ${area(cell.rated_pixels)} rated agricultural hectares. ` : '';
  return `${support}${cell.ge2_pixels === 0 ? 'Available soil ratings are below the salinity threshold. ' : ''}Soil ratings cover ${coverage}% of mapped agricultural land.${cell.pressure_status === 'partial' ? ' Partial coverage.' : ''}`;
}
