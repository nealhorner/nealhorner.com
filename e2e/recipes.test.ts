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

  test("highlights a step when it is clicked or chosen by keyboard", async ({ page }) => {
    await page.goto("/recipes/red-lentil-dahl");
    const steps = page.getByRole("region", { name: "Instructions" }).getByRole("listitem");
    const current = page.locator('[aria-current="step"]');
    await expect(current).toHaveCount(0);

    // Anywhere on the step works, not just its number.
    await steps.nth(1).getByRole("paragraph").click();
    await expect(steps.nth(1)).toHaveAttribute("aria-current", "step");
    await steps.nth(3).getByRole("button", { name: "Step 4" }).click();
    await expect(steps.nth(3)).toHaveAttribute("aria-current", "step");
    await expect(current).toHaveCount(1);

    // Choosing the same step again clears it.
    await page.keyboard.press("Enter");
    await expect(current).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(steps.nth(3)).toHaveAttribute("aria-current", "step");

    // Dragging across text selects it without moving the highlight; the keyboard still works.
    const box = (await steps.nth(1).getByRole("paragraph").boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 12);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 12, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => getSelection()?.type)).toBe("Range");
    await expect(steps.nth(3)).toHaveAttribute("aria-current", "step");
    await steps.nth(2).getByRole("button", { name: "Step 3" }).focus();
    expect(await page.evaluate(() => getSelection()?.type)).toBe("Range");
    await page.keyboard.press("Enter");
    await expect(steps.nth(2)).toHaveAttribute("aria-current", "step");
  });

  test("unknown recipes show the not-found page", async ({ page }) => {
    await page.goto("/recipes/not-a-recipe");
    await expect(
      page.getByRole("heading", { name: "This page could not be found." })
    ).toBeVisible();
  });
});

test.describe("keep screen on", () => {
  test.beforeEach(async ({ page }) => {
    // Count the screen locks held, as headless browsers may refuse real ones.
    await page.addInitScript(() => {
      const held = { count: 0 };
      Object.assign(window, { screenLocks: held });
      Object.defineProperty(navigator, "wakeLock", {
        value: {
          request: async () => {
            held.count += 1;
            const lock = Object.assign(new EventTarget(), {
              released: false,
              release: async () => {
                if (lock.released) return;
                lock.released = true;
                held.count -= 1;
                lock.dispatchEvent(new Event("release"));
              },
            });
            return lock;
          },
        },
      });
    });
  });

  const locks = (page: import("@playwright/test").Page) =>
    page.evaluate(
      () => (window as unknown as { screenLocks: { count: number } }).screenLocks.count
    );

  test("keeps the screen on with a saved switch, off by default", async ({ page, context }) => {
    const toggle = page.getByRole("switch", { name: "Keep screen on" });
    await page.goto("/recipes/red-lentil-dahl");
    await expect(toggle).not.toBeChecked();
    expect(await locks(page)).toBe(0);

    await toggle.check({ force: true });
    await expect.poll(() => locks(page)).toBe(1);

    // Carries to other recipes, both by link and on a fresh load, and to a new tab.
    await page.getByRole("link", { name: "Recipes", exact: true }).click();
    await page.getByRole("link", { name: /Sticky Toffee Pudding/ }).click();
    await expect(toggle).toBeChecked();
    expect(await locks(page)).toBe(1);
    await page.goto("/recipes/chicken-stir-fry");
    await expect(toggle).toBeChecked();
    await expect.poll(() => locks(page)).toBe(1);
    const other = await context.newPage();
    await other.goto("/recipes/red-lentil-dahl");
    const otherToggle = other.getByRole("switch", { name: "Keep screen on" });
    await expect(otherToggle).toBeChecked();

    // Switching it off in one tab reaches the other.
    await otherToggle.uncheck({ force: true });
    await expect(toggle).not.toBeChecked();
    await expect.poll(() => locks(page)).toBe(0);
  });

  test("keeps an unsaved switch on when another tab changes units", async ({ page, context }) => {
    await page.goto("/recipes/red-lentil-dahl");
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("Storage is full", "QuotaExceededError");
      };
    });
    const toggle = page.getByRole("switch", { name: "Keep screen on" });
    await toggle.check({ force: true });
    await expect.poll(() => locks(page)).toBe(1);

    const other = await context.newPage();
    await other.goto("/recipes/red-lentil-dahl");
    await other.getByRole("radio", { name: "Metric" }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Metric" })).toBeChecked();
    await expect(toggle).toBeChecked();
    expect(await locks(page)).toBe(1);
  });

  test("lets the screen sleep after leaving the recipe pages", async ({ page }) => {
    await page.goto("/recipes/red-lentil-dahl");
    await page.getByRole("switch", { name: "Keep screen on" }).check({ force: true });
    await expect.poll(() => locks(page)).toBe(1);
    await page.getByRole("link", { name: "Neal Horner", exact: true }).first().click();
    await expect(page).toHaveURL("/");
    await expect.poll(() => locks(page)).toBe(0);
  });
});
