import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadTextEditDialog } from "@/test-utils/load-dialog.tsx";
import { render } from "vitest-browser-react";
import { act } from "@testing-library/react";
import { Header } from "./Header.tsx";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";
import {
  cancelTextEdit,
  saveTextEdit,
  textEditDialogTitle,
} from "@/test-utils/text-edit-dialog.ts";
import { StorageName } from "@/stores";
import { pressKey } from "@/test-utils/keyboard.ts";

/**
 * Renders the real `Header` against the real zustand layout store, the real
 * `@tanstack/react-hotkeys` and the real Radix dialog.
 */
describe("Header", () => {
  beforeAll(() => loadTextEditDialog());

  beforeEach(() => {
    localStorage.removeItem(StorageName.LAYOUT);
  });

  const titleButton = (container: HTMLElement): HTMLButtonElement => {
    const el = container.querySelector<HTMLButtonElement>(
      "[data-testid='main-header']",
    );
    if (!el) throw new Error("title button not rendered");
    return el;
  };

  const clickTitleButton = async (container: HTMLElement): Promise<void> => {
    await act(async () => {
      titleButton(container).click();
      await Promise.resolve();
    });
  };

  /**
   * The layout store is shared by every test in this file, so drive it to a
   * known title through the component's own edit flow first.
   */
  const renderWithTitle = async (title: string): Promise<HTMLElement> => {
    const { container } = await render(<Header />);
    await clickTitleButton(container);
    await saveTextEdit(title);
    return container;
  };

  it("renders the title held in the store", async () => {
    const container = await renderWithTitle("Ask me anything");

    expect(titleButton(container).textContent).toBe("Ask me anything");
  });

  it("stores the text entered in the dialog", async () => {
    const container = await renderWithTitle("Old title");

    await clickTitleButton(container);
    expect(textEditDialogTitle()).toBe("Edit Title");
    await saveTextEdit("New title");

    expect(titleButton(container).textContent).toBe("New title");
  });

  it("keeps the title when the dialog is cancelled", async () => {
    const container = await renderWithTitle("Unchanged");

    await clickTitleButton(container);
    await cancelTextEdit();

    expect(titleButton(container).textContent).toBe("Unchanged");
  });

  it("accepts an empty title from the dialog", async () => {
    const container = await renderWithTitle("Something");

    await clickTitleButton(container);

    await saveTextEdit("");
    expect(titleButton(container).textContent).toBe("");
  });

  it("opens the title dialog via the ctrl+shift+t hotkey", async () => {
    const container = await renderWithTitle("Before hotkey");

    await act(async () => {
      pressKey({ key: "T", code: "KeyT", ctrl: true, shift: true });
      await Promise.resolve();
    });
    expect(textEditDialogTitle()).toBe("Edit Title");
    await saveTextEdit("After hotkey");

    expect(titleButton(container).textContent).toBe("After hotkey");
  });

  it("ignores the hotkey when the shift modifier is missing", async () => {
    await renderWithTitle("Untouched");

    await act(async () => {
      pressKey({ key: "T", code: "KeyT", ctrl: true });
      await Promise.resolve();
    });

    expect(textEditDialogTitle()).toBeNull();
  });

  it("describes a filled title for assistive technology", async () => {
    const container = await renderWithTitle("My talk");

    expect(titleButton(container).getAttribute("aria-label")).toBe(
      "Title text: My talk. Click to edit title.",
    );
  });

  it("describes a whitespace-only title as empty for assistive technology", async () => {
    const container = await renderWithTitle("   ");

    expect(titleButton(container).getAttribute("aria-label")).toBe(
      "Empty title. Click to add title.",
    );
  });

  it("announces its keyboard shortcut", async () => {
    const container = await renderWithTitle("Shortcut");

    expect(titleButton(container).getAttribute("aria-keyshortcuts")).toBe(
      ariaKeyShortcuts("editTitle"),
    );
  });

  it("renders the clock alongside the title", async () => {
    const container = await renderWithTitle("With clock");

    expect(
      container.querySelector("[data-testid='time-display']"),
    ).not.toBeNull();
  });

  it("makes the click target a button inside the heading", async () => {
    const container = await renderWithTitle("Button title");

    // The heading stays a heading and the control inside it is a real button,
    // so Enter and Space activate it, it takes its place in the tab order and
    // assistive technology announces a button instead of a clickable heading.
    const button = titleButton(container);
    expect(button.tagName).toBe("BUTTON");
    expect(button.type).toBe("button");
    expect(button.closest("h1")).not.toBeNull();
    expect(button.tabIndex).toBe(0);
  });
});
