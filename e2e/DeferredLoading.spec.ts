import { expect, test, type Route } from "@playwright/test";
import { StorageName } from "@/stores";

test.describe("Deferred loading e2e tests", () => {
  // The service worker would serve the files from its cache.
  test.use({ serviceWorkers: "block" });

  const HELP_CHUNK = /\/assets\/HelpModal-.*\.js/;
  const ANY_CHUNK = /\/assets\/(?!index-).*\.js/;

  test("should open a dialog requested before its code has loaded", async ({
    page,
  }) => {
    // given
    const held: Route[] = [];
    await page.route(HELP_CHUNK, (route) => {
      held.push(route);
    });
    await page.goto("/?disable-tour");
    await expect(page.getByRole("textbox")).toBeVisible();

    // when
    await page.keyboard.press("Control+h");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect.poll(() => held.length).toBe(1);
    await held[0].continue();

    // then
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("should keep the questions usable when the other code can't be loaded", async ({
    page,
  }) => {
    // given
    // Not through a page object: those fail the test on console errors, which
    // are expected here.
    await page.addInitScript((key) => {
      const question = { id: "1", text: "First" };
      localStorage.setItem(
        key,
        JSON.stringify({ state: { questions: [question] }, version: 0 }),
      );
    }, StorageName.QUESTIONS);
    const hasFailed = page.waitForEvent("requestfailed", {
      predicate: (request) => HELP_CHUNK.test(request.url()),
    });
    await page.route(ANY_CHUNK, (route) => route.abort());

    // when
    await page.goto("/");
    await hasFailed;
    await page.keyboard.press("Control+h");

    // then
    const question = page.getByRole("textbox");
    await expect(question).toHaveValue("First");
    await question.fill("Second");
    await question.press("Enter");
    await expect(question).toHaveCount(2);
  });
});
