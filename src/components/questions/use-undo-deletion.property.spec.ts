import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useUndoDeletionShortcuts } from "./use-undo-deletion.ts";
import {
  createEmptyQuestion,
  useAnnouncement,
  useClearQuestions,
  useQuestions,
  useSetQuestions,
  useUndoDeletion,
} from "@/stores";
import type { HandleKeyPressDeps } from "./handle-key-press.ts";
import { keyDown } from "@/test-utils/keyboard.ts";

const undo = { key: "z", code: "KeyZ", ctrl: true };
const redo = { key: "Z", code: "KeyZ", ctrl: true, shift: true };

describe("useUndoDeletionShortcuts (properties)", () => {
  const created: HTMLElement[] = [];
  const questionRefs: HandleKeyPressDeps["questionRefs"] = {
    current: new Map(),
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mount = <T extends HTMLElement>(element: T): T => {
    document.body.append(element);
    created.push(element);
    return element;
  };

  const render = () =>
    renderHook(() => {
      useUndoDeletionShortcuts(questionRefs);
      const questions = useQuestions();
      return {
        questions,
        announcement: useAnnouncement()?.message,
        setQuestions: useSetQuestions(),
        clear: useClearQuestions(),
        undo: useUndoDeletion(),
      };
    }).result;

  /** Gives every question a textarea, as the list does. */
  const mountTextareas = (result: ReturnType<typeof render>) => {
    for (const { id, text } of result.current.questions) {
      const textarea = mount(document.createElement("textarea"));
      textarea.value = text;
      questionRefs.current.set(id, { current: textarea });
    }
  };

  const reset = (result: ReturnType<typeof render>) => {
    act(() => void result.current.undo());
    cleanup();
    questionRefs.current.clear();
    for (const element of created.splice(0)) element.remove();
  };

  // Clearing a single empty question deletes nothing.
  const texts = fc
    .array(fc.string(), { minLength: 1, maxLength: 5 })
    .filter((list) => list.length > 1 || list[0] !== "");

  const clearList = (result: ReturnType<typeof render>, list: string[]) => {
    act(() =>
      result.current.setQuestions(
        list.map((text, i) => ({
          ...createEmptyQuestion(),
          id: `q${i}`,
          text,
        })),
      ),
    );
    act(() => result.current.clear());
  };

  it("restores the questions unless the focused field has newer typing", async () => {
    await fc.assert(
      fc.property(
        texts,
        fc.constantFrom("question", "other field", "nothing"),
        fc.string(),
        (list, focus, typed) => {
          const result = render();
          clearList(result, list);
          mountTextareas(result);
          const [{ id }] = result.current.questions;
          const textarea = questionRefs.current.get(id)?.current;
          if (focus === "question" && textarea) {
            textarea.focus();
            textarea.value = typed;
          } else if (focus === "other field") {
            mount(document.createElement("input")).focus();
          }
          const isBrowsers =
            focus === "other field" || (focus === "question" && typed !== "");

          let event!: KeyboardEvent;
          act(() => {
            event = keyDown(undo);
          });

          expect(event.defaultPrevented).toBe(!isBrowsers);
          expect(result.current.questions.map(({ text }) => text)).toEqual(
            isBrowsers ? [""] : list,
          );
          reset(result);
        },
      ),
    );
  });

  it.each(["dialog", "alertdialog"])(
    "leaves the questions and focus alone in a dialog with role %s",
    async (role) => {
      await fc.assert(
        fc.property(texts, (list) => {
          const result = render();
          try {
            clearList(result, list);
            const dialog = mount(document.createElement("div"));
            dialog.setAttribute("role", role);
            const button = document.createElement("button");
            dialog.append(button);
            button.focus();

            let event!: KeyboardEvent;
            act(() => void (event = keyDown(undo)));
            expect(event.defaultPrevented).toBe(false);
            act(() => void vi.runAllTimers());
            expect(result.current.questions.map(({ text }) => text)).toEqual([
              "",
            ]);
            expect(document.activeElement).toBe(button);

            // Restore the questions directly to make redo available.
            act(() => void result.current.undo());
            expect(result.current.questions.map(({ text }) => text)).toEqual(
              list,
            );

            act(() => void (event = keyDown(redo)));
            expect(event.defaultPrevented).toBe(false);
            act(() => void vi.runAllTimers());
            expect(result.current.questions.map(({ text }) => text)).toEqual(
              list,
            );
            expect(document.activeElement).toBe(button);
          } finally {
            reset(result);
          }
        }),
      );
    },
  );

  it("focuses and announces what it undid and redid", async () => {
    await fc.assert(
      fc.property(texts, (list) => {
        const result = render();
        clearList(result, list);
        const count =
          list.length === 1 ? "1 question" : `${list.length} questions`;

        for (const { keys, message } of [
          { keys: undo, message: `Restored ${count}.` },
          { keys: redo, message: `Deleted ${count} again.` },
        ]) {
          act(() => void keyDown(keys));
          mountTextareas(result);
          act(() => void vi.runAllTimers());

          expect(result.current.announcement).toBe(message);
          expect(document.activeElement).toBe(
            questionRefs.current.get(result.current.questions[0].id)?.current,
          );
        }
        reset(result);
      }),
    );
  });

  it("leaves the keys to the browser when there is nothing to undo or redo", () => {
    render();

    expect(keyDown(undo).defaultPrevented).toBe(false);
    expect(keyDown(redo).defaultPrevented).toBe(false);
    cleanup();
  });
});
