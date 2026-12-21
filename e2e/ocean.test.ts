import { expect, test } from "@playwright/test";

test.describe("mapping the seafloor", () => {
  test("renders the map and the stats charts without page errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/posts/mapping-the-seafloor");
    await expect(
      page.getByRole("heading", { level: 1, name: "Mapping the Seafloor" })
    ).toBeVisible();
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Direct-measurement ocean coverage" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Direct-measurement coverage by ocean region" })
    ).toBeVisible();
    // The fixture's region stats include per-year figures, so the growth panels render.
    await expect(
      page.getByRole("heading", { name: "Newly mapped area by ocean region" })
    ).toBeVisible();
    // Values come from e2e/fixtures/ocean/stats.json.
    await expect(page.getByText("~2056")).toBeVisible();
    await expect(page.getByText("29.9% of the ocean floor")).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /29\.9%/);

    // Each chart's values can be read as a table without hovering.
    await page.getByText("Show as a table").first().click();
    await expect(page.getByRole("columnheader", { name: "Newly mapped (km²)" })).toBeVisible();

    const depth = page.getByRole("button", { name: "Depth" });
    await depth.click();
    await expect(depth).toHaveAttribute("aria-pressed", "true");

    expect(errors).toEqual([]);
  });
});
