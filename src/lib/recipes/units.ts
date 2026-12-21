import type { Amount, UnitSystem } from "./types.ts";

/**
 * Units, conversion between metric and imperial (US customary), and kitchen-friendly
 * formatting: fractions for imperial, rounded numbers for metric.
 */

type Dimension = "volume" | "mass";

interface MeasureUnit {
  kind: "measure";
  dimension: Dimension;
  /** Size in the base unit: millilitres for volume, grams for mass. */
  base: number;
  /** Which system the unit belongs to. Spoons are used in both. */
  system: UnitSystem | "both";
  label: string;
  plural?: string;
}

interface CountUnit {
  kind: "count";
  label: string;
  plural: string;
}

type UnitDef = MeasureUnit | CountUnit;

const measure = (
  dimension: Dimension,
  base: number,
  system: MeasureUnit["system"],
  label: string,
  plural?: string
): MeasureUnit => ({ kind: "measure", dimension, base, system, label, plural });

const count = (label: string, plural = `${label}s`): CountUnit => ({
  kind: "count",
  label,
  plural,
});

export const UNITS: Record<string, UnitDef> = {
  // Volume (base: ml)
  tsp: measure("volume", 4.929, "both", "tsp"),
  tbsp: measure("volume", 14.787, "both", "tbsp"),
  cup: measure("volume", 236.59, "imperial", "cup", "cups"),
  floz: measure("volume", 29.574, "imperial", "fl oz"),
  pint: measure("volume", 473.18, "imperial", "pint", "pints"),
  quart: measure("volume", 946.35, "imperial", "quart", "quarts"),
  ml: measure("volume", 1, "metric", "ml"),
  l: measure("volume", 1000, "metric", "L"),
  // Mass (base: g)
  oz: measure("mass", 28.3495, "imperial", "oz"),
  lb: measure("mass", 453.592, "imperial", "lb"),
  g: measure("mass", 1, "metric", "g"),
  kg: measure("mass", 1000, "metric", "kg"),
  // Counted units: scaled, never converted
  bag: count("bag"),
  bottle: count("bottle"),
  bunch: count("bunch", "bunches"),
  can: count("can"),
  clove: count("clove"),
  dash: count("dash", "dashes"),
  handful: count("handful"),
  head: count("head"),
  jar: count("jar"),
  leaf: count("leaf", "leaves"),
  package: count("package"),
  piece: count("piece"),
  pinch: count("pinch", "pinches"),
  slice: count("slice"),
  sprig: count("sprig"),
  stalk: count("stalk"),
  stick: count("stick"),
};

/** Size of a measured unit in millilitres or grams. */
const sizeOf = (unit: string) => (UNITS[unit] as MeasureUnit).base;

export const isKnownUnit = (unit: string) => Object.hasOwn(UNITS, unit);

/** The system a unit belongs to; spoons and counted units belong to both. */
export function systemOf(unit: string | undefined): UnitSystem | "both" {
  const def = unit ? UNITS[unit] : undefined;
  return def?.kind === "measure" ? def.system : "both";
}

// ---------------------------------------------------------------------------------------------
// Amount parsing

const UNICODE_FRACTIONS: Record<string, number> = {
  "¼": 1 / 4,
  "½": 1 / 2,
  "¾": 3 / 4,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 1 / 8,
  "⅜": 3 / 8,
  "⅝": 5 / 8,
  "⅞": 7 / 8,
};

/**
 * Parses `2`, `"1.5"`, `"1 1/2"`, `"1½"` or `"⅓"`. Returns `null` unless it is a positive,
 * finite number, so `0` and `"0/2"` are rejected alike.
 */
export function parseNumber(input: number | string): number | null {
  const value = typeof input === "number" ? input : parseNumberText(input.trim());
  return value !== null && Number.isFinite(value) && value > 0 ? value : null;
}

function parseNumberText(text: string): number | null {
  if (!text) return null;
  let total = 0;
  const glyph = text.at(-1)!;
  if (glyph in UNICODE_FRACTIONS) {
    total += UNICODE_FRACTIONS[glyph];
    text = text.slice(0, -1).trim();
    if (!text) return total;
  }
  const mixed = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(text);
  if (mixed) {
    const [, whole, num, den] = mixed;
    if (Number(den) === 0) return null;
    return total + Number(whole ?? 0) + Number(num) / Number(den);
  }
  if (/^\d+(?:\.\d+)?$/.test(text)) return total + Number(text);
  return null;
}

/** Parses an amount or range from a recipe file. */
export function parseAmount(input: number | string | [number | string, number | string]) {
  if (Array.isArray(input)) {
    const [min, max] = input.map(parseNumber);
    return min !== null && max !== null && min <= max ? { min, max } : null;
  }
  const value = parseNumber(input);
  return value === null ? null : { min: value, max: value };
}

// ---------------------------------------------------------------------------------------------
// Number formatting

const GLYPHS: [number, string][] = [
  [1 / 8, "⅛"],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [1 / 2, "½"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
];

/** Fractions a cook can measure. Eighths only matter for small spoon amounts. */
const COMMON = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];
const FINE = [0, 1 / 8, ...COMMON.slice(1)];
const QUARTERS = [0, 1 / 4, 1 / 2, 3 / 4, 1];

/** Rounds to the nearest whole number plus one of the allowed fractions. */
export function roundToFraction(value: number, fractions = COMMON) {
  const whole = Math.floor(value);
  const rest = value - whole;
  const best = fractions.reduce((a, b) => (Math.abs(b - rest) < Math.abs(a - rest) ? b : a));
  // Never round a real amount away entirely: ⅛ onion is better shown as ¼ than as 0.
  if (whole + best === 0 && value > 0) return fractions.find((f) => f > 0)!;
  return whole + best;
}

/** Formats a number as a whole number plus a fraction glyph: `1.5` → `"1½"`. */
export function formatFraction(value: number) {
  const whole = Math.floor(value + 1e-9);
  const rest = value - whole;
  const glyph = GLYPHS.find(([fraction]) => Math.abs(fraction - rest) < 1e-6)?.[1];
  if (rest < 1e-6) return String(whole);
  if (!glyph) return String(Math.round(value * 100) / 100);
  return whole === 0 ? glyph : `${whole}${glyph}`;
}

/** Rounds metric numbers to steps a cook would actually weigh or pour. */
export function roundMetric(value: number) {
  const step = value < 20 ? 1 : value < 250 ? 5 : 10;
  return Math.max(step, Math.round(value / step) * step);
}

const formatDecimal = (value: number) => String(Math.round(value * 100) / 100);

// ---------------------------------------------------------------------------------------------
// Choosing a unit

/** A displayed amount: `amount` is already formatted ("1½", "2–3", "225"). */
export interface Display {
  amount: string;
  unit: string;
}

/** Relative error allowed when rounding to a fraction before trying a smaller unit. */
const TOLERANCE = 0.05;

interface Candidate {
  unit: keyof typeof UNITS;
  /** Smallest value (in this unit) worth showing in it. */
  min: number;
  /** Largest value (in this unit) we would still choose it for when it is the source unit. */
  max?: number;
  fractions: number[];
}

const IMPERIAL_VOLUME: Candidate[] = [
  { unit: "cup", min: 1 / 4, fractions: COMMON },
  { unit: "tbsp", min: 1, max: 8, fractions: COMMON },
  { unit: "tsp", min: 0, max: 4, fractions: FINE },
];

const SPOONS: Candidate[] = IMPERIAL_VOLUME.slice(1);

const fits = (value: number, c: Candidate) => {
  const rounded = roundToFraction(value, c.fractions);
  return rounded > 0 && Math.abs(rounded - value) / value <= TOLERANCE;
};

/**
 * Picks the unit for a base-unit value. Tries the recipe's own unit first (so "4½ tbsp"
 * stays as written), then the largest unit that rounds cleanly, then the smallest unit.
 */
function chooseFraction(base: number, candidates: Candidate[], source?: string) {
  const preferred = candidates.find((c) => c.unit === source);
  if (preferred) {
    const value = base / sizeOf(preferred.unit);
    if (value >= preferred.min && value <= (preferred.max ?? Infinity) && fits(value, preferred))
      return preferred;
  }
  for (const c of candidates) {
    const value = base / sizeOf(c.unit);
    if (value >= c.min && fits(value, c)) return c;
  }
  return candidates.at(-1)!;
}

const label = (unit: string, value: number) => {
  const def = UNITS[unit];
  return value > 1 && def.kind === "measure" && def.plural ? def.plural : def.label;
};

function formatRange(min: number, max: number, format: (v: number) => string) {
  const a = format(min);
  const b = format(max);
  return a === b ? a : `${a}–${b}`;
}

function displayFraction(range: Amount, base: number, candidates: Candidate[], source?: string) {
  const choice = chooseFraction(range.max * base, candidates, source);
  const size = sizeOf(choice.unit);
  const fmt = (v: number) => formatFraction(roundToFraction((v * base) / size, choice.fractions));
  const shown = roundToFraction((range.max * base) / size, choice.fractions);
  return { amount: formatRange(range.min, range.max, fmt), unit: label(choice.unit, shown) };
}

/** Metric display: ml/g below 1000, then L/kg. */
function displayMetric(range: Amount, base: number, small: "ml" | "g", large: "l" | "kg") {
  if (range.max * base >= 1000) {
    const fmt = (v: number) => formatDecimal(Math.round((v * base) / 1000 / 0.05) * 0.05);
    return { amount: formatRange(range.min, range.max, fmt), unit: UNITS[large].label };
  }
  const fmt = (v: number) => String(roundMetric(v * base));
  return { amount: formatRange(range.min, range.max, fmt), unit: UNITS[small].label };
}

/** Imperial mass: ounces below a pound, then pounds in quarters or "1 lb 2 oz". */
function displayPounds(range: Amount, grams: number): Display {
  const oz = (v: number) => (v * grams) / sizeOf("oz");
  if (oz(range.max) < 16) {
    const fmt = (v: number) => {
      const value = oz(v);
      return formatFraction(value < 4 ? roundToFraction(value, QUARTERS) : Math.round(value));
    };
    return { amount: formatRange(range.min, range.max, fmt), unit: "oz" };
  }
  const lb = (v: number) => oz(v) / 16;
  const clean = [range.min, range.max].every((v) => {
    const value = lb(v);
    return Math.abs(roundToFraction(value, QUARTERS) - value) / value <= 0.04;
  });
  if (clean) {
    const fmt = (v: number) => formatFraction(roundToFraction(lb(v), QUARTERS));
    return { amount: formatRange(range.min, range.max, fmt), unit: "lb" };
  }
  const fmt = (v: number) => {
    let pounds = Math.floor(lb(v));
    let ounces = Math.round(oz(v) - pounds * 16);
    if (ounces === 16) [pounds, ounces] = [pounds + 1, 0];
    return ounces ? `${pounds} lb ${ounces} oz` : `${pounds} lb`;
  };
  return { amount: formatRange(range.min, range.max, fmt), unit: "" };
}

/**
 * Converts and formats an amount for display.
 * @param amount - The scaled amount, in `unit`.
 * @param unit - A unit id from `UNITS`, or undefined for a plain count.
 * @param system - The visitor's chosen measurement system.
 */
export function displayAmount(amount: Amount, unit: string | undefined, system: UnitSystem) {
  const def = unit ? UNITS[unit] : undefined;
  if (!def || def.kind === "count") {
    const fmt = (v: number) => formatFraction(v >= 10 ? Math.round(v) : roundToFraction(v));
    const shown = roundToFraction(amount.max);
    const unitLabel = def ? (shown > 1 ? def.plural : def.label) : "";
    return { amount: formatRange(amount.min, amount.max, fmt), unit: unitLabel };
  }
  const base = def.base;
  if (def.dimension === "mass") {
    return system === "metric"
      ? displayMetric(amount, base, "g", "kg")
      : displayPounds(amount, base);
  }
  if (system === "imperial") return displayFraction(amount, base, IMPERIAL_VOLUME, unit);
  // Metric volume: spoon amounts stay in spoons, everything else becomes ml or L.
  if (def.system === "both" && amount.max * base < sizeOf("cup") / 4) {
    return displayFraction(amount, base, SPOONS, unit);
  }
  return displayMetric(amount, base, "ml", "l");
}

/** Formats an amount and unit together: "1½ cups", "225 g", "1 lb 2 oz". */
export function formatQuantity(amount: Amount, unit: string | undefined, system: UnitSystem) {
  const d = displayAmount(amount, unit, system);
  return d.unit ? `${d.amount} ${d.unit}` : d.amount;
}

// ---------------------------------------------------------------------------------------------
// Temperatures and lengths (used in instruction steps)

/** Formats an oven or cooking temperature, e.g. `temperature(425, "F", "metric")` → "220°C". */
export function formatTemperature(value: number, scale: "F" | "C", system: UnitSystem) {
  if (system === "imperial") {
    const f = scale === "F" ? value : (value * 9) / 5 + 32;
    const step = scale === "F" ? 1 : f >= 250 ? 25 : 5;
    return `${Math.round(f / step) * step}°F`;
  }
  const c = scale === "C" ? value : ((value - 32) * 5) / 9;
  const step = scale === "C" ? 1 : 5;
  return `${Math.round(c / step) * step}°C`;
}

/** Formats a length or pan size: `formatLength([7, 11], "in", "metric")` → "18 × 28 cm". */
export function formatLength(values: number[], unit: "in" | "cm", system: UnitSystem) {
  const parts = values.map((value) => {
    if (system === "imperial") {
      const inches = unit === "in" ? value : value / 2.54;
      return formatFraction(
        inches < 3 ? roundToFraction(inches, QUARTERS) : Math.round(inches * 2) / 2
      );
    }
    const cm = unit === "cm" ? value : value * 2.54;
    return formatDecimal(cm < 5 ? Math.round(cm * 2) / 2 : Math.round(cm));
  });
  return `${parts.join(" × ")} ${system === "imperial" ? "in" : "cm"}`;
}
