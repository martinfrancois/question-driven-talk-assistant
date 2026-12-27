import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { TextEditDialog } from "@/components/ui/TextEditDialog.tsx";
import { cancelTextEdit, saveTextEdit } from "./text-edit-dialog.ts";

/** Without these failures, the specs that cancel would pass without a dialog. */
describe("text edit dialog helpers", () => {
  it("fail when no dialog is open", async () => {
    await expect(cancelTextEdit()).rejects.toThrow("no Cancel button");
    await expect(saveTextEdit("Text")).rejects.toThrow("not open");
  });

  it("fail when the dialog stays open", async () => {
    await render(
      <TextEditDialog
        title="Edit Title"
        label="Title"
        value="Ask me anything"
        isOpen
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await expect(cancelTextEdit()).rejects.toThrow("Cancel left");
    await expect(saveTextEdit("Text")).rejects.toThrow("Save left");
  });
});
