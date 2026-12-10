import React, { useLayoutEffect, useRef } from "react";

export function ReadingPanel({ memory, memoryKey, ready = true, children, ...attributes }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const body = ref.current, store = memory.current, saved = store.get(memoryKey);
    // Short selection panels scroll as one area to leave their contents reachable.
    const scrollArea = () => body.closest(".information-panel") && getComputedStyle(body).overflowY === "visible" ? body.parentElement : body;
    if (!ready) return;
    if (saved) {
      body.querySelectorAll("details").forEach((detail, index) => { if (index < saved.open.length) detail.open = saved.open[index]; });
      scrollArea().scrollTop = saved.top;
    }
    return () => store.set(memoryKey, { top: scrollArea().scrollTop, open: [...body.querySelectorAll("details")].map((detail) => detail.open) });
  }, [memory, memoryKey, ready]);
  return <div ref={ref} className="floating-panel-body" {...attributes}>{children}</div>;
}
