import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [375, 1280]) {
    test.describe(`accessibility, ${colorScheme}, ${width}px`, () => {
      test.use({ colorScheme, viewport: { width, height: 900 } });

      for (const { name, path, open } of PAGES) {
        test(name, async ({ page }) => {
          await page.goto(path);
          await page.getByRole("heading").first().waitFor();
          await open?.(page);

          const { violations } = await new AxeBuilder({ page }).analyze();
          // Reduced to what a failure message needs: the rule, and where and why it failed.
          const problems = violations.map(({ id, help, nodes }) => ({
            rule: `${id}: ${help}`,
            elements: nodes.map((node) => `${node.target.join(" ")}: ${node.failureSummary}`),
          }));
          expect(problems).toEqual([]);
        });
      }
    });
  }
}
