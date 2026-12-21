import { stepErrors } from "./format.ts";
import { RECIPE_TYPES, type Amount, type Recipe, type RecipeFile } from "./types.ts";
import { isKnownUnit, parseAmount, systemOf } from "./units.ts";

/**
 * Checks a recipe file and returns it normalized, or the list of problems found.
 * The site build fails on any problem, so a broken recipe never ships.
 */
export function parseRecipe(
  data: RecipeFile,
  fileSlug: string
): { recipe: Recipe; errors: [] } | { recipe: null; errors: string[] } {
  const errors: string[] = [];
  const need = (ok: unknown, message: string) => {
    if (!ok) errors.push(message);
  };
  const text = (value: unknown) => typeof value === "string" && value.trim().length > 0;

  need(data.slug === fileSlug, `slug "${data.slug}" must match the file name "${fileSlug}"`);
  need(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fileSlug), `slug "${fileSlug}" must be kebab-case`);
  need(text(data.title), "title is required");
  need(text(data.description), "description is required");
  need(
    RECIPE_TYPES.some((t) => t.id === data.type),
    `type must be one of ${RECIPE_TYPES.map((t) => t.id).join(", ")}`
  );
  need(Array.isArray(data.keywords), "keywords must be a list");
  need(
    typeof data.servings === "number" && data.servings > 0,
    "servings must be a positive number"
  );
  for (const [key, minutes] of Object.entries(data.time ?? {})) {
    need(Number.isInteger(minutes) && minutes > 0, `time.${key} must be whole minutes`);
  }
  try {
    new URL(data.source?.url);
  } catch {
    errors.push("source.url must be a full URL");
  }
  need(text(data.source?.title), "source.title is required");

  need(data.ingredients?.length > 0, "ingredients must have at least one group");
  const ingredients = (data.ingredients ?? []).map((group, g) => ({
    ...group,
    items: (group.items ?? []).map((item, i) => {
      const where = `ingredients[${g}].items[${i}] (${item.name ?? "unnamed"})`;
      need(text(item.name), `${where}: name is required`);
      if (item.unit !== undefined)
        need(isKnownUnit(item.unit), `${where}: unknown unit "${item.unit}"`);
      const amount = item.amount === undefined ? null : parseAmount(item.amount);
      if (item.amount !== undefined)
        need(amount, `${where}: amount ${JSON.stringify(item.amount)} is not a number`);
      if (item.amount === undefined)
        need(item.unit === undefined, `${where}: a unit needs an amount`);
      for (const error of stepErrors(item.note ?? "")) errors.push(`${where}: note: ${error}`);
      let alt: { amount: Amount; unit: string } | undefined;
      if (item.alt) {
        const altAmount = parseAmount(item.alt.amount);
        const ok =
          altAmount &&
          isKnownUnit(item.alt.unit) &&
          systemOf(item.alt.unit) !== "both" &&
          systemOf(item.alt.unit) !== systemOf(item.unit);
        need(
          ok,
          `${where}: alt must be a valid amount in a metric or imperial unit of the other system`
        );
        if (ok) alt = { amount: altAmount, unit: item.alt.unit };
      }
      return { ...item, amount, alt };
    }),
  }));
  ingredients.forEach((group, g) => need(group.items.length > 0, `ingredients[${g}] has no items`));

  const items = ingredients.flatMap((group) => group.items);
  const ids = items.flatMap((item) => (item.id ? [item.id] : []));
  need(new Set(ids).size === ids.length, "ingredient ids must be unique");

  need(data.instructions?.length > 0, "instructions must have at least one group");
  for (const [n, note] of (data.notes ?? []).entries())
    for (const error of stepErrors(note, items)) errors.push(`notes[${n}]: ${error}`);
  (data.instructions ?? []).forEach((group, g) => {
    need(group.steps?.length > 0, `instructions[${g}] has no steps`);
    (group.steps ?? []).forEach((step, s) => {
      for (const error of stepErrors(step, items))
        errors.push(`instructions[${g}].steps[${s}]: ${error}`);
    });
  });

  if (errors.length) return { recipe: null, errors };
  return { recipe: { ...data, ingredients }, errors: [] };
}
