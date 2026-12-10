import { comparisonName } from "./comparison-name.js";
import { projectContact } from "./project-contact.js";

const guidance = [
  { kind: "methods", title: "Methods & data quality", text: "Learn how measurements, class breaks and data coverage shape each comparison.", searchText: "Interpret pressure and resources, low medium high relative levels, nine overlap patterns and technical classes, classification populations and numeric class breaks, H3 grid, denominators, missing records versus zero, coverage, source dates, units, provenance, processing, validation and limitations. Levels are not health or risk thresholds. Pressure can describe activity, environmental condition or community vulnerability. Comparisons do not calculate an overall conflict score or establish impact or management priority." },
  { kind: "help", title: "Help & keyboard controls", text: "Find cells, read the maps and table, and use keyboard controls.", searchText: "Choose category and comparison, inspect a cell, use map and data table, filters, retained selection, deselect, sources and info, linked cell summary maps, grid ID lookup, recenter, legend, guided tour, Tab Shift Tab Enter Space Escape arrow keys, pan zoom and NVDA focus interaction mode." },
  { kind: "accessibility", title: "Accessibility & assistance", text: `Use the data table and keyboard controls, or contact ${projectContact.name} for accessibility help.`, searchText: `Keyboard access, screen reader alternatives, text descriptions, data table, reduced motion, accessibility testing, report a barrier and contact the project PI ${projectContact.name}, ${projectContact.institution} (NCSU), ${projectContact.email}. Contact us for questions, feedback or assistance.` },
  { kind: "privacy", title: "Privacy & data use", text: "Read about local search, saved choices, external requests and contact links.", searchText: "Privacy data use cookies local storage session storage page memory browser history URLs cell IDs external OpenStreetMap basemap tiles Fish Wildlife Service logo third party services local search fixed places device location analytics hosting logging retention contact us email." },
  { kind: "terms", title: "Terms & use", text: "Review data limits, source attribution and terms for using this viewer.", searchText: "Interpretation, data limitations, source attribution, exploratory comparisons, scientific review, permissions, source editions, separate licenses and source use conditions." },
];

export function searchSite(pairs, details, query) {
  const terms = query.trim().toLocaleLowerCase("en").replaceAll("×", "x").split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const entries = [...pairs.map((pair) => {
    const info = details[pair.label];
    const sources = [info?.source?.pressure, info?.source?.resource].filter(Boolean);
    return { kind: "comparison", title: comparisonName(pair.label), text: sources.map((source) => `${source.label}: ${String(source.description ?? "").replace(/(?:\s*[↗·])+\s*$/gu, "")}`).join(" "), searchText: sources.map((source) => `${source.label}: ${String(source.description ?? "").replace(/(?:\s*[↗·])+\s*$/gu, "")} ${source.methodology || ""} ${source.sourceCredit || ""} ${source.sourceCreditNote || ""} ${source.editionNote || ""} ${source.referenceNote || ""} ${(source.referenceLinks || []).map(link => link.label).join(" ")}`).join(" "), view: pair.label };
  }), ...guidance];
  return entries.filter((entry) => terms.every((term) => `${entry.title} ${entry.searchText ?? entry.text}`.toLocaleLowerCase("en").replaceAll("×", "x").includes(term)));
}

export function comparisonSearchHref(view) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("views", view.toLowerCase().replaceAll(" x ", "-x-").replaceAll(" ", "-"));
  url.searchParams.set("explore", "1");
  return url.pathname + url.search;
}
