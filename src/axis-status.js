import { pressureStatusText } from "./soil-ec-status.js";
import { marshPair } from "./marsh-status.js";
import { isIntegrated } from './integration-schema.js';

// Display fallback only; saved classes and availability remain unchanged.
export function displayBivariateClass(cell) {
  if (isIntegrated(cell)) return cell.presentation_bivariate_class;
  if (cell?.pair === marshPair && cell.biv_class === 0) return (Math.max(1, cell.Pressure_Level) - 1) * 3 + Math.max(1, cell.Resource_Level);
  return Number(cell?.biv_class);
}

const ecStatuses = new Set(["unrated", "partial", "rated"]);
const unavailable = {
  unrated: "No soil rating",
  "no-valid-rendered-class": "No mapped value",
  "below-2-percent-valid-tract-coverage": "Not enough data to calculate this value",
  "outside-nc-source; unavailable": "Outside source coverage",
  "marsh-no-vegetation": "No vegetation — ratio undefined",
  "marsh-no-valid-data": "No openness data",
  "marsh-no-biomass-data": "No biomass data",
  "marsh-no-habitat": "No mapped marsh habitat",
};
const statusText = {
  "valid-rendered-classes": "",
  "no-valid-rendered-class": "The VMS source map provides no usable activity category here. The missing value does not indicate zero fishing activity.",
  "valid-tract-mean": "",
  "below-2-percent-valid-tract-coverage": "Not enough vulnerability data for this cell.",
  "outside-nc-source; unavailable": "Access-site data are unavailable here. This inventory covers North Carolina.",
  "partial-source-scope; nc-va-boundary": "This cell crosses the NC/VA boundary. Access-site data cover only the North Carolina portion.",
  "recorded-access-points": "",
  "zero-recorded-points; absence-unverified": "0 recorded access sites. The inventory may be incomplete.",
  "marsh-no-vegetation": "Valid bare ground and water remain in the mapped habitat, but there is no represented vegetation denominator. This is an undefined ratio, not a measured zero or Low openness.",
  "marsh-no-valid-data": "No valid openness fractions are available within the mapped habitat here.",
  "marsh-no-biomass-data": "The biomass product has no valid value within this cell's mapped habitat. Missing data do not mean zero carbon.",
  "marsh-no-habitat": "No estuarine-emergent habitat is mapped in this cell in the fixed reference. Marsh Openness is inapplicable here, not a measured Low value.",
};

export function axisUnavailableLabel(cell, info, kind) {
  if (isIntegrated(cell)) {
    if (cell[kind+'_supported']) return '';
    const status=cell[kind+'_status'];
    return ({'no-agricultural-pixels':'No mapped agriculture','unrated':'No soil rating','no-vegetation':'No vegetation — ratio undefined','inapplicable-no-E2EM':'No mapped marsh habitat','no-mapped-habitat':'No mapped marsh habitat','no-valid-data':'No biomass data','no-valid-C-CAP-land-score; unavailable':'No valid land score','no-valid-source-pixels':'No valid source pixels','no-valid-rendered-class':'No mapped value','below-2-percent-valid-tract-coverage':'Not enough data to calculate this value'})[status] || (status?.startsWith('outside-')?'Outside source coverage':'Unavailable');
  }
  const status = cell?.[`${kind}_status`];
  if (unavailable[status]) return unavailable[status];
  const value = cell?.[kind];
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "Unavailable";
  const zeroLabel = info?.source?.[kind]?.zeroValueLabel;
  return Number(value) === 0 ? ({ Unclassified: "No mapped value", Unscored: "Not scored" }[zeroLabel] || zeroLabel || "") : "";
}

export function axisClassText(cell, info, kind) {
  const level = ["", "Low", "Medium", "High"][Number(cell?.[kind === "pressure" ? "Pressure_Level" : "Resource_Level"])];
  return axisUnavailableLabel(cell, info, kind) ? "" : level || "No data";
}

export function axisLevelText(cell, info, kind) {
  return [axisUnavailableLabel(cell, info, kind), axisClassText(cell, info, kind)].filter(Boolean).join(" · ");
}

export function axisStatusText(cell, info, kind) {
  const status = cell?.[`${kind}_status`];
  if (isIntegrated(cell)) {
    if (['unrated','partial','rated'].includes(status) && kind==='pressure') return pressureStatusText(cell,info);
    if (cell.pair===marshPair) {
      if (!cell[kind+'_supported']) return kind==='pressure' ? (status==='no-vegetation'?'Valid unvegetated area remains, but the vegetation denominator is zero. The ratio is undefined, not measured Low.':'No applicable valid openness measurement is available in mapped habitat.') : 'No valid biomass measurement is available here; missing data do not mean zero carbon.';
      return kind==='pressure' ? `Openness uses ${Number(cell.valid_ha).toLocaleString('en-US',{maximumSignificantDigits:4})} ha of valid ground within mapped habitat; biomass has its own valid-data domain.` : `Biomass is averaged over ${Number(cell.biomass_valid_ha).toLocaleString('en-US',{maximumSignificantDigits:4})} ha of independently valid ground.`;
    }
    const notes={
      'defined':'Computed on the indicator’s stated valid-data domain.',
      'no-vegetation':'The vegetation denominator is zero; openness is undefined, not measured Low.',
      'inapplicable-no-E2EM':'No applicable mapped estuarine-emergent habitat is present.',
      'no-valid-source-pixels':'No valid source pixels support this measurement. The retained raw value is not an observed zero.',
      'valid-source-count-sum':'Mapped transit counts are not unique vessels or a complete census of boating.',
      'defined-on-computational-support; source-scope-qualified':'Computational support does not establish complete source coverage or confirmed real-world absence.',
      'no-agricultural-pixels':'No agricultural pixels contribute an EC denominator; salinity is unavailable.',
      'outside-nc-source; unavailable':'This source covers North Carolina; the resource measurement is unavailable outside that scope.',
      'partial-source-scope; nc-va-boundary':'This cell crosses the NC/VA boundary. Resource data cover only its North Carolina portion.',
      'zero-mapped-designation; source-scope-unverified':'No nursery designation is recorded here; source scope and real-world absence remain qualified.',
      'mapped-nursery-designation':'Mapped nursery designation does not establish complete habitat coverage.',
      'no-tagged-transect-neighborhood-not-observed-zero':'No tagged-transect length contributes to this neighborhood. This does not establish no erosion.',
      'outside-nc-source; scientifically-unavailable':'Outside the North Carolina administrative source scope; the retained raw value is scientifically unavailable.',
      'erosion-transect-presence-neighborhood':'Tagged-transect neighborhood length describes mapped presence, not retreat severity.',
      'valid-C-CAP-land-score':'Mean of valid ordinal C-CAP land scores 1–9; codes 0 and 10 are excluded.',
      'no-valid-C-CAP-land-score; unavailable':'No valid C-CAP land-score pixels support a resource estimate.',
      'mapped-unconnected-low2ft-proxy':'The historical low-lying-area proxy is hydrologically unconnected; it is not observed flooding or connected inundation.',
      'zero-mapped-unconnected-low2ft; not-hazard-absence':'Zero mapped proxy records do not establish absence of flooding or hazard.',
      'outside-nc-administrative-source-scope; unavailable':'Outside the North Carolina administrative source scope; pressure is unavailable.',
      'zero-national-network-records; real-world-completeness-unverified':'Zero retained national network records do not establish absence of ferry activity.',
      'mapped-national-network-record':'This unitless route/terminal record proxy does not measure service failure.',
    };
    if (notes[status]) return notes[status];
  }
  const area = value => Number(value).toLocaleString("en-US", { maximumSignificantDigits: 4 });
  if (status === "valid-marsh-openness") return `Openness data cover ${area(cell.uvvr_valid_ha)} ha of ${area(cell.habitat_ha)} ha mapped marsh habitat in this cell.`;
  if (status === "valid-marsh-biomass") return `Biomass data cover ${area(cell.biomass_valid_ha)} ha of ${area(cell.biomass_habitat_ha)} ha mapped marsh habitat in this cell. The average uses this area with valid data.`;
  if (kind === "pressure" && ecStatuses.has(status)) return pressureStatusText(cell, info);
  if (status) return statusText[status] ?? "Source measurement status needs review.";
  const value = cell?.[kind];
  if (value == null || value === "" || Number(value) !== 0) return "";
  return info?.source?.[kind]?.zeroValueLabel === "Unclassified"
    ? statusText["no-valid-rendered-class"] : info?.source?.[kind]?.zeroStatus || "";
}

export function overlapClassText(cell, info) {
  return ["pressure", "resource"].some(kind => axisUnavailableLabel(cell, info, kind))
    ? `Pressure: ${axisLevelText(cell, info, "pressure")}; resources: ${axisLevelText(cell, info, "resource")}`
    : cell.biv_label;
}
