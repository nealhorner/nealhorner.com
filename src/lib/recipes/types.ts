/**
 * Recipe data model.
 *
 * Recipes are authored as JSON files in `src/lib/recipes/data/<slug>.json` (the `RecipeFile`
 * shape) and normalized into `Recipe` when loaded. Pages render from `Recipe` only, so every
 * recipe shares the same components and layout.
 */

export const RECIPE_TYPES = [
  { id: "main", label: "Mains" },
  { id: "side", label: "Sides" },
  { id: "appetizer", label: "Appetizers" },
  { id: "dessert", label: "Desserts" },
] as const;

export type RecipeType = (typeof RECIPE_TYPES)[number]["id"];

export type UnitSystem = "imperial" | "metric";

/** An amount as written in a recipe file: `2`, `0.5`, `"1 1/2"`, `"⅓"`, or a range `[2, 3]`. */
export type AmountInput = number | string | [number | string, number | string];

export interface IngredientFile {
  /**
   * Key for `{ing:…}` references in instructions. Only needed when two ingredients share a
   * name (olive oil for the vegetables and for the dressing); otherwise refer to the name.
   */
  id?: string;
  /** Omit for "to taste" style ingredients. */
  amount?: AmountInput;
  /** A unit id from `units.ts` (e.g. `tbsp`, `g`, `clove`). Omit for plain counts ("2 onions"). */
  unit?: string;
  /** Singular for counted items: "yellow onion", "lime". */
  name: string;
  /** Plural used when a unitless count is above one. Defaults to `name + "s"`. */
  plural?: string;
  /**
   * The same amount in the other system, when the source gives both ("1⅔ cups (300 g)").
   * Shown instead of converting when the visitor's system matches its unit.
   */
  alt?: { amount: AmountInput; unit: string };
  /** Preparation or other detail: "thinly sliced", "cut into {len:1in} pieces". */
  note?: string;
  optional?: boolean;
}

export interface RecipeFile {
  /** Must match the file name; becomes the URL `/recipes/<slug>`. */
  slug: string;
  title: string;
  /** One or two sentences, in our own words, shown on cards and in search results. */
  description: string;
  type: RecipeType;
  cuisine?: string;
  /** Extra search terms: main ingredients, techniques, diets. */
  keywords: string[];
  /** How many servings the base (1×) recipe makes. */
  servings: number;
  /** What a serving is called, plural form. Defaults to "servings". */
  servingsLabel?: string;
  /** Minutes. */
  time?: { prep?: number; cook?: number; total?: number };
  ingredients: { title?: string; items: IngredientFile[] }[];
  /**
   * Steps, in our own words. Inline tokens convert and scale:
   * `{ing:olive oil}` (an ingredient with its quantity), `{qty:3 tbsp}` (part of one),
   * `{temp:425F}`, `{len:2in}`, `{len:7x11in}`.
   */
  instructions: { title?: string; steps: string[] }[];
  notes?: string[];
  source: {
    url: string;
    /** Title of the original recipe. */
    title: string;
    author?: string;
    /** Site, book or publication. */
    publication?: string;
  };
}

/** A parsed amount: a single value has min === max. */
export interface Amount {
  min: number;
  max: number;
}

export interface Ingredient extends Omit<IngredientFile, "amount" | "alt"> {
  amount: Amount | null;
  alt?: { amount: Amount; unit: string };
}

export interface Recipe extends Omit<RecipeFile, "ingredients"> {
  ingredients: { title?: string; items: Ingredient[] }[];
}
