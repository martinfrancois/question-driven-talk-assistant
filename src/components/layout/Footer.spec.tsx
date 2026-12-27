import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadTextEditDialog } from "@/test-utils/load-dialog.tsx";
import { render } from "vitest-browser-react";
import { Footer } from "./Footer.tsx";
import {
  cancelTextEdit,
  saveTextEdit,
  textEditDialogTitle,
} from "@/test-utils/text-edit-dialog.ts";
import { StorageName } from "@/stores";
import { pressKey } from "@/test-utils/keyboard.ts";
import { interact } from "@/test-utils/react.ts";

/**
 * Renders the real `Footer` against the real zustand layout store, the real
 * `@tanstack/react-hotkeys` and the real Radix dialog.
 */
describe("Footer", () => {
  beforeAll(() => loadTextEditDialog());

  beforeEach(() => {
    localStorage.removeItem(StorageName.LAYOUT);
  });

  const footerButton = (container: HTMLElement): HTMLButtonElement => {
    const el = container.querySelector<HTMLButtonElement>(
      "[data-testid='main-footer']",
    );
    if (!el) throw new Error("footer button not rendered");
    return el;
  };

  /**
   * The layout store is shared by every test in this file, so drive it to a
   * known footer through the component's own edit flow first.
   */
  const renderWithFooter = async (text: string): Promise<HTMLElement> => {
    const { container } = await render(<Footer />);
    await interact(() => footerButton(container).click());
    await saveTextEdit(text);
    return container;
  };

  it("renders the footer held in the store", async () => {
    const container = await renderWithFooter("François Martin");

    expect(footerButton(container).textContent).toBe("François Martin");
  });

  it("stores the text entered in the dialog", async () => {
    const container = await renderWithFooter("Old footer");

    await interact(() => footerButton(container).click());
    expect(textEditDialogTitle()).toBe("Edit Footer");
    await saveTextEdit("New footer");

    expect(footerButton(container).textContent).toBe("New footer");
  });

  it("keeps the footer when the dialog is cancelled", async () => {
    const container = await renderWithFooter("Unchanged");

    await interact(() => footerButton(container).click());
    await cancelTextEdit();

    expect(footerButton(container).textContent).toBe("Unchanged");
  });

  it("opens the footer dialog via the ctrl+shift+f hotkey", async () => {
    const container = await renderWithFooter("Before hotkey");

    await interact(() => {
      pressKey({ key: "F", code: "KeyF", ctrl: true, shift: true });
    });
    expect(textEditDialogTitle()).toBe("Edit Footer");
    await saveTextEdit("After hotkey");

    expect(footerButton(container).textContent).toBe("After hotkey");
  });

  it("ignores the hotkey when the ctrl modifier is missing", async () => {
    await renderWithFooter("Untouched");

    await interact(() => {
      pressKey({ key: "F", code: "KeyF", shift: true });
    });

    expect(textEditDialogTitle()).toBeNull();
  });

  it("describes a filled footer for assistive technology", async () => {
    const container = await renderWithFooter("My footer");

    expect(footerButton(container).getAttribute("aria-label")).toBe(
      "Footer text: My footer. Click to edit footer.",
    );
  });

  it("describes a whitespace-only footer as empty for assistive technology", async () => {
    const container = await renderWithFooter("  ");

    expect(footerButton(container).getAttribute("aria-label")).toBe(
      "Empty footer. Click to add footer.",
    );
  });

  it("announces its keyboard shortcut", async () => {
    const container = await renderWithFooter("Shortcut");

    expect(footerButton(container).getAttribute("aria-keyshortcuts")).toBe(
      "Control+Shift+F",
    );
  });

  it("makes the click target a button inside the footer", async () => {
    const container = await renderWithFooter("Button footer");

    // The footer keeps its contentinfo landmark and the control inside it is a
    // real button, so Enter and Space activate it, it takes its place in the
    // tab order and assistive technology announces a button.
    const button = footerButton(container);
    expect(button.tagName).toBe("BUTTON");
    expect(button.type).toBe("button");
    expect(button.closest("footer")).not.toBeNull();
    expect(button.tabIndex).toBe(0);
  });
});
