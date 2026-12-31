import { test, expect } from "@playwright/test";
import { HelpModalPage } from "./pageobjects/HelpModalPage.ts";
import { GuidedTourPage } from "./pageobjects/GuidedTourPage.ts";

test.describe("HelpModal e2e tests", () => {
  let helpModalPage: HelpModalPage;

  test.beforeEach(({ page }) => {
    helpModalPage = new HelpModalPage(page);
  });

  const testCases = [
    {
      description: "using shortcuts",
      useShortcuts: true,
    },
    {
      description: "by clicking UI elements",
      useShortcuts: false,
    },
  ];

  // Iterate over each test case and create a test for it
  testCases.forEach(({ description, useShortcuts }) => {
    test(`should open and close help ${description}`, async () => {
      // when
      await helpModalPage.open(useShortcuts);

      // then
      await expect(helpModalPage.modal).toBeVisible();

      // when
      await helpModalPage.close(useShortcuts);

      // then
      await expect(helpModalPage.modal).toBeHidden();
    });
  });

  test("should restart the guided tour", async ({ page }) => {
    // given
    await helpModalPage.open(true);
    const guidedTourPage = new GuidedTourPage(page);
    await expect(guidedTourPage.nextButton).toBeHidden();

    // when
    await helpModalPage.restartTour();

    // then
    await expect(helpModalPage.modal).toBeHidden();
    await helpModalPage.expectTourCompleted(false);
    await expect(guidedTourPage.nextButton).toBeVisible();
  });

  test("should wrap keyboard focus through Close in both directions", async ({
    page,
  }) => {
    // given
    await helpModalPage.open(true);
    const shortcuts = helpModalPage.modal
      .locator("[tabindex='0']")
      .filter({ hasText: "Shortcut" });
    await expect(shortcuts).toBeFocused();

    // when
    await page.keyboard.press("Shift+Tab");

    // then
    await expect(helpModalPage.closeButton).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(helpModalPage.restartTourButton).toBeFocused();

    // when
    await page.keyboard.press("Tab");

    // then
    await expect(helpModalPage.closeButton).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(shortcuts).toBeFocused();
  });
});
