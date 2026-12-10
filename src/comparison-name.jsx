import React from "react";
import { comparisonName, spokenComparisonName } from "./comparison-name.js";

export function ComparisonName({ name }) {
  return <><span aria-hidden="true">{comparisonName(name)}</span><span className="sr-only">{spokenComparisonName(name)}</span></>;
}
