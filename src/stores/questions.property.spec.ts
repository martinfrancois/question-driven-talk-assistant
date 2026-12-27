import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { renderHook, act } from "@testing-library/react";
import {
  useQuestions,
  useSetQuestions,
  useUpdateQuestionText,
  useInsertQuestion,
  useAddQuestion,
  useRemoveQuestion,
  useMoveQuestionUp,
  useMoveQuestionDown,
  useClickCheckbox,
  useClearQuestions,
  useUndoDeletion,
  useRedoDeletion,
  useDeletionHistory,
  createEmptyQuestion,
  type Question,
} from "./questions.ts";

describe("questions store (properties)", () => {
  it("setQuestions replaces list and updateQuestionText mutates by id", async () => {
    const { result } = renderHook(() => {
      const qs = useQuestions();
      const setQs = useSetQuestions();
      const upd = useUpdateQuestionText();
      const insert = useInsertQuestion();
      const add = useAddQuestion();
      const remove = useRemoveQuestion();
      const up = useMoveQuestionUp();
      const down = useMoveQuestionDown();
      const toggle = useClickCheckbox();
      const clear = useClearQuestions();
      return { qs, setQs, upd, insert, add, remove, up, down, toggle, clear };
    });

    await fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string(),
            text: fc.string(),
            answered: fc.boolean(),
            highlighted: fc.boolean(),
          }),
          { maxLength: 8 },
        ),
        fc.string(),
        (arr, newText) => {
          const base = arr.length ? arr : [createEmptyQuestion()];
          act(() => result.current.setQs(base));

          if (result.current.qs.length > 0) {
            const first = result.current.qs[0];
            act(() => result.current.upd(first.id, newText));
            expect(result.current.qs[0].text).toBe(newText);
          }

          const inserted = createEmptyQuestion();
          act(() => result.current.insert(0, inserted));
          expect(result.current.qs[0].id).toBe(inserted.id);

          const added = createEmptyQuestion();
          act(() => result.current.add(added));
          expect(result.current.qs[result.current.qs.length - 1].id).toBe(
            added.id,
          );

          if (result.current.qs.length >= 3) {
            act(() => result.current.down(1));
            act(() => result.current.up(2));
          }

          const countBefore = result.current.qs.filter(
            (x) => x.id === inserted.id,
          ).length;
          act(() => result.current.remove(0));
          const countAfter = result.current.qs.filter(
            (x) => x.id === inserted.id,
          ).length;
          expect(countAfter).toBeLessThan(countBefore);

          if (result.current.qs.length > 0) {
            const before = result.current.qs[0];
            const id = before.id;
            act(() => result.current.toggle(id));
            const after = result.current.qs.find((x) => x.id === id)!;
            if (before.answered) {
              expect(after.answered).toBe(false);
            } else if (!before.highlighted) {
              expect(after.highlighted).toBe(true);
            } else {
              expect(after.answered).toBe(true);
              expect(after.highlighted).toBe(false);
            }
          }

          act(() => result.current.upd("__missing__", newText));
          act(() => result.current.toggle("__missing__"));

          act(() => result.current.clear());
          expect(result.current.qs.length).toBeGreaterThanOrEqual(1);
        },
      ),
    );
  });

  const uniqueQuestions = fc.uniqueArray(
    fc.record<Question>({
      id: fc.string({ minLength: 1 }),
      text: fc.string(),
      answered: fc.boolean(),
      highlighted: fc.boolean(),
    }),
    { selector: ({ id }) => id, minLength: 1, maxLength: 8 },
  );

  const renderHistory = () =>
    renderHook(() => ({
      questions: useQuestions(),
      history: useDeletionHistory(),
      setQuestions: useSetQuestions(),
      updateText: useUpdateQuestionText(),
      add: useAddQuestion(),
      remove: useRemoveQuestion(),
      moveUp: useMoveQuestionUp(),
      moveDown: useMoveQuestionDown(),
      click: useClickCheckbox(),
      clear: useClearQuestions(),
      undo: useUndoDeletion(),
      redo: useRedoDeletion(),
    })).result;

  it("undoes any number of deletions back to the original list, and redoes them", async () => {
    const result = renderHistory();
    // A number deletes the question at that index.
    const deletion = fc.oneof(
      fc.nat({ max: 7 }),
      fc.constantFrom("clear", "add"),
    );

    await fc.assert(
      fc.property(
        uniqueQuestions,
        fc.array(deletion, { maxLength: 8 }),
        (questions, actions) => {
          act(() => result.current.setQuestions(questions));
          // The lists before and after each deletion in the history.
          const steps: { before: Question[]; after: Question[] }[] = [];
          actions.forEach((action, step) => {
            const before = result.current.questions;
            const deletions = result.current.history.undoable.length;
            if (action === "add") {
              // Undoing keeps additions, so start over from this list.
              while (result.current.history.undoable.length > 0)
                act(() => void result.current.undo());
              steps.length = 0;
              const added = { ...createEmptyQuestion(), id: `added-${step}` };
              act(() => result.current.add(added));
              return;
            }
            if (action === "clear") act(() => result.current.clear());
            else if (before.length > 1)
              act(() => result.current.remove(action));
            if (result.current.history.undoable.length > deletions)
              steps.push({ before, after: result.current.questions });
          });

          for (const { before } of [...steps].reverse()) {
            act(() => void result.current.undo());
            expect(result.current.questions).toEqual(before);
          }
          expect(result.current.undo()).toBeNull();
          for (const { after } of steps) {
            act(() => void result.current.redo());
            expect(result.current.questions).toEqual(after);
          }
          expect(result.current.redo()).toBeNull();

          // Leave nothing for the next run to undo.
          while (result.current.history.undoable.length > 0)
            act(() => void result.current.undo());
        },
      ),
    );
  });

  it.each([
    [
      "typing",
      (result: ReturnType<typeof renderHistory>) =>
        result.current.updateText("b", "New"),
    ],
    [
      "a new question",
      (result: ReturnType<typeof renderHistory>) =>
        result.current.add({ ...createEmptyQuestion(), id: "new" }),
    ],
    [
      "another deletion",
      (result: ReturnType<typeof renderHistory>) => result.current.remove(0),
    ],
    [
      "moving a question up",
      (result: ReturnType<typeof renderHistory>) => result.current.moveUp(1),
    ],
    [
      "moving a question down",
      (result: ReturnType<typeof renderHistory>) => result.current.moveDown(1),
    ],
    [
      "highlighting a question",
      (result: ReturnType<typeof renderHistory>) => result.current.click("b"),
    ],
  ])("can't redo a deletion any more after %s", (_, change) => {
    const result = renderHistory();
    const questions = ["a", "b", "c"].map((id) => ({
      ...createEmptyQuestion(),
      id,
    }));
    act(() => result.current.setQuestions(questions));
    act(() => result.current.remove(1));
    act(() => void result.current.undo());

    act(() => change(result));

    const before = result.current.questions;
    act(() => expect(result.current.redo()).toBeNull());
    expect(result.current.questions).toEqual(before);
  });

  it("records no deletion when nothing is deleted", () => {
    const result = renderHistory();
    act(() => result.current.setQuestions([createEmptyQuestion()]));

    act(() => result.current.clear());
    act(() => result.current.remove(1));

    expect(result.current.history.undoable).toEqual([]);
  });

  it("keeps questions written after clearing the list when that is undone", async () => {
    const result = renderHistory();

    await fc.assert(
      fc.property(
        uniqueQuestions,
        fc.string({ minLength: 1 }),
        (questions, text) => {
          // Clearing a single empty question deletes nothing.
          fc.pre(questions.some((q) => q.text || q.answered || q.highlighted));
          act(() => result.current.setQuestions(questions));
          act(() => result.current.clear());
          const [placeholder] = result.current.questions;
          act(() => result.current.updateText(placeholder.id, text));

          act(() => void result.current.undo());

          expect(result.current.questions).toEqual([
            ...questions,
            { ...placeholder, text },
          ]);
        },
      ),
    );
  });
});
