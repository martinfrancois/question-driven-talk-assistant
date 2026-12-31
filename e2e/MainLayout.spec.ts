import { test, expect } from "@playwright/test";
import { QrCodeComponentPage } from "./pageobjects/QrCodeComponentPage";
import { MainLayoutPage } from "./pageobjects/MainLayoutPage";
import { HelpModalPage } from "./pageobjects/HelpModalPage";
import { QuestionItemPage } from "./pageobjects/QuestionItemPage";
import { QuestionListPage } from "./pageobjects/QuestionListPage";
import { StorageName } from "@/stores";
import { StorageKey } from "./storage-keys";

test.describe("MainLayout e2e tests", () => {
  let mainLayoutPage: MainLayoutPage;

  test.beforeEach(async ({ page }) => {
    mainLayoutPage = new MainLayoutPage(page);
    await mainLayoutPage.goto();
  });

  test("should edit header in MainLayout", async () => {
    // given
    const newTitle = "New Title";
    expect(await mainLayoutPage.header.textContent()).not.toBe(newTitle);

    // when
    await mainLayoutPage.editHeader(newTitle);

    // then
    expect(await mainLayoutPage.header.textContent()).toBe(newTitle);
  });

  ["Enter", "Space"].forEach((key: string) => {
    test(`should edit header in MainLayout with the ${key} key`, async () => {
      // given
      const newTitle = "New Title";
      expect(await mainLayoutPage.header.textContent()).not.toBe(newTitle);

      // when
      await mainLayoutPage.editHeaderWithKeyboard(newTitle, key);

      // then
      expect(await mainLayoutPage.header.textContent()).toBe(newTitle);
    });
  });

  test("should reach Close from the title field without saving edits", async ({
    page,
  }) => {
    const title = await mainLayoutPage.header.innerText();
    await mainLayoutPage.header.press("Enter");
    const dialog = page.getByRole("dialog");
    const input = dialog.getByRole("textbox");
    await expect(input).toBeFocused();
    await input.fill("Unsaved title");

    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(mainLayoutPage.header).toHaveText(title);
  });

  test("should edit footer in MainLayout", async () => {
    // given
    const newFooter = "New Footer";
    expect(await mainLayoutPage.footer.textContent()).not.toBe(newFooter);

    // when
    await mainLayoutPage.editFooter(newFooter);

    // then
    expect(await mainLayoutPage.footer.textContent()).toBe(newFooter);
  });

  ["Enter", "Space"].forEach((key: string) => {
    test(`should edit footer in MainLayout with the ${key} key`, async () => {
      // given
      const newFooter = "New Footer";
      expect(await mainLayoutPage.footer.textContent()).not.toBe(newFooter);

      // when
      await mainLayoutPage.editFooterWithKeyboard(newFooter, key);

      // then
      expect(await mainLayoutPage.footer.textContent()).toBe(newFooter);
    });
  });

  test("should toggle time format in TimeDisplay", async () => {
    // given
    const initialFormat =
      await mainLayoutPage.timeDisplay.getAttribute("data-time-format");

    // when
    await mainLayoutPage.toggleTimeFormat();
    const toggledFormat =
      await mainLayoutPage.timeDisplay.getAttribute("data-time-format");

    // then
    expect(toggledFormat).not.toEqual(initialFormat);
  });

  test("should not open fullscreen QR code when URL is empty", async () => {
    // when
    await mainLayoutPage.toggleFullscreenQrCode();

    // then
    await expect(mainLayoutPage.fullscreenQrCode).toBeHidden();
  });
});

test.describe("MainLayout e2e tests that seed localStorage", () => {
  let mainLayoutPage: MainLayoutPage;

  test.beforeEach(({ page }) => {
    mainLayoutPage = new MainLayoutPage(page);
  });

  test("empty header in MainLayout should be editable", async () => {
    // given
    await mainLayoutPage.seedLocalStorage(StorageName.LAYOUT, {
      [StorageKey.TITLE]: "",
    });
    await mainLayoutPage.goto();
    const newTitle = "New Title";
    expect(await mainLayoutPage.header.textContent()).not.toBe(newTitle);

    // when
    await mainLayoutPage.editHeader(newTitle);

    // then
    expect(await mainLayoutPage.header.textContent()).toBe(newTitle);
  });

  test("empty footer in MainLayout should be editable", async () => {
    // given
    await mainLayoutPage.seedLocalStorage(StorageName.LAYOUT, {
      [StorageKey.FOOTER]: "",
    });
    await mainLayoutPage.goto();
    const newFooter = "New Footer";
    expect(await mainLayoutPage.footer.textContent()).not.toBe(newFooter);

    // when
    const footerHandle = await mainLayoutPage.footer.elementHandle();
    expect(footerHandle).not.toBeNull();
    if (footerHandle) {
      const heightWithoutPadding = await mainLayoutPage.page.evaluate((el) => {
        const style = window.getComputedStyle(el);
        let height = parseFloat(style.height);
        height -= parseFloat(style.paddingTop);
        height -= parseFloat(style.paddingBottom);
        return height;
      }, footerHandle);
      expect(heightWithoutPadding).toBeGreaterThan(0);
    }
    await mainLayoutPage.editFooter(newFooter);

    // then
    expect(await mainLayoutPage.footer.textContent()).toBe(newFooter);
  });

  test("should open and close fullscreen QR code", async ({ page }) => {
    // given
    const qrCodeComponentPage = new QrCodeComponentPage(page);
    await qrCodeComponentPage.gotoWithExampleQrCodeUrl();

    // when
    await mainLayoutPage.toggleFullscreenQrCode();

    // then
    await expect(mainLayoutPage.fullscreenQrCode).toBeVisible();

    // when
    await mainLayoutPage.toggleFullscreenQrCode();

    // then
    await expect(mainLayoutPage.fullscreenQrCode).toBeHidden();
  });

  test("should close fullscreen QR code with Escape", async ({ page }) => {
    // given
    const qrCodeComponentPage = new QrCodeComponentPage(page);
    await qrCodeComponentPage.gotoWithExampleQrCodeUrl();

    // when
    await mainLayoutPage.toggleFullscreenQrCode();

    // then
    await expect(mainLayoutPage.fullscreenQrCode).toBeVisible();

    // when
    await mainLayoutPage.press("Escape");

    // then
    await expect(mainLayoutPage.fullscreenQrCode).toBeHidden();
  });

  test("keeps typing and Tab inside the QR dialog until the backdrop is clicked", async ({
    page,
  }) => {
    await new QrCodeComponentPage(page).gotoWithExampleQrCodeUrl();
    const question = new QuestionItemPage(
      page,
      new QuestionListPage(page).questionItems.first(),
    );
    await question.focusTextarea();
    await page.keyboard.press("Control+q");
    const qr = mainLayoutPage.fullscreenQrCode;
    const focusedQr = qr.and(page.locator(":focus-within"));
    await expect(focusedQr).toBeVisible();
    await expect(qr).toHaveAccessibleName("Full Screen QR Code");
    await page.keyboard.type("test");
    for (const key of ["Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      await expect(focusedQr).toBeVisible();
    }

    await qr.click({ position: { x: 5, y: 5 } });
    await expect(qr).toBeHidden();
    await question.expectFocused();
    await question.expectText("");
  });

  for (const first of ["Help", "QR code"]) {
    test(`Escape closes only the top dialog when ${first} opens first`, async ({
      page,
    }) => {
      await new QrCodeComponentPage(page).gotoWithExampleQrCodeUrl();
      const help = new HelpModalPage(page).modal;
      const qr = mainLayoutPage.fullscreenQrCode;
      const [bottom, top] = first === "Help" ? [help, qr] : [qr, help];
      const focused = page.locator(":focus-within");
      await page.keyboard.press(first === "Help" ? "Control+h" : "Control+q");
      await expect(bottom.and(focused)).toBeVisible();
      await page.keyboard.press(first === "Help" ? "Control+q" : "Control+h");
      await expect(top.and(focused)).toBeVisible();
      await expect(bottom).toHaveAttribute("aria-hidden", "true");
      // Check that the last dialog also receives pointer events at the center.
      await top.click({ trial: true });
      await page.keyboard.press("Tab");
      await expect(top.and(focused)).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(top).toBeHidden();
      await expect(bottom.and(focused)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(bottom).toBeHidden();
    });
  }
});
