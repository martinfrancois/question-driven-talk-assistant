import { expect, test, type Page } from "@playwright/test";
import { ModalPage } from "./pageobjects/ModalPage";
import { StorageName } from "@/stores";

test.describe("Undo deletion e2e tests", () => {
  // The browser's own undo is Cmd+Z on macOS and Ctrl+Z elsewhere.
  const UNDO = "ControlOrMeta+z";
  const REDO = "ControlOrMeta+Shift+z";

  const questionsOf = (page: Page) => page.getByRole("textbox");
  const expectTexts = (page: Page, texts: string[]) =>
    expect
      .poll(() =>
        questionsOf(page).evaluateAll((fields) =>
          fields.map((field) => (field as HTMLTextAreaElement).value),
        ),
      )
      .toEqual(texts);

  let modalPage: ModalPage;

  const open = async (page: Page, texts: string[]) => {
    modalPage = new ModalPage(page);
    await modalPage.seedLocalStorage(StorageName.QUESTIONS, {
      questions: texts.map((text, index) => ({
        id: `q${index}`,
        text,
        answered: index === 0,
        highlighted: index === 1,
      })),
    });
    await page.goto("/?disable-tour");
  };

  const clearList = async (page: Page) => {
    await modalPage.goto();
    await modalPage.confirm();
    await expectTexts(page, [""]);
  };

  for (const keys of ["Control+z", UNDO]) {
    test(`should bring back a cleared list with ${keys}`, async ({ page }) => {
      // given
      await open(page, ["First", "Second", "Third"]);
      const before = await modalPage.getQuestions();
      await clearList(page);

      // when
      await page.keyboard.press(keys);

      // then
      await expectTexts(page, ["First", "Second", "Third"]);
      expect(await modalPage.getQuestions()).toEqual(before);
      await expect(questionsOf(page).first()).toBeFocused();
      await expect(
        page.getByText("Restored 3 questions.", { exact: true }),
      ).toBeAttached();

      // when
      await page.keyboard.press(REDO);

      // then
      await expectTexts(page, [""]);
      await expect(questionsOf(page)).toBeFocused();
      await expect(
        page.getByText("Deleted 3 questions again.", { exact: true }),
      ).toBeAttached();
    });
  }

  test("should bring back a question deleted with Backspace in its place", async ({
    page,
  }) => {
    // given
    await open(page, ["First", "", "Third"]);
    await questionsOf(page).nth(1).press("Backspace");
    await expectTexts(page, ["First", "Third"]);

    // when
    await page.keyboard.press(UNDO);

    // then
    await expectTexts(page, ["First", "", "Third"]);
    await expect(questionsOf(page).nth(1)).toBeFocused();
  });

  test("should undo newer typing before the deletion", async ({ page }) => {
    // given
    await open(page, ["First", "Second"]);
    await clearList(page);
    await questionsOf(page).pressSequentially("x");

    // when
    await page.keyboard.press(UNDO);

    // then
    await expectTexts(page, [""]);

    // when
    await page.keyboard.press(UNDO);

    // then
    await expectTexts(page, ["First", "Second"]);
  });

  test("should not delete text written into a restored question", async ({
    page,
  }) => {
    // given
    await open(page, ["First", "", "Third"]);
    await questionsOf(page).nth(1).press("Backspace");
    await page.keyboard.press(UNDO);
    await expect(questionsOf(page).nth(1)).toBeFocused();
    await page.keyboard.type("x");

    // when
    await questionsOf(page).first().press(REDO);

    // then
    await expectTexts(page, ["First", "x", "Third"]);

    // when
    await questionsOf(page).nth(1).focus();
    await page.keyboard.press(UNDO);
    await expectTexts(page, ["First", "", "Third"]);
    await page.keyboard.press(REDO);

    // then
    await expectTexts(page, ["First", "x", "Third"]);
  });

  test("should keep a question written after clearing", async ({ page }) => {
    // given
    await open(page, ["First", "Second"]);
    await clearList(page);
    await questionsOf(page).fill("New");
    await page.getByRole("checkbox").focus();

    // when
    await page.keyboard.press(UNDO);

    // then
    await expectTexts(page, ["First", "Second", "New"]);
  });

  test("should leave undo in a text dialog to the browser", async ({
    page,
  }) => {
    // given
    await open(page, ["First", "Second"]);
    await clearList(page);
    await page.getByTestId("main-header").click();
    const title = page.getByRole("textbox", { name: "Title" });
    await title.press("x");

    // when
    await page.keyboard.press(UNDO);

    // then
    await expect(title).toHaveValue("Ask me anything");
    expect(await modalPage.getQuestions()).toHaveLength(1);
  });

  for (const { dialog, openDialog } of [
    {
      dialog: "Help",
      openDialog: (page: Page) => page.keyboard.press("Control+h"),
    },
    {
      dialog: "the title dialog",
      openDialog: async (page: Page) => {
        await page.getByTestId("main-header").click();
        await page.getByRole("button", { name: "Cancel" }).focus();
      },
    },
  ]) {
    test(`should not change the questions behind ${dialog}`, async ({
      page,
    }) => {
      // given
      await open(page, ["First", "Second"]);
      await clearList(page);
      await openDialog(page);
      await expect(page.getByRole("dialog")).toBeVisible();

      // when
      await page.keyboard.press(UNDO);
      await page.keyboard.press("Escape");

      // then
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expectTexts(page, [""]);
    });
  }

  for (const { platform, redo } of [
    { platform: "MacIntel", redo: "Meta+Shift+z" },
    { platform: "Linux x86_64", redo: "Control+Shift+z" },
  ]) {
    test(`should not delete the questions behind a dialog with ${redo}`, async ({
      page,
    }) => {
      // given
      await page.addInitScript((value) => {
        Object.defineProperty(navigator, "platform", { value });
        Object.defineProperty(navigator, "userAgent", { value });
      }, platform);
      await open(page, ["First", "Second"]);
      await clearList(page);
      await page.keyboard.press("Control+z");
      await expectTexts(page, ["First", "Second"]);
      await page.getByTestId("main-header").click();
      await page.getByRole("button", { name: "Cancel" }).focus();

      // when
      await page.keyboard.press(redo);
      await page.keyboard.press("Escape");

      // then
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expectTexts(page, ["First", "Second"]);
    });
  }
});
