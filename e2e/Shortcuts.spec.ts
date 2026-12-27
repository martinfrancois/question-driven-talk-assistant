import { expect, test } from "@playwright/test";
import { HelpModalPage } from "./pageobjects/HelpModalPage";
import { MainLayoutPage } from "./pageobjects/MainLayoutPage";
import { QrCodeComponentPage } from "./pageobjects/QrCodeComponentPage";

test.describe("Shortcuts e2e tests", () => {
  const originalKeys = {
    title: "Control+Shift+T",
    qrCode: "Control+Q",
    qrCodeUrl: "Control+Shift+Q",
  };
  const otherKeys = {
    title: "Control+Shift+H",
    qrCode: "Control+B",
    qrCodeUrl: "Control+Shift+B",
  };

  for (const { platform, keys, alternates } of [
    { platform: "MacIntel", keys: originalKeys, alternates: [] },
    { platform: "Win32", keys: otherKeys, alternates: [originalKeys] },
    { platform: "Linux x86_64", keys: otherKeys, alternates: [originalKeys] },
  ]) {
    test(`should use the shortcuts for ${platform}`, async ({ page }) => {
      // given
      await page.addInitScript((value) => {
        Object.defineProperty(navigator, "platform", { value });
        Object.defineProperty(navigator, "userAgent", { value });
      }, platform);
      const mainLayoutPage = new MainLayoutPage(page);
      await new QrCodeComponentPage(page).gotoWithExampleQrCodeUrl();

      for (const { title, qrCode, qrCodeUrl } of [keys, ...alternates]) {
        for (const [keys, name] of [
          [title, "Edit Title"],
          [qrCodeUrl, "Enter QR Code URL"],
        ]) {
          // when
          await mainLayoutPage.press(keys);

          // then
          await expect(page.getByRole("dialog", { name })).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(page.getByRole("dialog")).toBeHidden();
        }

        // when
        await mainLayoutPage.press(qrCode);

        // then
        await expect(mainLayoutPage.fullscreenQrCode).toBeVisible();
        await mainLayoutPage.press("Escape");
        await expect(mainLayoutPage.fullscreenQrCode).toBeHidden();
      }

      // when
      const helpModalPage = new HelpModalPage(page);
      await helpModalPage.openHelp(true);

      // then
      for (const [action, shortcut] of [
        ["Edit title text", keys.title],
        ["Show or hide a large QR code on the screen", keys.qrCode],
        ["Edit QR code URL", keys.qrCodeUrl],
      ]) {
        await expect(
          helpModalPage.modal.getByRole("row").filter({ hasText: action }),
        ).toContainText(
          shortcut.replace("Control", "Ctrl").split("+").join(" + "),
        );
      }
    });
  }
});
