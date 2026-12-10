// Display names are separate from stable comparison keys and URL slugs.
export function comparisonName(name = "") {
  return name.replace(/^Salinity(?= x | × | and |$)/, "Soil Salinity").replaceAll(" x ", " × ");
}
export function spokenComparisonName(name = "") {
  return comparisonName(name).replaceAll(" × ", " and ");
}
