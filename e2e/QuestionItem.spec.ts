import { expect, Page, test } from "@playwright/test";
import { QuestionItemPage } from "./pageobjects/QuestionItemPage";
import { AppPage } from "./pageobjects/AppPage";
import { QuestionListPage } from "./pageobjects/QuestionListPage";
import { v4 as uuidv4 } from "uuid";
import { Question, StorageName } from "@/stores";
import { StorageKey } from "./storage-keys";

const createQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: overrides.id ?? uuidv4(),
  text: overrides.text ?? "",
  answered: overrides.answered ?? false,
  highlighted: overrides.highlighted ?? false,
  ...overrides,
});

test.describe("QuestionItem e2e tests", () => {
  let appPage: AppPage;
  let questionListPage: QuestionListPage;

  const setupQuestions = async (page: Page, questions: Question[]) => {
    appPage = new AppPage(page);
    await appPage.seedLocalStorage(StorageName.QUESTIONS, {
      [StorageKey.QUESTIONS]: questions,
    });
    await appPage.goto();
    questionListPage = new QuestionListPage(page);
  };

  const getQuestionItemPage = (page: Page, questionId: string) => {
    return new QuestionItemPage(page, questionId);
  };

  test.describe("Deletion Tests", () => {
    test("should delete question when Backspace is pressed on empty single-line question", async ({
      page,
    }) => {
      // given
      const emptyQuestion1 = createQuestion({ text: "" });
      const emptyQuestion2 = createQuestion({ text: "" });
      const testQuestions: Question[] = [emptyQuestion1, emptyQuestion2];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(page, emptyQuestion2.id);
      await questionItemPage.focusTextarea();

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectDeleted();

      // Verify localStorage is updated
      const updatedQuestions = await appPage.getQuestions();
      expect(updatedQuestions).toHaveLength(1);
      expect(
        updatedQuestions.find((q) => q.id === emptyQuestion2.id),
      ).toBeUndefined();
    });

    test("should NOT delete question when Backspace is pressed on empty single-line question, with only one item in the list", async ({
      page,
    }) => {
      // given
      const emptyQuestion = createQuestion({ text: "" });
      const testQuestions: Question[] = [emptyQuestion];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(page, emptyQuestion.id);
      await questionItemPage.focusTextarea();

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectVisible();
      await questionListPage.expectEqualQuestionTexts(testQuestions);
    });

    test("should NOT delete question when Backspace is pressed at first line of empty multiline question", async ({
      page,
    }) => {
      // given
      const emptyMultilineQuestion = createQuestion({ text: "\n\n" });
      const testQuestions: Question[] = [emptyMultilineQuestion];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(
        page,
        emptyMultilineQuestion.id,
      );
      await questionItemPage.focusTextarea();
      await questionItemPage.moveCursorToStart();

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectVisible();
      await questionListPage.expectEqualQuestionTexts(testQuestions);
    });

    test("should delete single empty line in multiline question when cursor is at the end", async ({
      page,
    }) => {
      // given
      const emptyMultilineQuestion = createQuestion({ text: "\n" });
      const testQuestions: Question[] = [emptyMultilineQuestion];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(
        page,
        emptyMultilineQuestion.id,
      );
      await questionItemPage.focusTextarea();
      await questionItemPage.moveCursorToEnd();

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectVisible();

      // Verify that text is now '' instead of '\n'
      const updatedQuestion = (await appPage.getQuestions()).find(
        (q) => q.id === emptyMultilineQuestion.id,
      );
      expect(updatedQuestion?.text).toBe("");
    });

    test("should keep the cursor in place when Backspace is pressed between empty lines", async ({
      page,
    }) => {
      // given
      const emptyMultilineQuestion = createQuestion({ text: "\n\n\n" });
      await setupQuestions(page, [emptyMultilineQuestion]);

      const questionItemPage = getQuestionItemPage(
        page,
        emptyMultilineQuestion.id,
      );
      await questionItemPage.focusTextarea();
      await questionItemPage.setCursorPosition(2);

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectText("\n\n");
      expect(await questionItemPage.getCursorPosition()).toBe(1);
    });

    test("should clear a multiline question with only empty lines when all of it is selected", async ({
      page,
    }) => {
      // given
      const emptyMultilineQuestion = createQuestion({ text: "\n\n" });
      await setupQuestions(page, [emptyMultilineQuestion]);

      const questionItemPage = getQuestionItemPage(
        page,
        emptyMultilineQuestion.id,
      );
      await questionItemPage.focusTextarea();
      await questionItemPage.pressKey("ControlOrMeta+a");

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectVisible();
      await questionItemPage.expectText("");
    });

    test("should delete character when Backspace is pressed in the middle of text", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({ text: "Line1\nLine2" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(page, testQuestion.id);
      await questionItemPage.focusTextarea();
      await questionItemPage.setCursorPosition(7); // Position after 'Line1\nL'

      // when
      await questionItemPage.pressKey("Backspace");

      // then
      await questionItemPage.expectText("Line1\nine2"); // 'L' deleted
    });
  });

  test.describe("Navigation Tests", () => {
    test("should navigate to next question on ArrowDown at end of text", async ({
      page,
    }) => {
      // given
      const firstQuestion = createQuestion({
        text: "First question\nWith two lines\n",
      });
      const nextQuestion = createQuestion({ text: "Next question" });
      const testQuestions: Question[] = [firstQuestion, nextQuestion];
      await setupQuestions(page, testQuestions);

      const currentQuestionItemPage = getQuestionItemPage(
        page,
        firstQuestion.id,
      );
      const nextQuestionItemPage = getQuestionItemPage(page, nextQuestion.id);

      await currentQuestionItemPage.focusTextarea();
      await currentQuestionItemPage.moveCursorToEnd();

      // when
      await currentQuestionItemPage.pressKey("ArrowDown");

      // then
      await nextQuestionItemPage.expectFocused();

      // Verify cursor is NOT at the beginning of the line
      const selectionStart = await nextQuestionItemPage.getCursorPosition();
      expect(selectionStart).toBeGreaterThan(0);
    });

    test("should navigate to previous question on ArrowUp at start of multiline question", async ({
      page,
    }) => {
      // given
      const previousQuestion = createQuestion({ text: "Previous question" });
      const currentQuestion = createQuestion({ text: "\n\nCurrent question" });
      const testQuestions: Question[] = [previousQuestion, currentQuestion];
      await setupQuestions(page, testQuestions);

      const currentQuestionItemPage = getQuestionItemPage(
        page,
        currentQuestion.id,
      );
      const previousQuestionItemPage = getQuestionItemPage(
        page,
        previousQuestion.id,
      );

      await currentQuestionItemPage.focusTextarea();
      await currentQuestionItemPage.moveCursorToStart();

      // when
      await currentQuestionItemPage.pressKey("ArrowUp");

      // then
      await previousQuestionItemPage.expectFocused();
    });
  });

  test.describe("Adding Questions Tests", () => {
    test("should add new question below on Enter key when text is non-empty", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({ text: "This is a question" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const initialQuestionCount = (await appPage.getQuestions()).length;
      const questionItemPage = getQuestionItemPage(page, testQuestion.id);
      await questionItemPage.focusTextarea();

      // when
      await questionItemPage.pressKey("Enter");

      // then
      const updatedQuestions = await appPage.getQuestions();
      expect(updatedQuestions.length).toBe(initialQuestionCount + 1);
      expect(updatedQuestions[1].text).toBe(""); // New question added after current

      // Verify that new question is focused
      const newQuestionId = updatedQuestions[1].id;
      const newQuestionItemPage = getQuestionItemPage(page, newQuestionId);
      await newQuestionItemPage.expectFocused();
    });

    test("should add new question when Tab is pressed at last question and text is non-empty", async ({
      page,
    }) => {
      // given
      const lastQuestion = createQuestion({ text: "Some text" });
      const testQuestions: Question[] = [lastQuestion];
      await setupQuestions(page, testQuestions);

      const initialQuestionCount = (await appPage.getQuestions()).length;
      const questionItemPage = getQuestionItemPage(page, lastQuestion.id);
      await questionItemPage.focusTextarea();

      // when
      await questionItemPage.pressKey("Tab");

      // then
      const updatedQuestions = await appPage.getQuestions();
      expect(updatedQuestions.length).toBe(initialQuestionCount + 1);
      expect(updatedQuestions[1].text).toBe(""); // New question added

      // Verify that new question is focused
      const newQuestionId = updatedQuestions[1].id;
      const newQuestionItemPage = getQuestionItemPage(page, newQuestionId);
      await newQuestionItemPage.expectFocused();
    });

    test("should handle Tab key to move focus to next question", async ({
      page,
    }) => {
      // given
      const firstQuestion = createQuestion({ text: "First question" });
      const nextQuestion = createQuestion({ text: "Next question" });
      const testQuestions: Question[] = [firstQuestion, nextQuestion];
      await setupQuestions(page, testQuestions);

      const currentQuestionItemPage = getQuestionItemPage(
        page,
        firstQuestion.id,
      );
      const nextQuestionItemPage = getQuestionItemPage(page, nextQuestion.id);

      await currentQuestionItemPage.focusTextarea();

      // when
      await currentQuestionItemPage.pressKey("Tab");

      // then
      await nextQuestionItemPage.expectFocused();
    });

    test("should handle Shift+Tab to move focus to previous question", async ({
      page,
    }) => {
      // given
      const previousQuestion = createQuestion({ text: "Previous question" });
      const currentQuestion = createQuestion({ text: "Current question" });
      const testQuestions: Question[] = [previousQuestion, currentQuestion];
      await setupQuestions(page, testQuestions);

      const currentQuestionItemPage = getQuestionItemPage(
        page,
        currentQuestion.id,
      );
      const previousQuestionItemPage = getQuestionItemPage(
        page,
        previousQuestion.id,
      );

      await currentQuestionItemPage.focusTextarea();

      // when
      await currentQuestionItemPage.pressKey("Shift+Tab");

      // then
      await previousQuestionItemPage.expectFocused();
    });
  });

  test.describe("State Persistence Tests", () => {
    test("should update localStorage when text content changes", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({ text: "Original text" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const newText = "Updated question text";
      const questionItemPage = getQuestionItemPage(page, testQuestion.id);

      // when
      await questionItemPage.focusTextarea();
      await questionItemPage.setText(newText);

      // then
      const updatedQuestion = (await appPage.getQuestions()).find(
        (q) => q.id === testQuestion.id,
      );
      expect(updatedQuestion?.text).toBe(newText);
    });

    test("should persist checkbox status in localStorage when toggled", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({ text: "Question text" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const questionItemPage = getQuestionItemPage(page, testQuestion.id);

      // when
      await questionItemPage.clickCheckbox(); // Highlight
      await questionItemPage.clickCheckbox(); // Mark as answered

      // then
      const updatedQuestion = (await appPage.getQuestions()).find(
        (q) => q.id === testQuestion.id,
      );
      expect(updatedQuestion?.answered).toBe(true);
      expect(updatedQuestion?.highlighted).toBe(false);
    });

    test("should maintain state after reloading the page", async ({ page }) => {
      // given
      const testQuestion = createQuestion({ text: "Original text" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const newText = "Updated question text after reload";
      const questionItemPage = getQuestionItemPage(page, testQuestion.id);

      await questionItemPage.focusTextarea();
      await questionItemPage.setText(newText);
      await questionItemPage.clickCheckbox(); // Highlight
      await questionItemPage.clickCheckbox(); // Mark as answered

      // when
      await appPage.reload();

      // then
      const reloadedQuestionItemPage = getQuestionItemPage(
        page,
        testQuestion.id,
      );
      await reloadedQuestionItemPage.expectText(newText);
      await reloadedQuestionItemPage.expectAnswered(true);

      // Verify localStorage reflects changes
      const updatedQuestion = (await appPage.getQuestions()).find(
        (q) => q.id === testQuestion.id,
      );
      expect(updatedQuestion?.text).toBe(newText);
      expect(updatedQuestion?.answered).toBe(true);
    });

    test("should add new question and persist it in localStorage", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({ text: "This is a new question" });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);

      const questionItem = getQuestionItemPage(page, testQuestion.id);
      await questionItem.focusTextarea();

      const initialQuestionCount = (await appPage.getQuestions()).length;

      // when
      await questionItem.pressKey("Enter"); // Add new question

      // then
      const updatedQuestions = await appPage.getQuestions();
      expect(updatedQuestions.length).toBe(initialQuestionCount + 1);
      expect(updatedQuestions[1].text).toBe(""); // New question added and empty
    });
  });

  test.describe("Shortcuts Tests", () => {
    test("should increase font size when using the shortcut", async ({
      page,
    }) => {
      // given
      const testQuestion = createQuestion({
        text: "First line\nSecond line\nThird line",
      });
      const testQuestions: Question[] = [testQuestion];
      await setupQuestions(page, testQuestions);
      const questionItemPage = getQuestionItemPage(page, testQuestion.id);
      const originalFontSize = await questionItemPage.getFontSize();
      const originalHeight = await questionItemPage.getTextareaHeight();

      // when
      await questionItemPage.focusTextarea();
      await questionItemPage.press("Control+p");

      // then
      const newFontSize = await questionItemPage.getFontSize();
      expect(newFontSize).toBeGreaterThan(originalFontSize);
      await expect
        .poll(() => questionItemPage.getTextareaHeight())
        .toBeGreaterThan(originalHeight);
    });
  });
});
