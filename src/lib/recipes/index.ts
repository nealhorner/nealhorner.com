import type { Recipe, RecipeFile } from "./types.ts";
import { parseRecipe } from "./validate.ts";

export * from "./types.ts";

/** Every `data/<slug>.json` file is a recipe; adding a file adds a page. */
const files = import.meta.glob<RecipeFile>("./data/*.json", { eager: true, import: "default" });

function load(): Recipe[] {
  const problems: string[] = [];
  const loaded: Recipe[] = [];
  for (const [path, data] of Object.entries(files)) {
    const slug = path.replace(/^.*\/|\.json$/g, "");
    const { recipe, errors } = parseRecipe(data, slug);
    if (recipe) loaded.push(recipe);
    else problems.push(...errors.map((e) => `${path}: ${e}`));
  }
  if (problems.length) throw new Error(`Invalid recipe data:\n${problems.join("\n")}`);
  return loaded.sort((a, b) => a.title.localeCompare(b.title));
}

export const recipes = load();

export const getRecipe = (slug: string) => recipes.find((r) => r.slug === slug);
