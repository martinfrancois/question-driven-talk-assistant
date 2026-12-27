import { interact } from "./react.ts";

/**
 * Test-only helpers for `TextEditDialog`. Radix renders it into a portal, so
 * they look for it in the whole document.
 */
const dialog = (): HTMLElement | null =>
  document.querySelector("[data-testid='text-edit-dialog']");

const button = (name: string): HTMLButtonElement | undefined =>
  Array.from(dialog()?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === name,
  );

/** The title of the open dialog, or null when none is open. */
export const textEditDialogTitle = (): string | null =>
  dialog()?.querySelector("h2")?.textContent ?? null;

export const textEditInput = (): HTMLInputElement | null =>
  dialog()?.querySelector("input") ?? null;

export const cancelTextEdit = (): Promise<void> =>
  interact(() => button("Cancel")?.click());

export const saveTextEdit = async (text: string): Promise<void> => {
  const input = textEditInput();
  if (!input) throw new Error("text edit dialog not open");
  input.value = text;
  await interact(() => button("Save")?.click());
};
