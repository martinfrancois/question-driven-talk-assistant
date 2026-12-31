import { expect, test } from "@playwright/test";
import { QuestionListPage } from "./pageobjects/QuestionListPage";
import { QuestionItemPage } from "./pageobjects/QuestionItemPage";
import { Question } from "@/stores";

test.describe("QuestionList e2e tests", () => {
  let questionListPage: QuestionListPage;

  test.beforeEach(({ page }) => {
    questionListPage = new QuestionListPage(page);
  });

  test("should contain all question items present in localStorage", async ({
    page,
  }) => {
    // when
    const preloadedQuestions = await questionListPage.preloadQuestionData();

    // then
    await questionListPage.verifyItemCount(preloadedQuestions.length);
    for (const preloadedQuestion of preloadedQuestions) {
      const questionItem = new QuestionItemPage(page, preloadedQuestion.id);
      await questionItem.expectVisible();
      await questionItem.expectText(preloadedQuestion.text);
      await questionItem.expectAnswered(preloadedQuestion.answered);
      await questionItem.expectHighlighted(preloadedQuestion.highlighted);
    }
  });

  test("should contain one empty question item by default", async () => {
    await questionListPage.goto();
    await questionListPage.isInitialState(true);
  });

  test("should be able to drag and drop questions down in QuestionList", async () => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();

    // when
    await questionListPage.dragAndDropQuestion(
      questionsBefore[0],
      questionsBefore[1],
    );

    // then
    await verifyOrderChanged(questionsBefore);
  });

  test("moves the adjacent row by the full height of a dragged multiline question", async ({
    page,
  }) => {
    const questions = await questionListPage.preloadQuestionData();
    const tall = page.getByTestId(`question-item-${questions[1].id}`);
    const short = page.getByTestId(`question-item-${questions[2].id}`);
    const handle = tall.getByTestId("reorder-button");
    await handle.hover();

    const from = await handle.boundingBox();
    const source = await tall.boundingBox();
    const target = await short.boundingBox();
    if (!from || !source || !target)
      throw new Error("Question rows should be visible");
    expect(source.height).toBeGreaterThan(target.height);

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    try {
      await page.mouse.move(
        from.x + from.width / 2,
        target.y + target.height / 2,
        { steps: 8 },
      );
      // A short row must move the full distance to the tall row's former top.
      // Measuring just the two handles leaves the rows visually overlapping.
      await expect
        .poll(async () => (await short.boundingBox())?.y)
        .toBeCloseTo(source.y, 0);
    } finally {
      await page.mouse.up();
    }
    await questionListPage.expectEqualQuestionTexts([
      questions[0],
      questions[2],
      questions[1],
    ]);
  });

  test("moves a tall question past short ones with the keyboard", async ({
    page,
  }) => {
    const questions = await questionListPage.preloadQuestionData();
    const tall = page.getByTestId(`question-item-${questions[0].id}`);
    await tall.getByRole("textbox").fill("line\n".repeat(8) + "line");
    const rows = page.getByTestId(/^question-item-/);
    const handle = tall.getByTestId("reorder-button");

    for (const [key, index] of [
      ["ArrowDown", 1],
      ["ArrowUp", 0],
    ] as const) {
      await handle.focus();
      await page.keyboard.press("Space");
      await expect(handle).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press(key);
      await expect(page.locator("[id^='DndLiveRegion']")).toContainText(
        `droppable area ${questions[1].id}`,
      );
      await page.keyboard.press("Space");
      await expect(rows.nth(index)).toHaveAttribute(
        "data-testid",
        `question-item-${questions[0].id}`,
      );
    }
  });

  test("should be able to drag and drop questions up in QuestionList", async () => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();

    // when
    await questionListPage.dragAndDropQuestion(
      questionsBefore[1],
      questionsBefore[0],
    );

    // then
    await verifyOrderChanged(questionsBefore);
  });

  test("should be able to reorder question down in QuestionList with keyboard shortcuts", async ({
    page,
  }) => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();
    const questionItemPage = new QuestionItemPage(page, questionsBefore[0].id);

    // when
    await questionItemPage.moveDownWithShortcut();

    // then
    await verifyOrderChanged(questionsBefore);
  });

  test("should be able to reorder question up in QuestionList with keyboard shortcuts", async ({
    page,
  }) => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();
    const questionItemPage = new QuestionItemPage(page, questionsBefore[1].id);

    // when
    await questionItemPage.moveUpWithShortcut();

    // then
    await verifyOrderChanged(questionsBefore);
  });

  test("should NOT be able to reorder the first question UP in QuestionList with keyboard shortcuts", async ({
    page,
  }) => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();
    const questionItemPage = new QuestionItemPage(page, questionsBefore[0].id);

    // when
    await questionItemPage.moveUpWithShortcut();

    // then
    await questionListPage.expectEqualQuestionTexts(questionsBefore);
  });

  test("should NOT be able to reorder the last question DOWN in QuestionList with keyboard shortcuts", async ({
    page,
  }) => {
    // given
    const questionsBefore = await questionListPage.preloadQuestionData();
    const questionItemPage = new QuestionItemPage(page, questionsBefore[2].id);

    // when
    await questionItemPage.moveDownWithShortcut();

    // then
    await questionListPage.expectEqualQuestionTexts(questionsBefore);
  });

  async function verifyOrderChanged(questionsBefore: Question[]) {
    const questionsAfter = await questionListPage.getQuestions();
    expect(questionsAfter[0]).toEqual(questionsBefore[1]);
    expect(questionsAfter[1]).toEqual(questionsBefore[0]);
    const questionItems = await questionListPage.questionItems.all();
    await expect(questionItems[0]).toContainText(questionsBefore[1].text);
    await expect(questionItems[1]).toContainText(questionsBefore[0].text);
  }
});
