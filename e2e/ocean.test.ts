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
      page.getByRole("heading", { name: "Direct-Measurement Ocean Coverage" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Direct-Measurement Coverage by Ocean Region" })
    ).toBeVisible();
    // The fixture's region stats include per-year figures, so the growth panels render.
    await expect(
      page.getByRole("heading", { name: "Newly Mapped Area by Ocean Region" })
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

test("explains the map when the browser has no WebGL2", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // As on a browser or device without WebGL2, such as a CI machine with no GPU.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type === "webgl2") return null;
      return (getContext as (...args: unknown[]) => RenderingContext | null).call(
        this,
        type,
        ...rest
      );
    } as typeof getContext;
  });

  await page.goto("/posts/mapping-the-seafloor");
  await expect(page.getByText("This map needs WebGL2")).toBeVisible();
  await expect(page.getByRole("group", { name: "Map layer" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Newly Mapped Area per Year" })).toBeVisible();
  expect(errors).toEqual([]);
});
