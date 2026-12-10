import React from "react";

const paths = {
  home: "m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9",
  map: "m8 4-5 2v15l5-2 8 2 5-2V4l-5 2-8-2ZM8 4v15M16 6v15",
  table: "M3 4h18v16H3V4Zm0 5h18M8 4v16M3 14h18",
  locate: "M12 2v4m0 12v4M2 12h4m12 0h4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  collapse: "m15 6-6 6 6 6",
  sources: "M5 3h10l4 4v14H5V3Zm10 0v5h4M8 12h8M8 16h6",
  details: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm-3 8h6m-6 4h6",
};

export function NavigationIcon({ kind }) {
  return <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>;
}

export function ResetViewIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h.01M16 15h.01"/><circle cx="12" cy="12" r="3"/><path d="M12 7v2M12 15v2M7 12h2M15 12h2"/></svg>;
}

export function HelpIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-1.2 1.1-1.8 1.4-1.8 3M12 17.5h.01"/></svg>;
}

export function LegendIcon() {
  return <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="5" height="4" rx=".7"/><path d="M11 6h10M3 12h5v4H3zM11 14h10M3 20h5M11 20h10"/></svg>;
}
