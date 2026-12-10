export function formatCellCoordinates(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const lat = Math.abs(latitude).toFixed(3), lon = Math.abs(longitude).toFixed(3);
  const north = latitude >= 0, east = longitude >= 0;
  return {
    compact: `${lat}° ${north ? "N" : "S"}, ${lon}° ${east ? "E" : "W"}`,
    spoken: `Latitude ${lat} degrees ${north ? "north" : "south"}; longitude ${lon} degrees ${east ? "east" : "west"}.`,
  };
}
