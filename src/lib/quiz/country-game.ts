export type CountryFeature = {
  id?: string | number;
  properties: { name: string };
  geometry:
    | { type: "Polygon"; coordinates: number[][][] }
    | { type: "MultiPolygon"; coordinates: number[][][][] };
};

/** Number of countries asked per game. */
export const ROUNDS = 10;

/** Not fair game: no one lives there / disputed borders. */
export const EXCLUDED_COUNTRIES = ["Antarctica", "Western Sahara"];

/** Some countries are split into several features (France, UK, ...), so names are deduplicated. */
export function countryNames(features: CountryFeature[]): string[] {
  const names = new Set(features.map((feature) => feature.properties.name));
  return [...names].filter((name) => !EXCLUDED_COUNTRIES.includes(name));
}

/** Picks a random country that has not been asked yet, or undefined when none are left. */
export function pickCountry(
  names: string[],
  played: string[],
  random: () => number = Math.random
): string | undefined {
  const remaining = names.filter((name) => !played.includes(name));
  if (remaining.length === 0) return undefined;
  return remaining[Math.floor(random() * remaining.length)];
}

/** Any feature carrying the asked-for name counts (e.g. all of France's territories). */
export function isCorrectGuess(target: string, guess: string | null | undefined): boolean {
  return guess === target;
}

export function scorePercent(correct: number, rounds: number = ROUNDS): number {
  return Math.round((correct / rounds) * 100);
}

type BBox = { minLat: number; maxLat: number; minLng: number; maxLng: number };

function outerRings(feature: CountryFeature): number[][][] {
  return feature.geometry.type === "Polygon"
    ? [feature.geometry.coordinates[0]]
    : feature.geometry.coordinates.map((polygon) => polygon[0]);
}

function bounds(ring: number[][]): BBox {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lng, lat] of ring) {
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}

/**
 * A good place to label a country: the middle of its largest landmass. Using the largest
 * polygon keeps far-flung parts (Alaska, Hawaii, Chukotka, overseas territories) from
 * dragging the label into the ocean.
 */
export function countryCenter(features: CountryFeature[]): [number, number] {
  let best: BBox | undefined;
  let bestArea = -1;
  for (const feature of features) {
    for (const ring of outerRings(feature)) {
      const box = bounds(ring);
      const area = (box.maxLat - box.minLat) * (box.maxLng - box.minLng);
      if (area > bestArea) {
        best = box;
        bestArea = area;
      }
    }
  }
  if (!best) throw new Error("countryCenter needs at least one feature with geometry");
  return [(best.minLat + best.maxLat) / 2, (best.minLng + best.maxLng) / 2];
}
