import type { Page } from "@playwright/test";

const startGame = (page: Page) => page.getByRole("button", { name: "Start Game" }).click();

/** One page of each type, plus screens only reached by playing. New page types belong here. */
export const PAGES: {
  name: string;
  path: string;
  /** Gets the page to the state to check. */
  open?: (page: Page) => Promise<void>;
  /** Matches the last external file the page asks for, if it loads any after opening. */
  lastRequest?: RegExp;
}[] = [
  { name: "home", path: "/" },
  { name: "posts", path: "/posts" },
  { name: "country identification", path: "/posts/country-identification" },
  {
    name: "country identification, in game",
    path: "/posts/country-identification",
    open: async (page) => {
      await startGame(page);
      await page.getByText("Question 1 of 10").waitFor();
    },
  },
  { name: "geography quiz", path: "/posts/geography-quiz" },
  {
    name: "geography quiz, in game",
    path: "/posts/geography-quiz",
    open: async (page) => {
      await startGame(page);
      await page.getByLabel("Your answer").waitFor();
    },
  },
  {
    name: "mapping the seafloor",
    path: "/posts/mapping-the-seafloor",
    open: (page) => page.locator(".maplibregl-canvas").waitFor(),
    // Its data layers load once the basemap has.
    lastRequest: /coverage_year\.pmtiles/,
  },
  { name: "recipes", path: "/recipes" },
  // Has optional ingredients, so it covers their label too.
  { name: "recipe", path: "/recipes/home-style-pork-carnitas" },
  { name: "not found", path: "/definitely-not-a-page" },
];
