import { expect, test } from "@playwright/test";

test.describe("home page", () => {
  test("renders heading, city canvas, bio and projects without console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await page.goto("/");
    await expect(page).toHaveTitle("nealhorner.com");
    await expect(page.getByRole("heading", { level: 1, name: "Neal Horner" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByRole("heading", { level: 3 }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Country Identification/ })).toHaveAttribute(
      "href",
      "/posts/Country_Identification"
    );
    await expect(page.getByRole("link", { name: /Geography Quiz/ })).toHaveAttribute(
      "href",
      "/posts/Geography_Quiz"
    );

    expect(errors).toEqual([]);
  });

  test("city canvas actually draws something", async ({ page }) => {
    await page.goto("/");
    const painted = await page.locator("canvas").evaluate(async (canvas: HTMLCanvasElement) => {
      await new Promise((r) => setTimeout(r, 500));
      const ctx = canvas.getContext("2d")!;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 3; i < data.length; i += 4) if (data[i] !== 0) return true;
      return false;
    });
    expect(painted).toBe(true);
  });
});

test.describe("color scheme", () => {
  const bg = (page: import("@playwright/test").Page) =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test("is light when the system prefers light", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    expect(await bg(page)).toBe("rgb(255, 255, 255)");
  });

  test("is dark when the system prefers dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect(await bg(page)).toBe("rgb(10, 10, 10)");
  });

  test("follows system changes live and offers no manual toggle", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.getByRole("button", { name: /theme/i })).toHaveCount(0);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => bg(page)).toBe("rgb(10, 10, 10)");
  });
});

test.describe("not found", () => {
  test("shows the 404 page with a way home", async ({ page }) => {
    await page.goto("/definitely-not-a-page");
    await expect(
      page.getByRole("heading", { name: "This page could not be found." })
    ).toBeVisible();
    await page.getByRole("link", { name: "Go back home" }).click();
    await expect(page).toHaveURL("/");
  });
});
