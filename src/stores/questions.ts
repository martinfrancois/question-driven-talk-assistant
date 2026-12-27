import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { StorageName } from "./index.ts";

export interface Question {
  id: string;
  text: string;
  answered: boolean;
  highlighted: boolean;
}

interface PlacedQuestion {
  index: number;
  question: Question;
}

interface Deletion {
  /** The deleted questions and where they were, first one first. */
  removed: PlacedQuestion[];
  /** The empty question that took their place when none was left. */
  placeholderId?: string;
}

interface UndoneDeletion {
  /** The ids of the questions to delete again. */
  ids: string[];
  /** The placeholder that undoing the deletion took away. */
  placeholder?: PlacedQuestion;
}

/**
 * The deletions of this visit. It isn't saved, so reloading the page empties
 * it.
 */
interface DeletionHistory {
  undoable: Deletion[];
  /** Emptied when the list changes otherwise, so a redo can't lose anything. */
  redoable: UndoneDeletion[];
  /** Each question's text right after the latest deletion, undo or redo. */
  texts: Record<string, string>;
}

/** What an undo or redo did. */
export interface HistoryStep {
  /** How many questions it restored or deleted. */
  count: number;
  /** The question to continue with. */
  focusId: string;
}

interface QuestionsState {
  questions: Question[];
  deletionHistory: DeletionHistory;
  setQuestions: (questions: Question[]) => void;
  moveQuestionUp: (index: number) => void;
  moveQuestionDown: (index: number) => void;
  updateQuestionText: (id: string, text: string) => void;
  insertQuestion: (index: number, question: Question) => void;
  addQuestion: (question: Question) => void;
  removeQuestion: (index: number) => void;
  clickCheckbox: (id: string) => void;
  clearQuestions: () => void;
  undoDeletion: () => HistoryStep | null;
  redoDeletion: () => HistoryStep | null;
}

export const createEmptyQuestion = () => ({
  id: Date.now().toString(),
  text: "",
  answered: false,
  highlighted: false,
});

function initialQuestions() {
  return [createEmptyQuestion()];
}

type DeletionState = Pick<QuestionsState, "questions" | "deletionHistory">;

/**
 * Deletes the questions that match and makes that undoable. When none is left,
 * `placeholder` or else a new empty question takes their place.
 */
function deleteWhere(
  state: DeletionState,
  matches: (question: Question, index: number) => boolean,
  placeholder?: PlacedQuestion,
): PlacedQuestion[] {
  const removed = state.questions
    .map((question, index) => ({ index, question }))
    .filter(({ index, question }) => matches(question, index));
  if (removed.length === 0) return removed;

  state.questions = state.questions.filter(
    (question, index) => !matches(question, index),
  );
  if (!placeholder && state.questions.length === 0) {
    placeholder = { index: 0, question: createEmptyQuestion() };
  }
  if (placeholder) {
    state.questions.splice(placeholder.index, 0, placeholder.question);
  }
  state.deletionHistory.undoable.push({
    removed,
    placeholderId: placeholder?.question.id,
  });
  rememberTexts(state);
  return removed;
}

function rememberTexts(state: DeletionState): void {
  state.deletionHistory.texts = Object.fromEntries(
    state.questions.map(({ id, text }) => [id, text]),
  );
}

const isUntouched = ({ text, answered, highlighted }: Question) =>
  text === "" && !answered && !highlighted;

const useQuestionsStore = create<QuestionsState>()(
  devtools(
    persist(
      immer((set) => ({
        questions: initialQuestions(),
        deletionHistory: { undoable: [], redoable: [], texts: {} },
        setQuestions: (questions) =>
          set((state) => {
            state.questions = questions;
            state.deletionHistory.redoable = [];
          }),
        moveQuestionUp: (index) =>
          set((state) => {
            const temp = state.questions[index];
            state.questions[index] = state.questions[index - 1];
            state.questions[index - 1] = temp;
            state.deletionHistory.redoable = [];
          }),
        moveQuestionDown: (index) =>
          set((state) => {
            const temp = state.questions[index];
            state.questions[index] = state.questions[index + 1];
            state.questions[index + 1] = temp;
            state.deletionHistory.redoable = [];
          }),
        updateQuestionText: (id, text) =>
          set((state) => {
            const index = state.questions.findIndex((q) => q.id === id);
            if (index !== -1) {
              const question = state.questions[index];
              question.text = text;
              state.deletionHistory.redoable = [];
            }
          }),
        removeQuestion: (index) =>
          set((state) => {
            deleteWhere(state, (_, i) => i === index);
            state.deletionHistory.redoable = [];
          }),
        insertQuestion: (index, question) =>
          set((state) => {
            state.questions.splice(index, 0, question);
            state.deletionHistory.redoable = [];
          }),
        addQuestion: (question) =>
          set((state) => {
            state.questions.push(question);
            state.deletionHistory.redoable = [];
          }),
        clickCheckbox: (id) =>
          set((state) => {
            const idx = state.questions.findIndex((q) => q.id === id);
            if (idx !== -1) {
              const question = state.questions[idx];
              if (question.answered) {
                // If already answered, just uncheck it
                question.answered = false;
              } else if (!question.highlighted) {
                // First click: highlight the question
                question.highlighted = true;
              } else {
                // Second click when highlighted: mark as answered and remove highlight
                question.answered = true;
                question.highlighted = false;
              }
              state.deletionHistory.redoable = [];
            }
          }),
        clearQuestions: () =>
          set((state) => {
            const [first] = state.questions;
            // Nothing to clear, so nothing to undo either.
            if (state.questions.length === 1 && isUntouched(first)) return;
            deleteWhere(state, () => true);
            state.deletionHistory.redoable = [];
          }),
        undoDeletion: () => {
          let step: HistoryStep | null = null;
          set((state) => {
            const deletion = state.deletionHistory.undoable.pop();
            if (!deletion) return;
            const undone: UndoneDeletion = {
              ids: deletion.removed.map(({ question }) => question.id),
            };
            const index = state.questions.findIndex(
              (q) => q.id === deletion.placeholderId && isUntouched(q),
            );
            if (index !== -1) {
              const [question] = state.questions.splice(index, 1);
              undone.placeholder = { index, question };
            }
            for (const { index, question } of deletion.removed) {
              state.questions.splice(index, 0, question);
            }
            state.deletionHistory.redoable.push(undone);
            rememberTexts(state);
            step = { count: undone.ids.length, focusId: undone.ids[0] };
          });
          return step;
        },
        redoDeletion: () => {
          let step: HistoryStep | null = null;
          set((state) => {
            const undone = state.deletionHistory.redoable.pop();
            if (!undone) return;
            const removed = deleteWhere(
              state,
              ({ id }) => undone.ids.includes(id),
              undone.placeholder,
            );
            const focusIndex = Math.min(
              removed[0].index,
              state.questions.length - 1,
            );
            step = {
              count: removed.length,
              focusId: state.questions[focusIndex].id,
            };
          });
          return step;
        },
      })),
      {
        name: StorageName.QUESTIONS,
        partialize: ({ questions }) => ({ questions }),
      },
    ),
    { name: "Questions Store" },
  ),
);

export const useQuestions = () => useQuestionsStore((state) => state.questions);
export const useSetQuestions = () =>
  useQuestionsStore((state) => state.setQuestions);
export const useMoveQuestionUp = () =>
  useQuestionsStore((state) => state.moveQuestionUp);
export const useMoveQuestionDown = () =>
  useQuestionsStore((state) => state.moveQuestionDown);
export const useUpdateQuestionText = () =>
  useQuestionsStore((state) => state.updateQuestionText);
export const useRemoveQuestion = () =>
  useQuestionsStore((state) => state.removeQuestion);
export const useInsertQuestion = () =>
  useQuestionsStore((state) => state.insertQuestion);
export const useAddQuestion = () =>
  useQuestionsStore((state) => state.addQuestion);
export const useClickCheckbox = () =>
  useQuestionsStore((state) => state.clickCheckbox);
export const useClearQuestions = () =>
  useQuestionsStore((state) => state.clearQuestions);
export const useDeletionHistory = () =>
  useQuestionsStore((state) => state.deletionHistory);
export const useUndoDeletion = () =>
  useQuestionsStore((state) => state.undoDeletion);
export const useRedoDeletion = () =>
  useQuestionsStore((state) => state.redoDeletion);
