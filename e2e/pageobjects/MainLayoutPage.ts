import { Page, Locator } from "@playwright/test";
import { AppPage } from "./AppPage";

export class MainLayoutPage extends AppPage {
  readonly container: Locator;
  readonly header: Locator;
  readonly footer: Locator;
  readonly fullscreenQrCode: Locator;
  readonly timeDisplay: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId("main-layout-container");
    this.header = page.getByTestId("main-header");
    this.footer = page.getByTestId("main-footer");
    this.fullscreenQrCode = page.getByTestId("fullscreen-qr-code");
    this.timeDisplay = page.getByTestId("time-display");
  }

  async editHeader(newTitle: string): Promise<void> {
    await this.header.click();
    await this.answerTextDialog(newTitle);
  }

  async editHeaderWithKeyboard(newTitle: string, key: string): Promise<void> {
    await this.header.press(key);
    await this.answerTextDialog(newTitle);
  }

  async editFooter(newFooter: string): Promise<void> {
    await this.footer.click();
    await this.answerTextDialog(newFooter);
  }

  async editFooterWithKeyboard(newFooter: string, key: string): Promise<void> {
    await this.footer.press(key);
    await this.answerTextDialog(newFooter);
  }

  async toggleTimeFormat(): Promise<void> {
    await this.timeDisplay.click();
  }

  async toggleFullscreenQrCode(): Promise<void> {
    await this.container.press("Control+q");
  }
}
