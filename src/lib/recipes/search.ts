import type { Recipe } from "./types.ts";

/**
 * Fuzzy recipe search: every word of the query must match a recipe's title, keywords, cuisine,
 * ingredients or description, tolerating prefixes ("chick"), small typos ("carnitis") and
 * dropped letters ("grtn"). Title and keyword matches rank above ingredient matches.
 */

/** Lowercases and strips accents so "gruyère" matches "gruyere". */
export const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const words = (text: string) => normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** Damerau-Levenshtein (optimal string alignment) distance, stopping early past `limit`. */
export function editDistance(a: string, b: string, limit = Infinity) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d = Math.min(d, prev2[j - 2] + 1);
      row.push(d);
      rowMin = Math.min(rowMin, d);
    }
    if (rowMin > limit) return limit + 1;
    [prev2, prev] = [prev, row];
  }
  return prev[b.length];
}

const isSubsequence = (needle: string, haystack: string) => {
  let i = 0;
  for (const ch of haystack) if (ch === needle[i]) i += 1;
  return i === needle.length;
};

/** How well one query word matches one word of a recipe, from 0 (no match) to 1 (exact). */
export function wordScore(query: string, word: string) {
  if (word === query) return 1;
  if (word.startsWith(query)) return 0.9;
  if (query.length >= 3 && word.includes(query)) return 0.7;
  if (query.length >= 4) {
    const limit = query.length >= 7 ? 2 : 1;
    // Compare against the whole word and against a prefix of the same length ("tagin" ~ "tagine").
    const distance = Math.min(
      editDistance(query, word, limit),
      editDistance(query, word.slice(0, query.length), limit)
    );
    if (distance <= limit) return 0.6 - distance * 0.1;
  }
  if (query.length >= 3 && query[0] === word[0] && isSubsequence(query, word)) return 0.3;
  return 0;
}

interface Field {
  words: string[];
  weight: number;
}

export interface SearchIndex {
  recipe: Recipe;
  fields: Field[];
}

export function indexRecipe(recipe: Recipe): SearchIndex {
  const ingredients = recipe.ingredients.flatMap((g) => g.items.map((i) => i.name)).join(" ");
  return {
    recipe,
    fields: [
      { words: words(recipe.title), weight: 3 },
      { words: words(recipe.keywords.join(" ")), weight: 2 },
      { words: words(recipe.cuisine ?? ""), weight: 2 },
      { words: words(ingredients), weight: 1 },
      { words: words(recipe.description), weight: 0.5 },
    ],
  };
}

/** Scores a recipe against a query; 0 means it does not match. */
export function scoreRecipe(index: SearchIndex, query: string) {
  const terms = words(query);
  if (terms.length === 0) return 1;
  let total = 0;
  for (const term of terms) {
    let best = 0;
    for (const field of index.fields) {
      for (const word of field.words) best = Math.max(best, wordScore(term, word) * field.weight);
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

/** Returns matching recipes, best first. An empty query returns every recipe in order. */
export function searchRecipes(indexes: SearchIndex[], query: string) {
  return indexes
    .map((index) => ({ recipe: index.recipe, score: scoreRecipe(index, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title))
    .map((r) => r.recipe);
}
