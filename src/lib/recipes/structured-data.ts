import { baseUrl } from "#lib/site.ts";
import { formatText, ingredientsOf, ingredientText, isoDuration } from "./format.ts";
import { RECIPE_TYPES, type Recipe } from "./types.ts";

/** schema.org Recipe JSON-LD for a recipe page, safe to inline in a script tag. */
export function recipeJsonLd(recipe: Recipe) {
  const { time } = recipe;
  const data = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.description,
    url: `${baseUrl}/recipes/${recipe.slug}`,
    recipeCategory: RECIPE_TYPES.find((t) => t.id === recipe.type)?.label,
    recipeCuisine: recipe.cuisine,
    keywords: recipe.keywords.join(", "),
    recipeYield: `${recipe.servings} ${recipe.servingsLabel ?? "servings"}`,
    prepTime: time?.prep ? isoDuration(time.prep) : undefined,
    cookTime: time?.cook ? isoDuration(time.cook) : undefined,
    totalTime: time?.total ? isoDuration(time.total) : undefined,
    recipeIngredient: recipe.ingredients.flatMap((g) => g.items.map(ingredientText)),
    recipeInstructions: recipe.instructions.flatMap((g) =>
      g.steps.map((step) => ({
        "@type": "HowToStep",
        text: formatText(step, 1, "imperial", ingredientsOf(recipe)),
      }))
    ),
    isBasedOn: recipe.source.url,
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
