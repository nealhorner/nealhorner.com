import { describe, expect, it } from "vitest";
import {
  findIngredient,
  formatIngredient,
  formatServings,
  formatStep,
  formatText,
  stepErrors,
} from "./format.ts";
import { indexRecipe, searchRecipes, wordScore } from "./search.ts";
import type { Ingredient, Recipe, RecipeFile } from "./types.ts";
import { formatQuantity, formatTemperature, parseAmount, parseNumber } from "./units.ts";
import { parseRecipe } from "./validate.ts";

const one = (value: number) => ({ min: value, max: value });
const qty = (value: number, unit: string | undefined, system: "imperial" | "metric") =>
  formatQuantity(one(value), unit, system);

describe("parseNumber / parseAmount", () => {
  it.each([
    [2, 2],
    ["1.5", 1.5],
    ["1 1/2", 1.5],
    ["1/3", 1 / 3],
    ["½", 0.5],
    ["1½", 1.5],
  ])("parses %j", (input, expected) => expect(parseNumber(input)).toBeCloseTo(expected));

  it.each([["two"], ["1/0"], [-1], [""], [0], ["0"], ["0/2"], ["0.0"]])("rejects %j", (input) => {
    expect(parseNumber(input)).toBeNull();
  });

  it("parses ranges and rejects reversed ones", () => {
    expect(parseAmount([2, "3"])).toEqual({ min: 2, max: 3 });
    expect(parseAmount([3, 2])).toBeNull();
  });
});

describe("imperial volume", () => {
  it("keeps the written unit when it reads well", () => {
    expect(qty(4.5, "tbsp", "imperial")).toBe("4½ tbsp");
    expect(qty(0.5, "tsp", "imperial")).toBe("½ tsp");
    expect(qty(2.5, "cup", "imperial")).toBe("2½ cups");
  });

  it("moves to a bigger or smaller unit as the recipe scales", () => {
    expect(qty(16, "tbsp", "imperial")).toBe("1 cup");
    expect(qty(1 / 6, "cup", "imperial")).toBe("2⅔ tbsp");
    expect(qty(12, "tsp", "imperial")).toBe("¼ cup");
  });

  it("does not round to a fraction that changes the amount noticeably", () => {
    // 9 tbsp is 0.5625 cups: neither ½ nor ⅔ cup is close enough.
    expect(qty(9, "tbsp", "imperial")).toBe("9 tbsp");
  });

  it("converts metric volumes", () => {
    expect(qty(80, "ml", "imperial")).toBe("⅓ cup");
    expect(qty(10, "ml", "imperial")).toBe("2 tsp");
  });
});

describe("metric volume", () => {
  it("converts cups to ml and litres", () => {
    expect(qty(1, "cup", "metric")).toBe("235 ml");
    expect(qty(1 / 3, "cup", "metric")).toBe("80 ml");
    expect(qty(6, "cup", "metric")).toBe("1.4 L");
  });

  it("keeps small spoon measures as spoons", () => {
    expect(qty(2, "tbsp", "metric")).toBe("2 tbsp");
    expect(qty(0.5, "tsp", "metric")).toBe("½ tsp");
  });

  it("turns large spoon measures into ml", () => {
    expect(qty(8, "tbsp", "metric")).toBe("120 ml");
  });
});

describe("mass", () => {
  it("converts pounds and ounces to grams and kilograms", () => {
    expect(qty(6, "oz", "metric")).toBe("170 g");
    expect(qty(3, "lb", "metric")).toBe("1.35 kg");
  });

  it("shows ounces below a pound, then pounds", () => {
    expect(qty(150, "g", "imperial")).toBe("5 oz");
    expect(qty(1.5, "lb", "imperial")).toBe("1½ lb");
    expect(qty(500, "g", "imperial")).toBe("1 lb 2 oz");
  });
});

describe("counts", () => {
  it("scales without converting and uses unit plurals", () => {
    expect(qty(3, "clove", "metric")).toBe("3 cloves");
    expect(qty(0.5, undefined, "imperial")).toBe("½");
    expect(formatQuantity({ min: 2, max: 3 }, "leaf", "imperial")).toBe("2–3 leaves");
  });
});

describe("formatIngredient", () => {
  const lime: Ingredient = { amount: one(1), name: "lime", note: "cut into wedges" };

  it("pluralizes unitless counts above one", () => {
    expect(formatIngredient(lime, 2, "imperial").name).toBe("limes");
    expect(formatIngredient(lime, 0.5, "imperial").name).toBe("lime");
    expect(formatIngredient({ ...lime, plural: "limes, juiced" }, 3, "metric").name).toBe(
      "limes, juiced"
    );
  });

  it("prefers the source's own amount for the chosen system", () => {
    const flour: Ingredient = {
      amount: one(1.25),
      unit: "cup",
      name: "flour",
      alt: { amount: one(150), unit: "g" },
    };
    expect(formatIngredient(flour, 1, "imperial").quantity).toBe("1¼ cups");
    expect(formatIngredient(flour, 1, "metric").quantity).toBe("150 g");
    expect(formatIngredient(flour, 2, "metric").quantity).toBe("300 g");
  });

  it("leaves to-taste ingredients without a quantity", () => {
    expect(formatIngredient({ amount: null, name: "salt" }, 4, "metric").quantity).toBe("");
  });

  it("formats tokens in notes", () => {
    const squash: Ingredient = { amount: one(1), name: "squash", note: "in {len:3/4in} cubes" };
    expect(formatIngredient(squash, 1, "metric").note).toBe("in 2 cm cubes");
  });

  it("converts package sizes in notes without scaling them", () => {
    const milk: Ingredient = {
      amount: one(1),
      unit: "can",
      name: "milk",
      note: "{qty:15 oz} can",
    };
    expect(formatIngredient(milk, 2, "imperial")).toMatchObject({
      quantity: "2 cans",
      note: "15 oz can",
    });
    expect(formatIngredient(milk, 2, "metric").note).toBe("430 g can");
  });
});

describe("instruction steps", () => {
  it("converts temperatures, sizes and quantities", () => {
    const step = "Heat to {temp:425F}, use a {len:9x13in} dish and add {qty:1/4 cup} water.";
    expect(formatText(step, 1, "imperial")).toBe(
      "Heat to 425°F, use a 9 × 13 in dish and add ¼ cup water."
    );
    expect(formatText(step, 2, "metric")).toBe(
      "Heat to 220°C, use a 23 × 33 cm dish and add 120 ml water."
    );
  });

  it("marks changing values so they can be highlighted", () => {
    expect(formatStep("Bake at {temp:180C}.", 1, "imperial")).toEqual([
      { text: "Bake at " },
      { value: "350°F", kind: "temp" },
      { text: "." },
    ]);
  });

  it("reports bad tokens", () => {
    expect(stepErrors("{temp:hot}")).toHaveLength(1);
    expect(stepErrors("{qty:2 handfulls}")).toHaveLength(1);
    expect(stepErrors("{weight:2kg}")).toHaveLength(1);
    expect(stepErrors("{temp:200C} and {len:20cm}")).toEqual([]);
  });

  describe("ingredient references", () => {
    const ingredients: Ingredient[] = [
      { amount: one(2), name: "lime" },
      { id: "dressing oil", amount: one(3), unit: "tbsp", name: "olive oil" },
      { id: "roasting oil", amount: one(0.25), unit: "cup", name: "olive oil" },
      { amount: null, name: "flaky salt" },
    ];
    const text = (step: string, scale = 1, system: "imperial" | "metric" = "imperial") =>
      formatText(step, scale, system, ingredients);

    it("shows the scaled, converted quantity with the name", () => {
      expect(text("Juice {ing:lime}.")).toBe("Juice 2 limes.");
      expect(text("Juice {ing:Lime}.", 0.5)).toBe("Juice 1 lime.");
      expect(text("Whisk in {ing:dressing oil}.", 2, "metric")).toBe("Whisk in 90 ml olive oil.");
      expect(text("Toss with {ing:roasting oil}.")).toBe("Toss with ¼ cup olive oil.");
    });

    it("shows just the name for to-taste ingredients", () => {
      expect(text("Sprinkle with {ing:flaky salt}.")).toBe("Sprinkle with flaky salt.");
    });

    it("separates quantity and name so the quantity can be emphasized", () => {
      expect(formatStep("{ing:lime}", 1, "imperial", ingredients)).toEqual([
        { value: "2", kind: "ing", name: "limes" },
      ]);
    });

    it("reports missing and ambiguous references", () => {
      expect(stepErrors("{ing:olive oil}", ingredients)[0]).toMatch(
        /is not in the ingredient list/
      );
      expect(stepErrors("{ing:lemon}", ingredients)[0]).toMatch(/not in the ingredient list/);
      expect(
        findIngredient("olive oil", [
          { amount: null, name: "olive oil" },
          { amount: null, name: "olive oil" },
        ])
      ).toMatch(/more than one/);
      expect(stepErrors("{ing:roasting oil} and {ing:lime}", ingredients)).toEqual([]);
    });
  });

  it("keeps half inches in pan sizes", () => {
    expect(formatText("{len:8 1/2in}", 1, "imperial")).toBe("8½ in");
    expect(formatText("{len:8 1/2in}", 1, "metric")).toBe("22 cm");
  });

  it("rounds oven temperatures to dial steps", () => {
    expect(formatTemperature(350, "F", "metric")).toBe("175°C");
    expect(formatTemperature(200, "C", "imperial")).toBe("400°F");
  });
});

describe("formatServings", () => {
  it("scales servings and named yields", () => {
    expect(formatServings(4, undefined, 0.5)).toBe("Serves 2");
    expect(formatServings(1, undefined, 0.5)).toBe("Serves ½");
    expect(formatServings(15, "tacos", 2)).toBe("Makes 30 tacos");
  });
});

// ---------------------------------------------------------------------------------------------

const file = (overrides: Partial<RecipeFile> = {}): RecipeFile => ({
  slug: "test-dish",
  title: "Test Dish",
  description: "A dish for tests.",
  type: "main",
  keywords: ["test"],
  servings: 2,
  ingredients: [{ items: [{ amount: 1, unit: "cup", name: "rice" }] }],
  instructions: [{ steps: ["Cook at {temp:200C}."] }],
  source: { url: "https://example.com/dish", title: "Dish" },
  ...overrides,
});

describe("parseRecipe", () => {
  it("accepts a valid recipe and parses amounts", () => {
    const { recipe, errors } = parseRecipe(file(), "test-dish");
    expect(errors).toEqual([]);
    expect(recipe!.ingredients[0].items[0].amount).toEqual({ min: 1, max: 1 });
  });

  it("collects every problem", () => {
    const { errors } = parseRecipe(
      file({
        slug: "other",
        type: "snack" as RecipeFile["type"],
        ingredients: [{ items: [{ amount: "lots", unit: "bucket", name: "rice" }] }],
        instructions: [{ steps: ["{temp:warm}"] }],
        source: { url: "not a url", title: "" },
      }),
      "test-dish"
    );
    expect(errors.join("\n")).toMatch(/slug/);
    expect(errors.join("\n")).toMatch(/type/);
    expect(errors.join("\n")).toMatch(/unknown unit "bucket"/);
    expect(errors.join("\n")).toMatch(/not a number/);
    expect(errors.join("\n")).toMatch(/temperature/);
    expect(errors.join("\n")).toMatch(/source.url/);
  });

  it("requires alt amounts to be in the other system", () => {
    const ingredients = [
      { items: [{ amount: 1, unit: "cup", name: "rice", alt: { amount: 2, unit: "cup" } }] },
    ];
    expect(parseRecipe(file({ ingredients }), "test-dish").errors).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------------------------

const recipe = (title: string, extra: Partial<Recipe> = {}): Recipe => ({
  ...(parseRecipe(file(), "test-dish").recipe as Recipe),
  slug: title.toLowerCase().replace(/\W+/g, "-"),
  title,
  ...extra,
});

describe("search", () => {
  const recipes = [
    recipe("Home-Style Pork Carnitas", { keywords: ["tacos"], cuisine: "Mexican" }),
    recipe("Potato-Fennel Gratin", { keywords: ["Gruyère"] }),
    recipe("Red Lentil Dahl", { cuisine: "Indian" }),
  ].map(indexRecipe);
  const titles = (query: string) => searchRecipes(recipes, query).map((r) => r.title);

  it("matches prefixes, typos, accents and dropped letters", () => {
    expect(titles("carn")).toEqual(["Home-Style Pork Carnitas"]);
    expect(titles("carnitis")).toEqual(["Home-Style Pork Carnitas"]);
    expect(titles("gruyere")).toEqual(["Potato-Fennel Gratin"]);
    expect(titles("grtn")).toEqual(["Potato-Fennel Gratin"]);
  });

  it("searches keywords and cuisine, and needs every word to match", () => {
    expect(titles("indian")).toEqual(["Red Lentil Dahl"]);
    expect(titles("mexican tacos")).toEqual(["Home-Style Pork Carnitas"]);
    expect(titles("mexican dahl")).toEqual([]);
  });

  it("returns everything for an empty query", () => {
    expect(titles("  ")).toHaveLength(3);
  });

  it("scores closer matches higher", () => {
    expect(wordScore("pork", "pork")).toBeGreaterThan(wordScore("pork", "porkchop"));
    expect(wordScore("por", "pork")).toBeGreaterThan(wordScore("prk", "pork"));
    expect(wordScore("xyz", "pork")).toBe(0);
  });
});
