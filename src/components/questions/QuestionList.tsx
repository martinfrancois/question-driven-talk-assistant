import React, { FC, useCallback, useEffect, useRef } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import {
  SortableContext,
  hasSortableData,
  verticalListSortingStrategy,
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

// closestCenter picks the row whose center is nearest, so the dragged row has to
// be centered on its neighbor. The edges that sortableKeyboardCoordinates aligns
// leave a tall row closest to its own place, and it wouldn't move.
const adjacentRowCoordinates: KeyboardCoordinateGetter = (
  event,
  {
    currentCoordinates,
    context: { active, over, collisionRect, droppableRects },
  },
) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.code];
  if (!step || !collisionRect || !hasSortableData(active)) return undefined;
  event.preventDefault();

  const { items } = active.data.current.sortable;
  const neighbor = items[items.indexOf(over?.id ?? active.id) + step];
  const rect = droppableRects.get(neighbor);
  if (!rect) return undefined;
  return {
    x: currentCoordinates.x,
    y: rect.top + (rect.height - collisionRect.height) / 2,
  };
};

const QuestionList: FC = () => {
  const questions = useQuestions();
  const setQuestions = useSetQuestions();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: adjacentRowCoordinates,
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
