export const marshPair = "Marsh Openness x Biomass Carbon";

const nonnegative = value => Number.isFinite(value) && value >= 0;
const close = (a, b) => Math.abs(a - b) <= 1e-7 + 1e-9 * Math.max(Math.abs(a), Math.abs(b));

// Undefined ratios and missing carbon must survive JSON validation without becoming zero.
export function validMarshRecord(row) {
  if (row.pair !== marshPair) return false;
  const { habitat_ha: habitat, uvvr_valid_ha: valid, uvvr_vegetation_ha: vegetation, uvvr_unvegetated_ha: open,
    uvvr_zero_vegetation_ha: zero, biomass_habitat_ha: bioHabitat, biomass_valid_ha: bioValid } = row;
  if (![habitat, valid, vegetation, open, zero, bioHabitat, bioValid].every(nonnegative) || habitat <= 0 || bioHabitat <= 0) return false;
  if (valid > habitat + 1e-6 || bioValid > bioHabitat + 1e-6 || zero > valid + 1e-6 || Math.abs(open + vegetation - valid) > 1e-7 + 1e-6 * valid) return false;
  const pressureDefined = valid > 0 && vegetation > 0;
  if (pressureDefined) {
    if (row.pressure_status !== "valid-marsh-openness" || !nonnegative(row.pressure) || !close(row.pressure, open / vegetation)) return false;
  } else if (row.pressure !== null || row.pressure_status !== (valid > 0 ? "marsh-no-vegetation" : "marsh-no-valid-data")) return false;
  const resourceDefined = bioValid > 0;
  if (resourceDefined) {
    if (row.resource_status !== "valid-marsh-biomass" || !nonnegative(row.resource) || !nonnegative(row.biomass_stock_MgC) || !close(row.biomass_stock_MgC, row.resource * bioValid * .01)) return false;
  } else if (row.resource !== null || row.biomass_stock_MgC !== null || row.resource_status !== "marsh-no-biomass-data") return false;
  const p = row.Pressure_Level, r = row.Resource_Level;
  if (!(pressureDefined ? Number.isInteger(p) && p >= 1 && p <= 3 : p === 0)) return false;
  if (!(resourceDefined ? Number.isInteger(r) && r >= 1 && r <= 3 : r === 0)) return false;
  return row.biv_class === (pressureDefined && resourceDefined ? (p - 1) * 3 + r : 0);
}
