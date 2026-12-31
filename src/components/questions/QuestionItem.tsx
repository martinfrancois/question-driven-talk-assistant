import React, {
  FC,
  MouseEventHandler,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  announce,
  Question,
  useAddQuestion,
  useClickCheckbox,
  useFontSize,
  useInsertQuestion,
  useMoveQuestionDown,
  useMoveQuestionUp,
  useQuestions,
  useRemoveQuestion,
  useUpdateQuestionText,
} from "@/stores";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import {
  describeCheckboxClick,
  getCheckboxState,
} from "@/lib/get-checkbox-state.ts";
import { handleKeyPress as handleKeyPressExternal } from "./handle-key-press.ts";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";
import { useAutoResizeTextArea } from "@/components/hooks/use-auto-resize-textarea.ts";

interface QuestionItemProps {
  question: Question;
  questionRefs: React.RefObject<
    Map<string, React.RefObject<HTMLTextAreaElement | null>>
  >;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  index: number;
}

const QuestionItem: FC<QuestionItemProps> = ({
  question,
  questionRefs,
  textareaRef,
  index,
}) => {
  const questions = useQuestions();
  const moveQuestionUp = useMoveQuestionUp();
  const moveQuestionDown = useMoveQuestionDown();
  const updateQuestionText = useUpdateQuestionText();
  const removeQuestion = useRemoveQuestion();
  const insertQuestion = useInsertQuestion();
  const addQuestion = useAddQuestion();
  const clickCheckbox = useClickCheckbox();
  const fontSize = useFontSize();

  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const baseClasses =
    "border-b outline-hidden focus:border-blue-500 transition-colors w-full resize-none";
  const textColor = "text-black dark:text-white";
  const bgColor = question.highlighted
    ? "bg-neutral-200 dark:bg-neutral-600 rounded-lg"
    : "bg-transparent";

  const { adjustHeight } = useAutoResizeTextArea(textareaRef);

  const clickCheckboxHandler = useCallback<
    MouseEventHandler<HTMLButtonElement>
  >(() => clickCheckbox(question.id), [clickCheckbox, question.id]);

  useEffect(() => {
    adjustHeight();
  }, [question.text, fontSize, adjustHeight]);

  const moveUp = () => {
    if (index === 0) return;
    moveQuestionUp(index);
    announce(`Moved question "${question.text}" up.`);
  };

  const moveDown = () => {
    if (index === questions.length - 1) return;
    moveQuestionDown(index);
    announce(`Moved question "${question.text}" down.`);
  };

  useShortcut("moveQuestionUp", moveUp, { target: textareaRef });
  useShortcut("moveQuestionDown", moveDown, { target: textareaRef });
  useShortcut(
    "clickCheckbox",
    () => {
      clickCheckbox(question.id);
      announce(describeCheckboxClick(question));
    },
    { target: textareaRef },
  );

  /**
   * Handles keypress events within the textarea to manage custom behaviors.
   * @param {React.KeyboardEvent} e - The keyboard event.
   */
  const handleKeyPress = (e: React.KeyboardEvent) =>
    handleKeyPressExternal(e, {
      textareaRef,
      questions,
      question,
      updateQuestionText,
      removeQuestion,
      insertQuestion,
      addQuestion,
      questionRefs,
      adjustHeight,
      announceLiveRegion: announce,
    });

  const checkboxState = useMemo(() => getCheckboxState(question), [question]);

  const textareaId = useMemo(() => {
    return "question-text-" + index;
  }, [index]);

  return (
    <div
      ref={setNodeRef}
      role="listitem"
      style={style}
      className={`flex items-center space-x-2 p-2 ${bgColor}`}
      data-testid={`question-item-${question.id}`}
    >
      <span
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="mb-1.5 cursor-grab text-2xl opacity-0 transition-opacity hover:text-neutral-500 hover:opacity-100 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        data-testid="reorder-button"
        aria-hidden // using the keyboard shortcuts is a better user experience with assistive technologies
        tabIndex={-1}
      >
        &#9776;
      </span>
      <Checkbox
        checked={question.answered}
        onClick={clickCheckboxHandler}
        aria-label={checkboxState}
        data-testid={`question-checkbox-${question.id}`}
      />
      <textarea
        ref={textareaRef}
        className={`${baseClasses} ${textColor} overflow-hidden bg-transparent pr-2 pl-2 ${
          question.answered ? "line-through" : ""
        }`}
        aria-keyshortcuts={ariaKeyShortcuts(
          "moveQuestionUp",
          "moveQuestionDown",
          "clickCheckbox",
        )}
        data-highlighted={question.highlighted}
        aria-label={
          question.text.trim()
            ? `Question text: ${question.text}`
            : "Empty Question Text"
        }
        value={question.text}
        id={textareaId}
        onChange={(e) => {
          const newText = e.target.value;
          updateQuestionText(question.id, newText);
          adjustHeight();
        }}
        onKeyDown={handleKeyPress}
        rows={1}
        spellCheck={false}
        data-gramm="false"
        data-gramm_editor="false"
        data-enable-grammarly="false"
      />
    </div>
  );
};

export default QuestionItem;
