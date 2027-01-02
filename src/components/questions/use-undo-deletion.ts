import {
  announce,
  useDeletionHistory,
  useRedoDeletion,
  useUndoDeletion,
  type HistoryStep,
} from "@/stores";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import {
  atEnd,
  focusQuestion,
  type HandleKeyPressDeps,
} from "./handle-key-press.ts";

const isTextField = (element: Element | null) =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

const countQuestions = (count: number) =>
  count === 1 ? "1 question" : `${count} questions`;

/**
 * Binds the shortcuts that undo and redo deleting questions.
 *
 * Browsers use the same keys to undo typing. They keep them while the focused
 * question's text differs from what it was at the latest deletion, so pressing
 * the keys repeatedly undoes the newer typing first and the deletion after it.
 */
export function useUndoDeletionShortcuts(
  questionRefs: HandleKeyPressDeps["questionRefs"],
): void {
  const { undoable, redoable, texts } = useDeletionHistory();
  const undoDeletion = useUndoDeletion();
  const redoDeletion = useRedoDeletion();

  /** Also keeps the questions behind an open dialog as they are. */
  const isBrowsersTurn = (): boolean => {
    const focused = document.activeElement;
    if (focused?.closest("[role='dialog'], [role='alertdialog']")) return true;
    for (const [id, ref] of questionRefs.current) {
      const textarea = ref.current;
      if (textarea && textarea === focused) {
        return textarea.value !== (texts[id] ?? "");
      }
    }
    return isTextField(focused);
  };

  const finish = (
    step: HistoryStep | null,
    describe: (n: string) => string,
  ) => {
    if (!step) return;
    // React has to render a restored question before it can take focus.
    setTimeout(() => {
      focusQuestion(questionRefs, step.focusId, atEnd);
      announce(describe(countQuestions(step.count)));
    }, 0);
  };

  useShortcut(
    "undoDeletion",
    () => finish(undoDeletion(), (questions) => `Restored ${questions}.`),
    { leaveToBrowser: () => undoable.length === 0 || isBrowsersTurn() },
  );
  useShortcut(
    "redoDeletion",
    () => finish(redoDeletion(), (questions) => `Deleted ${questions} again.`),
    { leaveToBrowser: () => redoable.length === 0 || isBrowsersTurn() },
  );
}
