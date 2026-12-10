const summaries = {
  "Pressure — Marsh Openness": "Open water and bare ground relative to vegetated area within mapped marsh habitat. Higher ratios indicate a more open marsh.",
  "Resource — Biomass Carbon": "Estimated peak plant carbon above and below ground, averaged per square metre of ground with valid data within mapped marsh habitat.",
};

export function sourceOverviewText(source) {
  return (summaries[source?.label] || source?.valueDescription || source?.description || "").replaceAll("this cell", "each grid cell");
}
