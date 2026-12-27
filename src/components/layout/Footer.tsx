import { useFooter, useSetFooter } from "@/stores";
import { useCallback, useMemo, useState } from "react";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";
import { TextEditDialog } from "@/components/ui/TextEditDialog.tsx";

export function Footer() {
  const footer = useFooter();
  const setFooter = useSetFooter();

  const [isEditing, setIsEditing] = useState(false);

  const editFooter = useCallback(() => setIsEditing(true), []);
  const closeDialog = useCallback(() => setIsEditing(false), []);

  useShortcut("editFooter", editFooter);

  const createFooterAriaLabel = useMemo(() => {
    if (footer.trim().length === 0) {
      return "Empty footer. Click to add footer.";
    } else {
      return "Footer text: " + footer + ". Click to edit footer.";
    }
  }, [footer]);

  return (
    <footer className="shrink-0">
      <button
        type="button"
        onClick={editFooter}
        className="block min-h-11 w-full cursor-pointer p-2 text-center text-xl"
        data-testid="main-footer"
        aria-label={createFooterAriaLabel}
        aria-keyshortcuts={ariaKeyShortcuts("editFooter")}
      >
        {footer}
      </button>
      <TextEditDialog
        title="Edit Footer"
        label="Footer"
        value={footer}
        isOpen={isEditing}
        onSave={setFooter}
        onClose={closeDialog}
      />
    </footer>
  );
}
