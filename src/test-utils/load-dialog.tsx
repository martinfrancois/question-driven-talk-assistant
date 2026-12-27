import type { ReactElement } from "react";
import { vi } from "vitest";
import { render } from "vitest-browser-react";
import { TextEditDialog } from "@/components/deferred.tsx";

/**
 * Test-only helper: opens a dialog from `deferred.tsx` once and waits for its
 * code. Later renders in the same file then show it at once.
 *
 * @param openDialog - The dialog with the props that open it.
 */
export async function loadDialog(openDialog: ReactElement): Promise<void> {
  const { unmount } = await render(openDialog);
  await vi.waitFor(() => {
    if (!document.querySelector("[role='dialog']"))
      throw new Error("dialog not loaded");
  });
  await unmount();
}

/** {@link loadDialog} for the dialog that edits the title, footer and URL. */
export const loadTextEditDialog = (): Promise<void> =>
  loadDialog(
    <TextEditDialog
      title=""
      label=""
      value=""
      isOpen
      onSave={vi.fn()}
      onClose={vi.fn()}
    />,
  );
