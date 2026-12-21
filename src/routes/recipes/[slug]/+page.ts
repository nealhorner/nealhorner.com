import { error } from "@sveltejs/kit";
import { getRecipe, recipes } from "#lib/recipes/index.ts";

/** Prerender a page for every recipe data file. */
export const entries = () => recipes.map(({ slug }) => ({ slug }));

export const load = ({ params }) => {
  const recipe = getRecipe(params.slug);
  if (!recipe) error(404, "Recipe not found");
  return { recipe };
};
