import { expect, test } from "@playwright/test";

test.describe("home page", () => {
  test("renders heading, city canvas, bio and projects without console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await page.goto("/");
    await expect(page).toHaveTitle("Neal Horner · nealhorner.com");
    await expect(page.getByRole("heading", { level: 1, name: "Neal Horner" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByRole("heading", { level: 3 }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Country Identification/ })).toHaveAttribute(
      "href",
      "/posts/country-identification"
    );
    await expect(page.getByRole("link", { name: /Geography Quiz/ })).toHaveAttribute(
      "href",
      "/posts/geography-quiz"
    );

    expect(errors).toEqual([]);
  });

  test("city canvas actually draws something", async ({ page }) => {
    await page.goto("/");
    await expect
      .poll(() =>
        page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
          const ctx = canvas.getContext("2d")!;
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
          for (let i = 3; i < data.length; i += 4) if (data[i] !== 0) return true;
          return false;
        })
      )
      .toBe(true);
  });
});

test.describe("home page layout", () => {
  for (const width of [375, 768, 1024, 1280, 1920, 3440]) {
    test(`fits a ${width}px wide screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);

      const main = (await page.locator("main").boundingBox())!;
      expect(main.width).toBe(Math.min(width, 1152));

      const bio = (await page.getByText("I'm a geographer").boundingBox())!;
      expect(bio.x).toBeGreaterThanOrEqual(16);
      expect(bio.x + bio.width).toBeLessThanOrEqual(width - 16);
      expect(bio.width).toBeLessThanOrEqual(768);

      const city = (await page.locator("canvas").boundingBox())!;
      expect(Math.abs(city.x + city.width / 2 - width / 2)).toBeLessThanOrEqual(1);

      // The whole city is visible: nothing is drawn in the canvas's outermost columns.
      await expect
        .poll(() =>
          page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
            const ctx = canvas.getContext("2d")!;
            const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const drawn = (x: number) => {
              for (let y = 0; y < canvas.height; y++)
                if (data[(y * canvas.width + x) * 4 + 3] !== 0) return true;
              return false;
            };
            return {
              middle: drawn(canvas.width >> 1),
              left: drawn(0),
              right: drawn(canvas.width - 1),
            };
          })
        )
        .toEqual({ middle: true, left: false, right: false });
    });
  }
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
