export const integrationSchema = 'all8-r02-v1';
export const isIntegrated = row => row?.schema_version === integrationSchema;
export const displayIncluded = row => !isIntegrated(row) || row.display_included;
const supportedStatuses={
 pressure:new Set(['rated','partial','valid-source-count-sum','valid-rendered-classes','valid-tract-mean','no-tagged-transect-neighborhood-not-observed-zero','erosion-transect-presence-neighborhood','mapped-unconnected-low2ft-proxy','zero-mapped-unconnected-low2ft; not-hazard-absence','defined']),
 resource:new Set(['defined-on-computational-support; source-scope-qualified','mapped-nursery-designation','partial-source-scope; nc-va-boundary','zero-mapped-designation; source-scope-unverified','recorded-access-points','zero-recorded-points; absence-unverified','valid-C-CAP-land-score','mapped-national-network-record','zero-national-network-records; real-world-completeness-unverified','defined'])
};
const missingStatuses={
 pressure:new Set(['no-agricultural-pixels','unrated','no-valid-source-pixels','no-valid-rendered-class','below-2-percent-valid-tract-coverage','outside-nc-source; scientifically-unavailable','outside-nc-administrative-source-scope; unavailable','inapplicable-no-E2EM','no-vegetation']),
 resource:new Set(['outside-nc-source; unavailable','no-valid-C-CAP-land-score; unavailable','no-mapped-habitat','no-valid-data'])
};

// Scientific availability and presentation colors are separate trust-boundary fields.
export function validIntegratedRecord(row) {
  if (!isIntegrated(row) || typeof row.display_included !== 'boolean' || typeof row.joint_eligible !== 'boolean') return false;
  for (const [axis, field] of [['pressure','Pressure_Level'],['resource','Resource_Level']]) {
    const value=row[axis], supported=row[axis+'_supported'], level=row[field];
    if (typeof supported !== 'boolean' || typeof row[axis+'_status'] !== 'string' || !row[axis+'_status'] || !(value===null || Number.isFinite(value))) return false;
    if (!(supported?supportedStatuses[axis]:missingStatuses[axis]).has(row[axis+'_status'])) return false;
    if (!Number.isInteger(level) || level<0 || level>3 || supported !== (level>0)) return false;
    if (supported && (value===null || value<0 || (value===0 && level!==1))) return false;
    if (row['presentation_'+axis+'_class']!==Math.max(1,level)) return false;
  }
  if (['rated','partial','unrated'].includes(row.pressure_status)) {
    const {cropland_pixels:crop,rated_pixels:rated,ge2_pixels:saline}=row;
    if (![crop,rated,saline].every(Number.isInteger)||crop<=0||rated<0||rated>crop||saline<0||saline>rated) return false;
    if (rated===0 ? row.pressure_status!=='unrated' : row.pressure_status!==(rated<crop?'partial':'rated') || Math.abs(row.pressure-100*saline/rated)>1e-9) return false;
  }
  if (row.pressure_status==='valid-rendered-classes' && (row.pressure<1||row.pressure>5)) return false;
  if (row.pressure_status==='valid-tract-mean' && (row.pressure<0||row.pressure>100)) return false;
  if (['valid-tract-mean','below-2-percent-valid-tract-coverage'].includes(row.pressure_status) && row.coverage_fraction!==undefined) {
    if (!Number.isFinite(row.coverage_fraction)||row.coverage_fraction<0||row.coverage_fraction>1+1e-9||row.pressure_supported!==(row.coverage_fraction>=.02)) return false;
  }
  const p=row.Pressure_Level,r=row.Resource_Level,joint=p>0&&r>0;
  return row.joint_eligible===joint && row.biv_class===(joint?(p-1)*3+r:0)
    && row.presentation_bivariate_class===(Math.max(1,p)-1)*3+Math.max(1,r)
    && row.presentation_fallback_used===!joint;
}
