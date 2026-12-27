import { Page, Locator, expect } from "@playwright/test";
import { AppPage } from "./AppPage";

/** One question in the list, found by its id or by the locator of its row. */
export class QuestionItemPage extends AppPage {
  readonly questionItem: Locator;
  readonly checkbox: Locator;
  readonly textarea: Locator;
  readonly reorderButton: Locator;

  constructor(page: Page, question: string | Locator) {
    super(page);
    this.questionItem =
      typeof question === "string"
        ? page.getByTestId(`question-item-${question}`)
        : question;
    this.checkbox = this.questionItem.getByTestId(/^question-checkbox-/);
    this.textarea = this.questionItem.getByRole("textbox");
    this.reorderButton = this.questionItem.getByTestId("reorder-button");
  }

  async focusTextarea(): Promise<void> {
    await this.textarea.focus();
  }

  async setText(content: string): Promise<void> {
    await this.textarea.fill(content);
  }

  /** Presses a key in the textarea, unlike `press`, which targets the page. */
  async pressKey(key: string): Promise<void> {
    await this.textarea.press(key);
  }

  /** Moves on to the next state: highlighted, then answered, then neither. */
  async clickCheckbox(): Promise<void> {
    await this.checkbox.click();
  }

  async moveUpWithShortcut(): Promise<void> {
    await this.pressKey("Control+Shift+ArrowUp");
  }

  async moveDownWithShortcut(): Promise<void> {
    await this.pressKey("Control+Shift+ArrowDown");
  }

  async moveCursorToStart(): Promise<void> {
    await this.setCursorPosition(0);
  }

  async moveCursorToEnd(): Promise<void> {
    await this.setCursorPosition((await this.textarea.inputValue()).length);
  }

  async setCursorPosition(position: number): Promise<void> {
    await this.textarea.evaluate(
      (el: HTMLTextAreaElement, pos) => el.setSelectionRange(pos, pos),
      position,
    );
  }

  async getCursorPosition(): Promise<number> {
    return await this.textarea.evaluate(
      (el: HTMLTextAreaElement) => el.selectionStart,
    );
  }

  async getFontSize(): Promise<number> {
    return await this.textarea.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
  }

  async getTextareaHeight(): Promise<number> {
    return await this.textarea.evaluate(
      (el) => el.getBoundingClientRect().height,
    );
  }

  async expectVisible(): Promise<void> {
    await expect(this.questionItem).toBeVisible();
    await expect(this.checkbox).toBeVisible();
    await expect(this.textarea).toBeVisible();
  }

  async expectDeleted(): Promise<void> {
    await expect(this.questionItem).toHaveCount(0);
  }

  async expectFocused(): Promise<void> {
    await expect(this.textarea).toBeFocused();
  }

  async expectText(text: string): Promise<void> {
    await expect(this.textarea).toHaveValue(text);
  }

  async expectHighlighted(highlighted: boolean): Promise<void> {
    await expect(this.textarea).toHaveAttribute(
      "data-highlighted",
      String(highlighted),
    );
  }

  async expectAnswered(answered: boolean): Promise<void> {
    await expect(this.checkbox).toBeChecked({ checked: answered });
  }

  async expectReorderButtonVisible(visible: boolean): Promise<void> {
    await expect(this.reorderButton).toHaveCSS("opacity", visible ? "1" : "0");
  }
}
