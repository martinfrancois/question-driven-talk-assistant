import React, { FC, useCallback, useEffect, useRef } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import QuestionItem from "./QuestionItem.tsx";
import { Question, useQuestions, useSetQuestions } from "@/stores";
import { reorderQuestionsByIds } from "@/lib/questions-utils.ts";
import { useUndoDeletionShortcuts } from "./use-undo-deletion.ts";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";

type TextareaRef = React.RefObject<HTMLTextAreaElement | null>;
type QuestionRefs = React.RefObject<Map<string, TextareaRef>>;

interface RegisteredQuestionItemProps {
  question: Question;
  questionRefs: QuestionRefs;
  registerQuestionRef: (
    questionId: string,
    textareaRef: TextareaRef | null,
  ) => void;
  index: number;
}

const RegisteredQuestionItem: FC<RegisteredQuestionItemProps> = ({
  question,
  questionRefs,
  registerQuestionRef,
  index,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    registerQuestionRef(question.id, textareaRef);
    return (): void => {
      registerQuestionRef(question.id, null);
    };
  }, [question.id, registerQuestionRef]);

  return (
    <QuestionItem
      question={question}
      questionRefs={questionRefs}
      textareaRef={textareaRef}
      index={index}
    />
  );
};

const QuestionList: FC = () => {
  const questions = useQuestions();
  const setQuestions = useSetQuestions();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = String(active.id);
    const overId = over ? String(over.id) : null;
    const reordered = reorderQuestionsByIds(questions, activeId, overId);
    if (reordered !== questions) setQuestions(reordered);
  };

  const questionRefs = useRef(new Map<string, TextareaRef>());

  const registerQuestionRef = useCallback(
    (questionId: string, textareaRef: TextareaRef | null): void => {
      if (textareaRef) {
        questionRefs.current.set(questionId, textareaRef);
      } else {
        questionRefs.current.delete(questionId);
      }
    },
    [],
  );

  useUndoDeletionShortcuts(questionRefs);

  useShortcut("editFirstQuestion", () => {
    const textarea = questionRefs.current.get(questions[0].id)?.current;
    if (!textarea) return;
    textarea.focus();
    // Continue typing at the end of the text
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  });

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={questions.map((q) => q.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-0" role="list">
          {questions.map((question, index) => (
            <RegisteredQuestionItem
              key={question.id}
              question={question}
              questionRefs={questionRefs}
              registerQuestionRef={registerQuestionRef}
              index={index}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};

export default QuestionList;
