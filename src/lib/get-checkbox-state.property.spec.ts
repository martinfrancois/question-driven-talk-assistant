import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { act, renderHook } from "@testing-library/react";
import {
  describeCheckboxClick,
  getCheckboxState,
} from "./get-checkbox-state.ts";
import {
  useClickCheckbox,
  useQuestions,
  useSetQuestions,
  type Question,
} from "@/stores";

const anyQuestion: fc.Arbitrary<Question> = fc.record({
  id: fc.string(),
  text: fc.string(),
  answered: fc.boolean(),
  highlighted: fc.boolean(),
});

describe("describeCheckboxClick", () => {
  it("matches what the click does (property)", async () => {
    const { result } = renderHook(() => ({
      questions: useQuestions(),
      setQuestions: useSetQuestions(),
      clickCheckbox: useClickCheckbox(),
    }));

    await fc.assert(
      fc.property(anyQuestion, (question) => {
        const description = describeCheckboxClick(question);
        act(() => result.current.setQuestions([question]));
        act(() => result.current.clickCheckbox(question.id));
        const { answered, highlighted } = result.current.questions[0];

        const subject = question.text.trim()
          ? `question "${question.text}"`
          : "empty question";
        if (answered) {
          expect(description).toBe(`Marked ${subject} as answered.`);
        } else if (question.answered) {
          expect(description).toBe(`Unmarked ${subject} as answered.`);
        } else {
          expect(highlighted).toBe(true);
          expect(description).toBe(`Highlighted ${subject}.`);
        }
      }),
    );
  });
});

describe("getCheckboxState", () => {
  it("returns consistent messages based on question state (property)", async () => {
    await fc.assert(
      fc.property(anyQuestion, (question) => {
        const expected = question.answered
          ? question.text.trim()
            ? `Answered question: ${question.text}`
            : "Answered empty question"
          : question.highlighted
            ? question.text.trim()
              ? `Currently answering question: ${question.text}`
              : "Currently answering empty question"
            : question.text.trim()
              ? `Question: ${question.text}`
              : "Empty Question";

        expect(getCheckboxState(question)).toBe(expected);
      }),
    );
  });
});
