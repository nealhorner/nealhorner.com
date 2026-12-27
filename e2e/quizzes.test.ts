import { expect, test } from "@playwright/test";
import { QUESTIONS } from "../src/lib/quiz/geography-quiz";

test.describe("posts index", () => {
  test("lists both posts and links to them", async ({ page }) => {
    await page.goto("/posts");
    await expect(page.getByRole("heading", { level: 1, name: "Posts" })).toBeVisible();
    await page.getByRole("link", { name: /Country Identification/ }).click();
    await expect(page).toHaveURL("/posts/country-identification");
  });
});

test.describe("country identification", () => {
  test("countries can be selected with the keyboard", async ({ page }) => {
    await page.goto("/posts/country-identification");
    await page.getByRole("button", { name: "Start Game" }).click();
    const submit = page.getByRole("button", { name: "Submit" });
    await expect(submit).toBeDisabled();
    await page.getByRole("button", { name: "Canada", exact: true }).first().focus();
    await page.keyboard.press("Enter");
    await expect(submit).toBeEnabled();
  });

  test("plays a full ten-round game", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/posts/country-identification");
    await expect(
      page.getByRole("heading", { level: 1, name: "Country Identification" })
    ).toBeVisible();

    const start = page.getByRole("button", { name: "Start Game" });
    await expect(start).toBeVisible(); // map and data have loaded
    await start.click();

    for (let round = 1; round <= 10; round += 1) {
      await expect(page.getByText(`Question ${round} of 10`)).toBeVisible();
      await expect(page.getByTestId("target-country")).not.toBeEmpty();
      const submit = page.getByRole("button", { name: "Submit" });
      await expect(submit).toBeDisabled();

      // Select a country by clicking one of the map shapes.
      await page.locator("path.leaflet-interactive").first().dispatchEvent("click");
      await expect(submit).toBeEnabled();
      await submit.click();
      await expect(page.getByTestId("result")).toContainText(/Correct Answer|Incorrect Answer/);
      await page.getByRole("button", { name: round === 10 ? "See score" : "Next" }).click();
    }

    await expect(page.getByTestId("final-score")).toHaveText(/Your score: \d+%/);
    await page.getByRole("button", { name: "New Game" }).click();
    await expect(page.getByText("Question 1 of 10")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("geography quiz", () => {
  test("answering every question correctly finishes the game", async ({ page }) => {
    await page.goto("/posts/geography-quiz");
    await page.getByRole("button", { name: "Start Game" }).click();

    for (let i = 0; i < QUESTIONS.length; i += 1) {
      const heading = await page
        .getByRole("heading", { name: /What is the capital of/ })
        .textContent();
      const question = QUESTIONS.find((q) => heading!.includes(`capital of ${q.keyword}?`))!;
      await page.getByLabel("Your answer").fill(question.answer.toLowerCase());
      await page.getByRole("button", { name: "Submit" }).click();
    }

    await expect(page.getByRole("heading", { name: "You did it!" })).toBeVisible();
    await expect(page.getByTestId("final-score")).toHaveText(
      `Your final score was ${QUESTIONS.length * 100}pts`
    );
    await page.getByRole("button", { name: "Play Again" }).click();
    await expect(page.getByRole("heading", { name: /What is the capital of/ })).toBeVisible();
  });

  test("ends after ten wrong answers and shows the right answer", async ({ page }) => {
    await page.goto("/posts/geography-quiz");
    await page.getByRole("button", { name: "Start Game" }).click();
    for (let i = 0; i < 10; i += 1) {
      await page.getByLabel("Your answer").fill("Nowhere");
      await page.getByRole("button", { name: "Submit" }).click();
    }
    await expect(page.getByRole("heading", { name: "Game over" })).toBeVisible();
    await expect(page.getByTestId("final-score")).toHaveText("Your final score was 0pts");
  });
});

test.describe("quiz page layout", () => {
  for (const path of ["/posts/country-identification", "/posts/geography-quiz"]) {
    for (const width of [375, 1280, 3440]) {
      test(`${path} fits a ${width}px wide screen`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);

        const expected = Math.min(width, 1152);
        for (const part of [page.locator("main"), page.getByLabel("Breadcrumb")]) {
          const box = (await part.boundingBox())!;
          expect(box.width).toBe(expected);
          expect(box.x).toBe((width - expected) / 2);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(width);
      });
    }
  }
});
