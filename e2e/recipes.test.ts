import { expect, test } from "@playwright/test";

test.describe("recipe list", () => {
  test("searches fuzzily and filters by course", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/recipes");
    await expect(page.getByRole("heading", { level: 1, name: "Recipes" })).toBeVisible();
    const cards = page.getByRole("main").getByRole("listitem");
    const total = await cards.count();
    expect(total).toBeGreaterThan(5);

    await page.getByLabel("Search recipes").fill("carnitis");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Pork Carnitas");
    await expect(page).toHaveURL(/\?q=carnitis/);

    await page.getByLabel("Search recipes").fill("");
    await page.getByRole("radio", { name: /Desserts/ }).check({ force: true });
    await expect(page).toHaveURL(/type=dessert/);
    await expect(cards.first()).toContainText("Sticky Toffee Pudding");

    await page.getByRole("link", { name: /Sticky Toffee Pudding/ }).click();
    await expect(page).toHaveURL("/recipes/sticky-toffee-pudding");
    expect(errors).toEqual([]);
  });

  test("restores filters from the URL", async ({ page }) => {
    await page.goto("/recipes?q=gratin");
    await expect(page.getByLabel("Search recipes")).toHaveValue("gratin");
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  });
});

test.describe("recipe page", () => {
  test("scales quantities and converts units, remembering the unit choice", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/recipes/home-style-pork-carnitas");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Home-Style Pork Carnitas");
    const ingredients = page.getByRole("region", { name: "Ingredients" });
    const instructions = page.getByRole("region", { name: "Instructions" });

    await expect(ingredients).toContainText("3 lb pork shoulder roast");
    // Steps carry the quantities too, so cooks need not look back at the list.
    await expect(instructions).toContainText("Season 3 lb pork shoulder roast");
    await expect(page.getByText("Makes 15 tacos")).toBeVisible();

    await page.getByRole("radio", { name: "2×" }).check({ force: true });
    await expect(ingredients).toContainText("6 lb pork shoulder roast");
    await expect(instructions).toContainText("Season 6 lb pork shoulder roast");
    await expect(page.getByText("Makes 30 tacos")).toBeVisible();

    await page.getByRole("radio", { name: "Metric" }).check({ force: true });
    await expect(ingredients).toContainText("2.7 kg pork shoulder roast");
    await expect(instructions).toContainText("Season 2.7 kg pork shoulder roast");
    await expect(instructions).toContainText("165°C");

    // The unit choice carries to other recipes and survives a reload; quantity resets.
    await page.goto("/recipes/sticky-toffee-pudding");
    await expect(page.getByRole("region", { name: "Ingredients" })).toContainText(
      "480 ml heavy cream"
    );
    await page.reload();
    await expect(page.getByRole("radio", { name: "Metric" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "1×" })).toBeChecked();
    expect(errors).toEqual([]);
  });

  test("unknown recipes show the not-found page", async ({ page }) => {
    await page.goto("/recipes/not-a-recipe");
    await expect(
      page.getByRole("heading", { name: "This page could not be found." })
    ).toBeVisible();
  });
});
