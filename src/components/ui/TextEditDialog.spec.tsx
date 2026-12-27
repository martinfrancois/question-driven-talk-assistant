import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import { useState } from "react";
import { TextEditDialog } from "./TextEditDialog.tsx";
import {
  textEditDialogTitle,
  textEditInput,
} from "@/test-utils/text-edit-dialog.ts";

const onSave = vi.fn<(value: string) => void>();

function Editor() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)}>Edit</button>
      <TextEditDialog
        title="Edit Title"
        label="Title"
        value="Ask me anything"
        isOpen={isOpen}
        onSave={onSave}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

/** Uses real key presses, because only those submit a form. */
describe("TextEditDialog", () => {
  const open = async () => {
    onSave.mockClear();
    const screen = await render(<Editor />);
    const trigger = screen.getByRole("button", { name: "Edit" }).element();
    (trigger as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(textEditDialogTitle).toBe("Edit Title");
    return { screen, trigger };
  };

  it("names the dialog and its field for assistive technology", async () => {
    const { screen } = await open();

    await expect
      .element(screen.getByRole("dialog", { name: "Edit Title" }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole("textbox", { name: "Title" }))
      .toHaveFocus();
  });

  it("replaces the current text and saves it with Enter", async () => {
    const { trigger } = await open();

    await userEvent.keyboard("My talk{Enter}");

    expect(onSave).toHaveBeenCalledExactlyOnceWith("My talk");
    await expect.poll(textEditDialogTitle).toBeNull();
    await expect.poll(() => document.activeElement).toBe(trigger);
  });

  it("drops the text when Escape closes it", async () => {
    const { trigger } = await open();

    await userEvent.keyboard("Discarded{Escape}");

    await expect.poll(textEditDialogTitle).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
    await expect.poll(() => document.activeElement).toBe(trigger);

    await userEvent.keyboard("{Enter}");
    await expect.poll(() => textEditInput()?.value).toBe("Ask me anything");
  });

  it("keeps Tab inside the dialog", async () => {
    await open();

    for (let press = 0; press < 6; press++) {
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement?.closest("[role='dialog']")).not.toBeNull();
    }
  });
});
