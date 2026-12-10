export function nextDirectionalCell(points, origin, key) {
  const directions = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  const direction = directions[key];
  if (!direction) return null;
  let best = null, bestScore = Infinity;
  for (const point of points) {
    const dx = point.x - origin.x, dy = point.y - origin.y;
    const forward = dx * direction[0] + dy * direction[1];
    const sideways = Math.abs(dx * direction[1] - dy * direction[0]);
    // shortcut: choose available cells in a directional cone, not H3 adjacency; revisit after prototype testing.
    if (forward <= 0 || sideways > forward * Math.sqrt(3)) continue;
    const score = Math.hypot(dx, dy) + sideways;
    if (score < bestScore) { best = point.cell; bestScore = score; }
  }
  return best;
}
