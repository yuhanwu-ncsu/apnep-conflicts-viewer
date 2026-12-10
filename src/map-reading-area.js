// Keep a contiguous reading area clear of the viewer's floating controls.
export function uncoveredRectangle(frame, obstacles) {
  let area = frame;
  for (const box of obstacles) {
    if (box.right <= area.left || box.left >= area.right || box.bottom <= area.top || box.top >= area.bottom) continue;
    const choices = [
      { ...area, right: Math.max(area.left, box.left) },
      { ...area, left: Math.min(area.right, box.right) },
      { ...area, bottom: Math.max(area.top, box.top) },
      { ...area, top: Math.min(area.bottom, box.bottom) },
    ];
    area = choices.reduce((best, item) => (item.right - item.left) * (item.bottom - item.top) > (best.right - best.left) * (best.bottom - best.top) ? item : best);
  }
  return area.right - area.left >= 32 && area.bottom - area.top >= 32 ? area : null;
}

export function mapReadingArea(map) {
  const canvas = map.getCanvas(), frame = canvas.getBoundingClientRect();
  const workspace = canvas.closest('.map-first-workspace,.overview-workspace');
  const obstacles = [...(workspace?.querySelectorAll('.floating-panel,.map-legend-anchor,.map-tools,.map-zoom,.cell-explorer,.maplibregl-ctrl-attrib,.overview-details,.overview-map-legend,.overview-map-tools,.overview-zoom-controls,.overview-map-footer') || [])]
    .filter(node => node.checkVisibility({ visibilityProperty: true }))
    .map(node => {
      const box = node.getBoundingClientRect();
      // Reserve the preview button before its data arrives, avoiding an entry-time pan.
      const pending = node.matches('.cell-explorer[data-ready=false]') ? 90 : 0;
      return { left: box.left - frame.left - 18, right: box.right - frame.left + 18, top: box.top - frame.top - 18, bottom: box.bottom - frame.top + 18 + pending };
    });
  return uncoveredRectangle({ left: Math.max(24, 24 - frame.left), top: Math.max(24, 24 - frame.top), right: Math.min(frame.width - 24, innerWidth - frame.left - 24), bottom: Math.min(frame.height - 24, innerHeight - frame.top - 24) }, obstacles);
}
