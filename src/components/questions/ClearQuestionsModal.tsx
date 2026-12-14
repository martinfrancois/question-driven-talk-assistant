import { useCallback, useState } from "react";
import Modal from "../ui/Modal.tsx";
import { useClearQuestions } from "@/stores";
import { useHotkeys } from "react-hotkeys-hook";

export function ClearQuestionsModal() {
  const clearQuestions = useClearQuestions();

  const [showClearModal, setShowClearModal] = useState<boolean>(false);

  const openClearModal = useCallback(() => setShowClearModal(true), []);
  const closeClearModal = useCallback(() => setShowClearModal(false), []);

  const confirmClear = useCallback(() => {
    clearQuestions();
    setShowClearModal(false);
  }, [clearQuestions]);

  useHotkeys(
    "ctrl+shift+backspace",
    openClearModal,
    { enableOnFormTags: true },
    [openClearModal],
  );

  return (
    <Modal
      title="Confirm Clear"
      message="Are you sure you want to clear the list?"
      confirmText="Clear"
      onConfirm={confirmClear}
      onCancel={closeClearModal}
      isOpen={showClearModal}
    />
  );
}
