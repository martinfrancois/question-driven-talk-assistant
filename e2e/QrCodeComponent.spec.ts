import { expect, test } from "@playwright/test";
import { QrCodeComponentPage } from "./pageobjects/QrCodeComponentPage";
import { StorageName } from "@/stores";
import { StorageKey } from "./storage-keys";

test.describe("QrCodeComponent e2e tests", () => {
  let qrCodeComponentPage: QrCodeComponentPage;

  test.beforeEach(({ page }) => {
    qrCodeComponentPage = new QrCodeComponentPage(page);
  });

  test("should initially not show a QR code without URL in localStorage", async () => {
    await qrCodeComponentPage.goto();
    await qrCodeComponentPage.verifyNoUrl();
  });

  test("should initially show a QR code with URL in localStorage", async () => {
    // when
    await qrCodeComponentPage.gotoWithExampleQrCodeUrl();

    // then
    await qrCodeComponentPage.verifyWithUrl();
  });

  test("should show QR code after setting a URL", async () => {
    // given
    const url = "https://example.com";
    await qrCodeComponentPage.goto();

    // when
    await qrCodeComponentPage.setQrCodeURL(url);

    // then
    await qrCodeComponentPage.verifyWithUrl();
  });

  test("should hide QR code when setting URL as empty", async () => {
    // given
    await qrCodeComponentPage.gotoWithExampleQrCodeUrl();

    // when
    await qrCodeComponentPage.setQrCodeURL("");

    // then
    await qrCodeComponentPage.verifyNoUrl();
  });

  (["bottom-right", "bottom-left"] as const).forEach((resizeDirection) => {
    test(`should shrink the QR code when dragging inwards from ${resizeDirection}`, async () => {
      // given
      await qrCodeComponentPage.gotoWithExampleQrCodeUrl();
      const initialSize = await qrCodeComponentPage.getLocalStorageData<number>(
        StorageName.QR_CODE,
        StorageKey.QR_CODE_SIZE,
      );

      // when
      await qrCodeComponentPage.resizeQrCode(resizeDirection);

      // then
      const changedSize = await qrCodeComponentPage.getLocalStorageData(
        StorageName.QR_CODE,
        StorageKey.QR_CODE_SIZE,
      );
      expect(changedSize).toBeLessThan(initialSize!);
    });
  });
});
