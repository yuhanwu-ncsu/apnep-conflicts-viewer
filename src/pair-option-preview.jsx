import { SourceCredit } from "./source-credit.jsx";
import { ComparisonName } from "./comparison-name.jsx";
import React, { useLayoutEffect, useRef } from "react";

export function PairOptionPreview({ id, view, category, overviewEntry = false, info, option, select, onClose, onEnter, onLeave }) {
  const card = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const node = card.current;
    node.showPopover();
    node.scrollTop = 0;
    const place = () => {
      if (select && !select.matches(":open")) { close.current(); return; }
      const boxes = (select ? [...select.options] : [option.closest(".picker-choices") || option]).map((item) => item.getBoundingClientRect()).filter((box) => box.width && box.height);
      if (!boxes.length) { close.current(); return; }
      const menu = { left: Math.min(...boxes.map((box) => box.left)), right: Math.max(...boxes.map((box) => box.right)), top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) };
      if (!select) menu.bottom = Math.max(menu.bottom, option.closest(".map-first-header")?.getBoundingClientRect().bottom || 0);
      const width = node.getBoundingClientRect().width;
      const header = option.closest(".map-first-header");
      if (header && !select) {
        const controls = header.parentElement.querySelector(".map-controls");
        const controlBottom = controls && getComputedStyle(controls).display === "flex" ? controls.getBoundingClientRect().bottom : 0;
        const top = Math.max((header.parentElement.querySelector(".comparison-toolbar") || header).getBoundingClientRect().bottom, controlBottom) + 8;
        const left = overviewEntry ? option.getBoundingClientRect().right - width : header.querySelector(".picker-choices").getBoundingClientRect().left;
        node.style.left = `${Math.max(12, Math.min(left, innerWidth - width - 12))}px`;
        node.style.top = `${top}px`; node.style.maxHeight = `${Math.max(70, innerHeight - top - 12)}px`;
        return;
      }
      const minTop = header ? header.getBoundingClientRect().bottom + 8 : 12;
      let left, top, vertical, maxHeight = innerHeight - minTop - 12;
      if (innerWidth - menu.right >= width + 22) left = menu.right + 10;
      else if (menu.left >= width + 22) left = menu.left - width - 10;
      else {
        const above = menu.top - minTop - 10, below = innerHeight - menu.bottom - 22;
        maxHeight = Math.max(above, below);
        vertical = above >= below ? "above" : "below";
        left = Math.max(12, Math.min(menu.left, innerWidth - width - 12));
      }
      if (maxHeight < 70) { close.current(); return; }
      node.style.maxHeight = `${maxHeight}px`;
      if (vertical) top = vertical === "above" ? menu.top - node.getBoundingClientRect().height - 10 : menu.bottom + 10;
      top ??= Math.max(minTop, Math.min(option.getBoundingClientRect().top, innerHeight - node.getBoundingClientRect().height - 12));
      node.style.left = `${left}px`; node.style.top = `${Math.max(minTop, top)}px`;
    };
    const outside = (event) => { if (!(select || option).contains(event.target) && !node.contains(event.target)) close.current(); };
    const escape = (event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close.current(); } };
    let frame;
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); };
    place();
    const resize = new ResizeObserver(place); resize.observe(node);
    window.addEventListener("resize", schedule); window.addEventListener("scroll", schedule, true);
    document.addEventListener("pointerdown", outside); document.addEventListener("pointerup", schedule, true); document.addEventListener("keyup", schedule, true); document.addEventListener("keydown", escape, true);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); window.removeEventListener("resize", schedule); window.removeEventListener("scroll", schedule, true); document.removeEventListener("pointerdown", outside); document.removeEventListener("pointerup", schedule, true); document.removeEventListener("keyup", schedule, true); document.removeEventListener("keydown", escape, true); node.hidePopover(); };
  }, [option, select, category, overviewEntry]);
  return <div ref={card} popover="manual" id={id} role="tooltip" className="pair-option-preview" data-category-hint={category ? "true" : undefined} data-overview-entry={overviewEntry ? "true" : undefined} onPointerEnter={onEnter} onPointerLeave={onLeave}>
    {!category && <span id={`${id}-summary`} className="sr-only">Pressure: {info.source.pressure.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}. Resources: {info.source.resource.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}. Select this comparison, then open Sources &amp; info for definitions, dates and units.</span>}
    {category?<><h3>{category.name}</h3><p>{category.id === "community" ? "Explore mapped areas with high community vulnerability." : "Explore mapped areas with high pressure, including where pressures overlap."}</p><ul>{category.indicators.map(indicator=><li key={indicator.name}>{indicator.name}</li>)}</ul><p>{overviewEntry ? "Open the overview for the selected category." : "Select this category to view its comparisons."}</p></>:<><h3><ComparisonName name={view}/></h3>
    {["pressure", "resource"].map((axis) => {
      const source = info.source[axis];
      return <section key={axis} className={axis}><span className="pair-preview-kind">{axis === "pressure" ? "Pressure" : "Resources"}</span><strong>{source.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, "")}</strong><p>{source.valueDescription || source.description.replace(/\s*↗(?:\s*·\s*↗)?\s*$/, "")}</p><div className="dataset-source-footer"><SourceCredit credit={source.sourceCredit} note={source.sourceCreditNote}/>{info[`${axis}Unit`] && <p className="pair-preview-unit">Unit: {info[`${axis}Unit`]}</p>}</div></section>;
    })}</>}
  </div>;
}
