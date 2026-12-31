import { test, expect } from "@playwright/test";
import { ModalPage } from "./pageobjects/ModalPage";
import { QuestionListPage } from "./pageobjects/QuestionListPage";
import { AppPage } from "./pageobjects/AppPage";
import { Question } from "@/stores";

test.describe("Modal e2e tests", () => {
  let modalPage: ModalPage;
  let questionListPage: QuestionListPage;
  let initialQuestions: Question[];

  test.beforeEach(async ({ page }) => {
    const appPage = new AppPage(page);
    initialQuestions = await appPage.preloadQuestionData();
    modalPage = new ModalPage(page);
    questionListPage = new QuestionListPage(page);
    await modalPage.goto();
  });

  test("should delete all questions when confirming the modal", async () => {
    // when
    await modalPage.confirm();

    // then
    await expect(modalPage.confirmButton).toBeHidden();
    await questionListPage.isInitialState();
  });

  test("should reach Close after Clear without deleting questions", async ({
    page,
  }) => {
    await expect(modalPage.cancelButton).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(modalPage.confirmButton).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(modalPage.cancelButton).toBeHidden();
    expect(await modalPage.getQuestions()).toEqual(initialQuestions);
  });

  test("should leave all questions intact when canceling the modal", async () => {
    // when
    await modalPage.cancel();

    // then
    await expect(modalPage.cancelButton).toBeHidden();
    const questions = await modalPage.getQuestions();
    expect(questions).toEqual(initialQuestions);
  });
});
