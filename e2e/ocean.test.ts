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

    // Each chart's values can be read as a table without hovering.
    await page.getByText("Show as a table").first().click();
    await expect(page.getByRole("columnheader", { name: "Newly mapped (km²)" })).toBeVisible();

    const depth = page.getByRole("button", { name: "Depth" });
    await depth.click();
    await expect(depth).toHaveAttribute("aria-pressed", "true");

    expect(errors).toEqual([]);
  });
});
