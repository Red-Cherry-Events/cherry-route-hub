import { haversineMeters, type LatLngAlt } from "@/lib/geo";
import { travelBearing } from "@/lib/fullscreen-navigation";

export type PrivateRouteProgress = {
  alongM: number;
  totalM: number;
  remainingM: number;
  offCourseM: number;
  nearest: { lat: number; lng: number };
};

/** Finds the nearest point on any route section without joining separate sections. */
export function privateRouteProgress(
  lines: LatLngAlt[][],
  lat: number,
  lng: number,
): PrivateRouteProgress | null {
  let totalM = 0;
  let best: PrivateRouteProgress | null = null;
  const cos = Math.cos((lat * Math.PI) / 180);

  for (const line of lines) {
    for (let i = 1; i < line.length; i += 1) {
      const a = line[i - 1];
      const b = line[i];
      if (!a || !b) continue;
      const ax = (a[0] - lng) * cos;
      const ay = a[1] - lat;
      const dx = (b[0] - a[0]) * cos;
      const dy = b[1] - a[1];
      const lengthM = haversineMeters(a, b);
      const fraction = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      const nearest = {
        lng: a[0] + (b[0] - a[0]) * fraction,
        lat: a[1] + (b[1] - a[1]) * fraction,
      };
      const offCourseM = haversineMeters([lng, lat], [nearest.lng, nearest.lat]);
      if (!best || offCourseM < best.offCourseM) {
        best = {
          alongM: totalM + lengthM * fraction,
          totalM: 0,
          remainingM: 0,
          offCourseM,
          nearest,
        };
      }
      totalM += lengthM;
    }
  }

  if (!best || totalM <= 0) return null;
  return {
    ...best,
    totalM,
    remainingM: Math.max(0, totalM - best.alongM),
  };
}

export function cardinalDirection(from: { lat: number; lng: number }, to: { lat: number; lng: number }): string {
  const bearing = travelBearing(from, to);
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
  return directions[Math.round(bearing / 45) % directions.length] ?? "N";
}

/** Off-route guidance starts only once the runner is more than 40 m away. */
export function offRouteMessage(
  progress: PrivateRouteProgress,
  position: { lat: number; lng: number },
): string | null {
  if (progress.offCourseM <= 40) return null;
  const direction = cardinalDirection(position, progress.nearest);
  return `Off route by ${Math.round(progress.offCourseM)} m · nearest point is to the ${direction}`;
}
