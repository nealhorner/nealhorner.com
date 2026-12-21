import { describe, expect, it } from "vitest";
import { SCALES } from "#lib/components/recipes/ScaleControl.svelte";
import { formatIngredient, formatText, ingredientsOf } from "./format.ts";
import { recipes } from "./index.ts";

// Loading `recipes` already validates every data file (it throws on any problem). These checks
// render every recipe at every quantity in both systems to catch values that format badly.
describe.each(recipes.map((r) => [r.slug, r] as const))("%s", (_slug, recipe) => {
  it("renders every ingredient, step and note cleanly", () => {
    for (const scale of SCALES) {
      for (const system of ["imperial", "metric"] as const) {
        const lines = [
          ...recipe.ingredients.flatMap((g) =>
            g.items.map((item) => {
              const line = formatIngredient(item, scale, system);
              return `${line.quantity} ${line.name} ${line.note ?? ""}`;
            })
          ),
          ...recipe.instructions.flatMap((g) =>
            g.steps.map((s) => formatText(s, scale, system, ingredientsOf(recipe)))
          ),
          ...(recipe.notes ?? []).map((n) => formatText(n, scale, system, ingredientsOf(recipe))),
        ];
        for (const line of lines) {
          expect(line).not.toMatch(/NaN|undefined|Infinity|\{|\}|(^|\s)0(\s|$)/);
        }
      }
    }
  });
});

it("has unique slugs", () => {
  const slugs = recipes.map((r) => r.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
});
