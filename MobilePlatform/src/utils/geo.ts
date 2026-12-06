import type { RiskZoneFeature } from '@/src/types/domain';

type Ring = number[][];

export function ringsOf(feature: RiskZoneFeature): Ring[] {
  const geometry = feature.geometry;
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates as Ring[];
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as Ring[][]).flatMap((polygon) => polygon);
  }
  return [];
}

/** Rough polygon centre — good enough to place a marker or measure distance. */
export function centroidOf(rings: Ring[]): [number, number] | null {
  const outer = rings[0];
  if (!outer?.length) return null;
  const total = outer.reduce<[number, number]>(
    (acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat],
    [0, 0]
  );
  return [total[0] / outer.length, total[1] / outer.length];
}

export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function nearestZone(
  features: RiskZoneFeature[],
  point: { lat: number; lng: number }
): { zoneId: string; distanceKm: number } | null {
  let best: { zoneId: string; distanceKm: number } | null = null;

  for (const feature of features) {
    const center = centroidOf(ringsOf(feature));
    if (!center) continue;
    const distance = distanceKm(point, { lng: center[0], lat: center[1] });
    if (!best || distance < best.distanceKm) {
      best = { zoneId: feature.properties.zoneId, distanceKm: distance };
    }
  }

  return best;
}
