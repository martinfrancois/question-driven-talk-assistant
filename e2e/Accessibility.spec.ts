import { expect, test, type Page } from "@playwright/test";
import { AppPage } from "./pageobjects/AppPage";
import { MainLayoutPage } from "./pageobjects/MainLayoutPage";
import { QrCodeComponentPage } from "./pageobjects/QrCodeComponentPage";
import { StorageName } from "@/stores";

/**
 * Collects every text that appears in a live region which was already on the
 * page, because screen readers skip regions that arrive with their text.
 */
async function recordAnnouncements(page: Page): Promise<void> {
  await page.evaluate(() => {
    const recorded: string[] = [];
    Object.assign(window, { recorded });
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        const text = region.textContent;
        if (region.isConnected && text) recorded.push(text);
      }).observe(region, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  });
}

async function expectAnnouncements(
  page: Page,
  expected: string[],
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { recorded: string[] }).recorded,
      ),
    )
    .toEqual(expected);
}

const question = (id: string, text: string) => ({
  id,
  text,
  answered: false,
  highlighted: false,
});

test.describe("Announcements e2e tests", () => {
  const openWithQuestions = async (page: Page, texts: string[]) => {
    const appPage = new AppPage(page);
    await appPage.seedLocalStorage(StorageName.QUESTIONS, {
      questions: texts.map((text, index) => question(`q${index}`, text)),
    });
    await appPage.goto();
    await recordAnnouncements(page);
  };

  test("should announce deleting the first question", async ({ page }) => {
    await openWithQuestions(page, ["", "Second"]);

    await page.getByRole("textbox").first().press("Backspace");

    await expectAnnouncements(page, ["First question was deleted."]);
  });

  test("should announce deleting a later question", async ({ page }) => {
    await openWithQuestions(page, ["First", "", "Third"]);

    await page.getByRole("textbox").nth(1).press("Backspace");

    await expectAnnouncements(page, ["Deleted question."]);
  });

  test("should announce the same message twice", async ({ page }) => {
    await openWithQuestions(page, ["First", "", ""]);

    await page.getByRole("textbox").nth(1).press("Backspace");
    await expectAnnouncements(page, ["Deleted question."]);
    await page.getByRole("textbox").nth(1).press("Backspace");

    await expectAnnouncements(page, ["Deleted question.", "Deleted question."]);
  });

  test("should announce what Ctrl+Enter did", async ({ page }) => {
    await openWithQuestions(page, ["Why?"]);

    for (let press = 0; press < 3; press++) {
      await page.getByRole("textbox").press("Control+Enter");
    }

    await expectAnnouncements(page, [
      'Highlighted question "Why?".',
      'Marked question "Why?" as answered.',
      'Unmarked question "Why?" as answered.',
    ]);
  });

  test("should announce changes to the QR code", async ({ page }) => {
    const qrCodeComponentPage = new QrCodeComponentPage(page);
    await qrCodeComponentPage.goto();
    await recordAnnouncements(page);

    await qrCodeComponentPage.setQrCodeURL("https://example.com");
    await qrCodeComponentPage.setQrCodeURL("https://example.com");
    await qrCodeComponentPage.setQrCodeURL("");

    await expectAnnouncements(page, [
      "QR code now links to https://example.com.",
      "QR code hidden.",
    ]);
  });
});

test("should say how to close the full-screen QR code", async ({ page }) => {
  await new QrCodeComponentPage(page).gotoWithExampleQrCodeUrl();

  await new MainLayoutPage(page).toggleFullscreenQrCode();

  await expect(
    page.getByRole("dialog", { name: "Full Screen QR Code" }),
  ).toHaveAccessibleDescription(/^Press Escape or Ctrl \+ [QB] to close\.$/);
});

test("should let Tab leave an empty list in both directions", async ({
  page,
}) => {
  await new AppPage(page).goto();
  const question = page.getByRole("textbox");
  await question.focus();

  await page.keyboard.press("Tab");
  await expect(page.getByTestId("qr-code")).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(question).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("checkbox")).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(page.getByTestId("time-display")).toBeFocused();
});

test("should leave shortcuts alone while a text is edited", async ({
  page,
}) => {
  const mainLayoutPage = new MainLayoutPage(page);
  await mainLayoutPage.goto();
  await mainLayoutPage.header.click();
  const input = page.getByRole("textbox", { name: "Title" });
  await input.fill("Draft");

  await input.press("Control+Shift+F");
  await input.press("Control+Shift+Backspace");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Control+Shift+F");

  await expect(page.getByRole("dialog")).toHaveAccessibleName("Edit Title");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});
