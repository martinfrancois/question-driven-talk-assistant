import { useCallback, useState } from "react";
import { Modal } from "@/components/deferred.tsx";
import { announce, useClearQuestions } from "@/stores";
import { shortcutKeys } from "@/lib/shortcuts.ts";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";

export function ClearQuestionsModal() {
  const clearQuestions = useClearQuestions();

  const [showClearModal, setShowClearModal] = useState<boolean>(false);

  const openClearModal = useCallback(() => setShowClearModal(true), []);
  const closeClearModal = useCallback(() => setShowClearModal(false), []);

  const confirmClear = useCallback(() => {
    clearQuestions();
    announce("Cleared all questions.");
    setShowClearModal(false);
  }, [clearQuestions]);

  useShortcut("clearQuestions", openClearModal);

  const undoKeys = shortcutKeys("undoDeletion").join(" + ");

  return (
    <Modal
      title="Confirm Clear"
      message={`Are you sure you want to clear the list? ${undoKeys} brings it back until you reload the page.`}
      confirmText="Clear"
      onConfirm={confirmClear}
      onCancel={closeClearModal}
      isOpen={showClearModal}
    />
  );
}
