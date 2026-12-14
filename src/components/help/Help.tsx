import HelpIcon from "./HelpIcon.tsx";
import { HelpModal } from "./HelpModal.tsx";
import { type JSX, useCallback, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";

/**
 * Displays a help icon and opens a modal when triggered.
 *
 * Features:
 * - Renders a floating help icon in the UI.
 * - Opens the help modal when the icon is clicked or when `Ctrl+H` is pressed.
 *
 * Uses:
 * - `useHotkeys` to bind `Ctrl+H` as a shortcut to open the modal.
 * - Local state to control the visibility of the modal.
 */
export const Help = (): JSX.Element => {
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);

  const openHelpModal = useCallback(() => setShowHelpModal(true), []);
  const closeHelpModal = useCallback(() => setShowHelpModal(false), []);

  // Add hotkey to show help
  useHotkeys("ctrl+h", openHelpModal, { enableOnFormTags: true }, [
    openHelpModal,
  ]);

  return (
    <>
      <HelpIcon onClick={openHelpModal} />
      <HelpModal isOpen={showHelpModal} onClose={closeHelpModal} />
    </>
  );
};
