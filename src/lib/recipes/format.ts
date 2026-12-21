import type { Ingredient, UnitSystem } from "./types.ts";
import {
  displayAmount,
  formatFraction,
  formatLength,
  formatQuantity,
  formatTemperature,
  isKnownUnit,
  parseAmount,
  parseNumber,
  roundToFraction,
  systemOf,
} from "./units.ts";

const scaled = (amount: { min: number; max: number }, scale: number) => ({
  min: amount.min * scale,
  max: amount.max * scale,
});

export interface IngredientDisplay {
  /** "1½ cups", "225 g", or "" for to-taste ingredients. */
  quantity: string;
  name: string;
  note?: string;
  optional?: boolean;
}

/** Every ingredient of a recipe, across its groups. */
export const ingredientsOf = (recipe: { ingredients: { items: Ingredient[] }[] }) =>
  recipe.ingredients.flatMap((group) => group.items);

/** Scales and converts one ingredient for display. */
export function formatIngredient(
  ingredient: Ingredient,
  scale: number,
  system: UnitSystem
): IngredientDisplay {
  const { name, plural, optional } = ingredient;
  // Notes convert but never scale: they describe one item ("{qty:13.5 oz} can"), and the
  // count beside them is what scales.
  const note = ingredient.note && formatText(ingredient.note, 1, system);
  if (!ingredient.amount) return { quantity: "", name, note, optional };
  // Use the source's own amount for this system when it gives one, rather than converting.
  const useAlt = ingredient.alt && systemOf(ingredient.alt.unit) === system;
  const { amount, unit } = useAlt ? ingredient.alt! : { ...ingredient, amount: ingredient.amount };
  const value = scaled(amount, scale);
  const shown = displayAmount(value, unit, system);
  // Unitless counts take the plural name ("2 limes"); measured ones never do ("2 cups lime juice").
  const many = !unit && roundToFraction(value.max) > 1;
  return {
    quantity: shown.unit ? `${shown.amount} ${shown.unit}` : shown.amount,
    name: many ? (plural ?? `${name}s`) : name,
    note,
    optional,
  };
}

/** Plain text for an ingredient at 1× in its written units (for structured data). */
export function ingredientText(ingredient: Ingredient) {
  const { quantity, name, note, optional } = formatIngredient(ingredient, 1, "imperial");
  return (
    [quantity, name].filter(Boolean).join(" ") +
    (note ? `, ${note}` : "") +
    (optional ? " (optional)" : "")
  );
}

// ---------------------------------------------------------------------------------------------
// Instruction steps

/** A piece of a step: plain text, or a value that changes with scale or units. */
export type StepSegment =
  | { text: string }
  | { value: string; kind: "temp" | "len" | "qty" }
  /** An ingredient named in a step: its quantity, then its name. */
  | { value: string; kind: "ing"; name: string };

const TOKEN = /\{(temp|len|qty|ing):([^}]+)\}/g;

/**
 * Finds the ingredient a `{ing:…}` token refers to: the one whose `id` is the key, or else the
 * only one with that name. Returns an error message when there is no single match.
 */
export function findIngredient(key: string, ingredients: Ingredient[]): Ingredient | string {
  const wanted = key.trim().toLowerCase();
  const byId = ingredients.filter((i) => i.id?.toLowerCase() === wanted);
  if (byId.length === 1) return byId[0];
  const byName = ingredients.filter((i) => !i.id && i.name.toLowerCase() === wanted);
  if (byName.length === 1) return byName[0];
  if (byId.length + byName.length > 1)
    return `ingredient "${key}" matches more than one ingredient; give each an "id"`;
  return `ingredient "${key}" is not in the ingredient list (use its name or "id")`;
}

type TokenResult = { error: string } | { value: string; name?: string };

/** Formats the value of one `{kind:value}` token, or returns an error message. */
function formatToken(
  kind: string,
  raw: string,
  scale: number,
  system: UnitSystem,
  ingredients: Ingredient[]
): TokenResult {
  const value = raw.trim();
  if (kind === "temp") {
    const m = /^(\d+(?:\.\d+)?)\s*°?\s*([FC])$/i.exec(value);
    if (!m) return { error: `temperature "${raw}" should look like 425F or 220C` };
    return { value: formatTemperature(Number(m[1]), m[2].toUpperCase() as "F" | "C", system) };
  }
  if (kind === "len") {
    const m = /^([\d.\s/x×]+?)\s*(in|cm)$/.exec(value);
    const parts = m?.[1].split(/\s*[x×]\s*/).map(parseNumber);
    if (!m || !parts?.every((n) => n !== null))
      return { error: `length "${raw}" should look like 2in, 3/4in or 7x11in` };
    return { value: formatLength(parts as number[], m[2] as "in" | "cm", system) };
  }
  if (kind === "ing") {
    const ingredient = findIngredient(value, ingredients);
    if (typeof ingredient === "string") return { error: ingredient };
    const { quantity, name } = formatIngredient(ingredient, scale, system);
    return { value: quantity, name };
  }
  const m = /^(.+?)\s+([a-z]+)$/i.exec(value);
  const amount = m && parseAmount(m[1]);
  if (!m || !amount || !isKnownUnit(m[2]))
    return { error: `quantity "${raw}" should be an amount and a known unit, like 3 tbsp` };
  return { value: formatQuantity(scaled(amount, scale), m[2], system) };
}

/**
 * Splits a step into text and formatted values.
 * @param ingredients - The recipe's ingredients, for `{ing:…}` tokens.
 */
export function formatStep(
  step: string,
  scale: number,
  system: UnitSystem,
  ingredients: Ingredient[] = []
): StepSegment[] {
  const segments: StepSegment[] = [];
  let last = 0;
  for (const match of step.matchAll(TOKEN)) {
    if (match.index > last) segments.push({ text: step.slice(last, match.index) });
    const kind = match[1] as "temp" | "len" | "qty" | "ing";
    const result = formatToken(kind, match[2], scale, system, ingredients);
    if ("error" in result) segments.push({ text: match[0] });
    else if (kind !== "ing") segments.push({ value: result.value, kind });
    else if (result.value) segments.push({ value: result.value, kind, name: result.name! });
    else segments.push({ text: result.name! });
    last = match.index + match[0].length;
  }
  if (last < step.length) segments.push({ text: step.slice(last) });
  return segments;
}

/** A step or note as plain text, with its tokens formatted. */
export const formatText = (
  step: string,
  scale: number,
  system: UnitSystem,
  ingredients: Ingredient[] = []
) =>
  formatStep(step, scale, system, ingredients)
    .map((s) => ("text" in s ? s.text : "name" in s ? `${s.value} ${s.name}` : s.value))
    .join("");

/** Returns problems with the tokens in a step or note, for validation. */
export function stepErrors(step: string, ingredients: Ingredient[] = []): string[] {
  const errors: string[] = [];
  for (const match of step.matchAll(TOKEN)) {
    const result = formatToken(match[1], match[2], 1, "metric", ingredients);
    if ("error" in result) errors.push(result.error);
  }
  const stray = step.replace(TOKEN, "").match(/\{[^}]*\}/);
  if (stray) errors.push(`unknown token "${stray[0]}" (use temp, len, qty or ing)`);
  return errors;
}

// ---------------------------------------------------------------------------------------------
// Other display helpers

/** 65 → "1 hr 5 min". */
export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(" ") || "0 min";
}

/** 65 → "PT1H5M" (schema.org duration). */
export const isoDuration = (minutes: number) =>
  `PT${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}H` : ""}${minutes % 60 ? `${minutes % 60}M` : ""}`;

/** "Serves 6", "Makes 15 tacos" after scaling. */
export function formatServings(servings: number, label: string | undefined, scale: number) {
  const n = servings * scale;
  const shown = formatFraction(n >= 10 ? Math.round(n) : roundToFraction(n));
  return label ? `Makes ${shown} ${label}` : `Serves ${shown}`;
}
