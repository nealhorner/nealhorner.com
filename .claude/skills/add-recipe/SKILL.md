---
name: add-recipe
description: Turn a recipe web page link into a recipe on this site (a data file in src/lib/recipes/data/). Use when asked to add, import or convert a recipe from a URL, or to fix one already imported.
---

# Add a recipe from a link

Every recipe page on this site is generated from one JSON file in `src/lib/recipes/data/<slug>.json`.
There are no per-recipe pages or components: adding the file adds the page at `/recipes/<slug>`, the
card in `/recipes`, the search entry and the sitemap entry. The shape is `RecipeFile` in
`src/lib/recipes/types.ts`; read it first.

## 1. Get the recipe

1. Fetch the URL. Recipe sites almost always embed schema.org `Recipe` JSON-LD; prefer that over
   scraped page text, because its amounts and times are exact.
2. Many recipe sites block plain fetching. If the fetch fails, open the URL in the built-in browser
   (the user asked for that site, so pass the `user_requested_site` attestation) and run this in
   the page to pull the JSON-LD:

   ```js
   (() => {
     const out = [];
     const walk = (o) => {
       if (!o || typeof o !== "object") return;
       if (Array.isArray(o)) return o.forEach(walk);
       const t = o["@type"];
       if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) out.push(o);
       if (o["@graph"]) walk(o["@graph"]);
     };
     document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
       try {
         walk(JSON.parse(s.textContent));
       } catch {}
     });
     return out;
   })();
   ```

   WP Recipe Maker cards (`.wprm-recipe-ingredient-group`) also carry section headings and metric
   amounts that the JSON-LD leaves out. Read them too.

3. If the page is gone (404/410), is not a single recipe (a homepage, a shop), or still cannot be
   read, stop and tell the user. Never fill in a recipe from memory.

## 2. Write the data file

- **slug**: kebab-case from the title, the same as the file name.
- **title**: the dish name, Title Case. No brand, store, restaurant or site names ("Trader
  Joe's", "Chipotle", "Allrecipes") and no marketing words ("Best Ever", "Viral", "Copycat",
  "Recipe"): "Trader Joe's Viral Dumpling Bake" becomes "Coconut Curry Dumpling Bake". The
  original name and its author are credited from `source`, which the page shows at the bottom.
- **description**: one or two sentences in your own words: what it is and why it's good.
- **type**: `main`, `side`, `appetizer` or `dessert` (`RECIPE_TYPES` in `types.ts`). Salads and
  vegetable dishes served alongside something are `side`.
- **keywords**: 5 to 10 search terms: main ingredients, techniques, diet tags, alternative names.
- **servings**: a number. For yields like "15 tacos", set `servings: 15, servingsLabel: "tacos"`.
  For "6 to 8", use the lower number and mention the range in `notes`.
- **time**: whole minutes for `prep`, `cook` and `total`, only those the source gives or that the
  instructions make clear.
- **ingredients**: groups with an optional `title` ("Sauce", "To serve"), matching the source's
  sections. Each item:
  - `amount`: a number, a fraction string (`"1/3"`, `"1 1/2"`) or a range (`[2, 3]`). Omit it for
    "to taste" items, and put "to taste" in the note.
  - `unit`: a unit id from `UNITS` in `src/lib/recipes/units.ts`: `tsp`, `tbsp`, `cup`, `floz`,
    `ml`, `l`, `oz`, `lb`, `g`, `kg`, or a counted unit like `clove`, `can`, `pinch`, `head`.
    Omit it for plain counts ("2 onions").
  - `name`: lowercase except proper nouns. For a plain count use the singular ("yellow onion") and
    add `plural` only when adding "s" is wrong ("bay leaf" → "bay leaves").
  - `alt`: when the source gives both systems ("1¼ cups (150 g)"), put the other one here as
    `{ "amount": 150, "unit": "g" }`. It is shown instead of a conversion, which matters for baking.
  - `note`: preparation ("thinly sliced"), substitutions ("or water"), package sizes
    ("{qty:13.5 oz} can"). Notes convert units but never scale, because they describe one item:
    at 2× the count beside them doubles, not the can size. So a note must never hold an amount
    that should scale or a count that only matches one quantity ("about 2 large", "half of a
    bottle"); make a separate ingredient for an amount ("2 tbsp adobo sauce") and leave counts out.
  - `optional: true` for optional items.
  - `id`: only when two ingredients share a name (olive oil for roasting and for the dressing).
    Give each a short id ("roasting oil", "dressing oil") and refer to them by it.
- **instructions**: steps in your **own words**. Never copy the source's sentences. Keep every
  temperature, time, amount and doneness cue, and keep steps short (one action each). Use groups
  with titles when the source has sections. Write values that should convert or scale as tokens:
  - `{ing:fresh ginger}`: the **first time a step uses an ingredient**, refer to it by name (or
    `id`). It renders with its scaled, converted quantity ("**2 tsp** fresh ginger"), so readers
    never have to look back at the list. Later mentions are plain words ("the ginger"). Write
    the sentence so it reads well with a quantity in front: "Toss {ing:carrots} with
    {ing:roasting oil}", not "Toss the {ing:carrots}".
  - `{qty:3 tbsp}`: part of an ingredient that is split across steps ("heat {qty:1 tbsp} sesame
    oil", then "the remaining {qty:1 tbsp} sesame oil").
  - `{temp:425F}` or `{temp:220C}`: oven and cooking temperatures.
  - `{len:2in}`, `{len:3/4in}`, `{len:9x13in}`: cut sizes and pan sizes.

  Avoid step wording that only works at one quantity ("roll into 12 meatballs", "beat in the eggs
  one at a time"); describe a size instead ("balls about {len:1 1/2in} across").

  Ingredient notes take `{qty:…}` (converted, not scaled), `{temp:…}` and `{len:…}`, but not
  `{ing:…}`. Recipe `notes` take every token, and their `{qty:…}` amounts do scale. Don't put
  "an" right before a token: the converted
  value may not start with a vowel sound ("an 8½ in" becomes "an 22 cm"); write "a dish about
  {len:8 1/2in} across" instead.

- **notes**: optional tips: make-ahead, storage, substitutions, yield ranges. In your own words.
- **source**: `url` (without tracking parameters or `#` anchors), the original `title`, `author`
  when known, and `publication` (site, book or magazine).

## 3. Check it

Run these and fix anything they report:

```bash
npm run check
npm run test:unit
```

Loading the recipes validates every file (unknown units, bad amounts, bad tokens, `{ing:…}` names
that match no ingredient or more than one, slug mismatch),
and `src/lib/recipes/data.test.ts` renders each recipe at every quantity in both unit systems. Then
open `/recipes/<slug>` with `npm run dev` and look at it at 1× and 4×, in imperial and metric.
