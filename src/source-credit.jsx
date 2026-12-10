import React from "react";
import { sourceCreditParts } from "./source-credit.js";

export function SourceCredit({ credit, note }) {
  if (!credit) return note ? <p className="source-credit-note">{note}</p> : null;
  const { publisher, title, details } = sourceCreditParts(credit);
  return <div className="source-credit source-credit-organized">
    <span className="source-credit-label">Source dataset</span>
    <strong className="source-credit-title">{title}</strong>
    {publisher && <p className="source-credit-meta"><span className="source-credit-publisher">{publisher}</span>{details && details.split(" · ").map((detail, index) => <span key={index}>{detail}</span>)}</p>}
    {note && <p className="source-credit-note">{note}</p>}
  </div>;
}
