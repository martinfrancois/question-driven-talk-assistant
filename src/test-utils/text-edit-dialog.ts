import { vi } from "vitest";
import { interact } from "./react.ts";

/**
 * Test-only helpers for `TextEditDialog`. Radix renders it into a portal, so
 * they look for it in the whole document.
 */
const dialog = (): HTMLElement | null =>
  document.querySelector("[data-testid='text-edit-dialog']");

/** Fails when the button is missing or leaves the dialog open. */
const closeWith = async (name: string): Promise<void> => {
  await interact(() => {
    const button = Array.from(dialog()?.querySelectorAll("button") ?? []).find(
      (candidate) => candidate.textContent === name,
    );
    if (!button) throw new Error(`no ${name} button in the text edit dialog`);
    button.click();
  });
  await vi.waitFor(() => {
    if (dialog()) throw new Error(`${name} left the text edit dialog open`);
  });
};

/** The title of the open dialog, or null when none is open. */
export const textEditDialogTitle = (): string | null =>
  dialog()?.querySelector("h2")?.textContent ?? null;

export const textEditInput = (): HTMLInputElement | null =>
  dialog()?.querySelector("input") ?? null;

export const cancelTextEdit = (): Promise<void> => closeWith("Cancel");

export const saveTextEdit = async (text: string): Promise<void> => {
  const input = textEditInput();
  if (!input) throw new Error("text edit dialog not open");
  input.value = text;
  await closeWith("Save");
};
