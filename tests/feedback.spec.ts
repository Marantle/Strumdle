/**
 * The game hint and search. Challenge #1's answer is Mock Song 1, from Guitar Hero.
 */
import { test, expect, type Page } from "@playwright/test";

async function makeGuess(page: Page, text: string) {
  await page.getByPlaceholder(/Guess the song/).fill(text);
  await page.getByRole("listitem").filter({ hasText: text }).first().click();
}

function strip(page: Page, short: string) {
  return page.getByTestId("game-strip").getByText(short, { exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/1");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("strumdle-welcome-seen", "1");
    localStorage.setItem("strumdle-whats-new-seen", "9999-12-31");
  });
  await page.goto("/1");
});

test("a guess from another game rules that game out", async ({ page }) => {
  await expect(page.getByTestId("game-strip")).not.toBeVisible();
  // Mock Song 2 is from Guitar Hero II
  await makeGuess(page, "Mock Song 2");
  await expect(page.getByTestId("guess-game")).toHaveText("GH2");
  await expect(page.getByTestId("guess-game")).toHaveAttribute("title", "Wrong Guitar Hero game");
  await expect(strip(page, "GH2")).toHaveAttribute("data-state", "out");
  await expect(strip(page, "GH1")).toHaveAttribute("data-state", "open");
  await expect(strip(page, "GH3")).toHaveAttribute("data-state", "open");
});

test("a guess from the right game marks that game", async ({ page }) => {
  // Mock Song 6 has the answer's artist and game
  await makeGuess(page, "Mock Song 6");
  await expect(page.getByTestId("guess-game")).toHaveText("GH1");
  await expect(page.getByTestId("guess-game")).toHaveAttribute("title", "Right Guitar Hero game");
  await expect(page.getByTestId("guess-entry")).not.toContainText("Artist");
  await expect(strip(page, "GH1")).toHaveAttribute("data-state", "found");
  await expect(strip(page, "GH5")).toHaveAttribute("data-state", "out");
});

test("search marks guessed songs and never hides the rest", async ({ page }) => {
  await makeGuess(page, "Mock Song 5");
  await page.getByPlaceholder(/Guess the song/).fill("Mock Song");
  const items = page.getByRole("listitem");
  await expect(items).toHaveCount(7);
  await expect(items.filter({ hasText: "Mock Song 5" })).toContainText("Guessed");
  await expect(items.filter({ hasText: "Mock Song 2" })).not.toContainText("Guessed");
});

test("a guessed song cannot be guessed again", async ({ page }) => {
  await makeGuess(page, "Mock Song 2");
  await page.getByPlaceholder(/Guess the song/).fill("Mock Song 2");
  await page.getByRole("listitem").filter({ hasText: "Mock Song 2" }).first().click();
  await expect(page.getByTestId("guess-entry")).toHaveCount(1);
});

test("clicking the empty search box lists every song", async ({ page }) => {
  await page.getByPlaceholder(/Guess the song/).click();
  await expect(page.getByRole("listitem")).toHaveCount(7);
  await expect(page.getByRole("listitem").first()).toContainText("Mock Song 1");
});

test("search by game name lists that game's songs", async ({ page }) => {
  const search = page.getByPlaceholder(/Guess the song/);
  const items = page.getByRole("listitem");
  for (const query of ["gh3", "Guitar Hero III", "guitar hero 3"]) {
    await search.fill(query);
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toContainText("Mock Song 3");
    await expect(items.nth(1)).toContainText("Mock Song 7");
  }
  await search.fill("world tour");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("Mock Song 4");
});

test("hints are on by default and the checkbox turns them off", async ({ page }) => {
  const hints = page.getByLabel("Hints");
  await expect(hints).toBeChecked();
  await makeGuess(page, "Mock Song 2");
  await expect(page.getByTestId("game-strip")).toBeVisible();
  await hints.uncheck();
  await expect(page.getByTestId("game-strip")).not.toBeVisible();
  await expect(page.getByTestId("guess-game")).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Hints")).not.toBeChecked();
  await expect(page.getByTestId("game-strip")).not.toBeVisible();
});
