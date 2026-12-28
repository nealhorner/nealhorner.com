import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";

// The preview server doesn't send the Caddyfile's headers, so apply its policy here, enforced,
// to learn whether it would break a page before it is enforced in production.
const caddyfile = readFileSync("Caddyfile", "utf8");
const policy = /Content-Security-Policy(?:-Report-Only)?\s+"([^"]+)"/.exec(caddyfile)?.[1];

test.describe("content security policy", () => {
  for (const { name, path, open } of PAGES) {
    test(`allows everything on ${name}`, async ({ page }) => {
      expect(policy).toBeTruthy();
      await page.route("**/*", async (route) => {
        if (route.request().resourceType() !== "document") return route.fallback();
        const response = await route.fetch();
        await route.fulfill({
          response,
          headers: { ...response.headers(), "content-security-policy": policy! },
        });
      });
      await page.addInitScript(() => {
        const blocked: string[] = [];
        Object.assign(window, { blocked });
        document.addEventListener("securitypolicyviolation", (e) =>
          blocked.push(`${e.effectiveDirective}: ${e.blockedURI}`)
        );
      });

      const response = await page.goto(path);
      expect(response!.headers()["content-security-policy"]).toBe(policy);
      await page.getByRole("heading").first().waitFor();
      await open?.(page);
      const blocked = await page.evaluate(
        () => (window as unknown as { blocked: string[] }).blocked
      );
      expect(blocked).toEqual([]);
    });
  }
});
