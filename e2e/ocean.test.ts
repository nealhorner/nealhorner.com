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

    const depth = page.getByRole("button", { name: "Depth" });
    await depth.click();
    await expect(depth).toHaveAttribute("aria-pressed", "true");

    expect(errors).toEqual([]);
  });
});
