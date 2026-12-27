import { describe, it, expect, vi } from "vitest";
import * as fc from "fast-check";
import {
  generateFileName,
  generateMarkdownContent,
  saveFile,
} from "./save-questions.ts";
import type { Question } from "./stores";

describe("generateFileName (properties)", () => {
  it("creates sanitized file names for any title and date", async () => {
    await fc.assert(
      fc.property(
        // Weighted toward spaces and dashes so titles often start or end with them.
        fc.oneof(
          fc.string(),
          fc.string({ unit: fc.constantFrom(" ", "-", "a", "Z", "7", "#") }),
        ),
        fc.integer({ min: 0, max: Date.parse("2100-12-31") }),
        (title, ms) => {
          const date = new Date(ms);
          const result = generateFileName(title, date);

          // `${date}_questions.md` when the title sanitizes to nothing, otherwise
          // `${date}_${formattedTitle}_questions.md`. The group's `+` rules out `__`.
          expect(result).toMatch(
            /^\d{4}-\d{2}-\d{2}(_[a-z0-9-]+)?_questions\.md$/,
          );
          // The separators are the only underscores, so this catches a formatted
          // title that starts or ends with a dash.
          expect(result).not.toMatch(/_-|-_/);
        },
      ),
    );
  });
});

describe("generateMarkdownContent (properties)", () => {
  it("lists each question as a list item and preserves checkbox state", async () => {
    const date = new Date(2023, 4, 15);
    await fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string(),
            text: fc.string(),
            answered: fc.boolean(),
            highlighted: fc.boolean(),
          }),
          { maxLength: 20 },
        ),
        (qs) => {
          const questions = qs as Question[];
          const md = generateMarkdownContent("T", "F", date, questions);
          // Every question produces at least one line starting with - [x] or - [ ]
          const lines = md.split("\n");
          const items = lines.filter((l) => l.startsWith("- ["));
          expect(items.length).toBe(questions.length);
          for (let i = 0; i < questions.length; i++) {
            expect(
              items[i].startsWith(questions[i].answered ? "- [x]" : "- [ ]"),
            ).toBe(true);
          }
        },
      ),
    );
  });

  it("starts with the title heading, the footer and the date", async () => {
    const min = Date.parse("1970-01-01T00:00:00.000Z");
    const max = Date.parse("2100-12-31T23:59:59.999Z");
    const dateMsArb = fc.integer({ min, max });
    await fc.assert(
      fc.property(fc.string(), fc.string(), dateMsArb, (title, footer, ms) => {
        const date = new Date(ms);
        const md = generateMarkdownContent(title, footer, date, []);
        const header = `# ${title}\n\n${footer}\n\n`;
        expect(md.startsWith(header)).toBe(true);
        const dateLine = md.slice(header.length).split("\n")[0];
        const month = date.toLocaleString("en-US", { month: "long" });
        expect(dateLine).toMatch(
          new RegExp(
            `^${date.getDate()}(st|nd|rd|th) of ${month} ${date.getFullYear()}$`,
          ),
        );
      }),
    );
  });

  it("formats multiline question text with indentation and preserves breaks", () => {
    const date = new Date(2023, 0, 1);
    const q: Question = {
      id: "1",
      text: "line1\nline2\nline3",
      answered: false,
      highlighted: false,
    };
    const md = generateMarkdownContent("T", "F", date, [q]);
    const lines = md.split("\n");
    const itemLines = lines.filter(
      (l) => l.startsWith("- [ ") || l.startsWith("      "),
    );
    expect(itemLines[0]).toBe("- [ ] line1  ");
    expect(itemLines[1]).toBe("      line2  ");
    expect(itemLines[2]).toBe("      line3");
  });
});

describe("saveFile (properties)", () => {
  it("uses File System Access API when available", async () => {
    await fc.assert(
      fc.property(fc.string(), fc.string(), async (fileName, content) => {
        const writable = {
          write: vi.fn().mockResolvedValue(undefined),
          close: vi.fn().mockResolvedValue(undefined),
        } satisfies Pick<FileSystemWritableFileStream, "write" | "close">;
        const handle = {
          createWritable: vi.fn().mockResolvedValue(writable),
        } satisfies Pick<FileSystemFileHandle, "createWritable">;
        const showSave = vi.fn().mockResolvedValue(handle);
        vi.stubGlobal("showSaveFilePicker", showSave);
        await saveFile(fileName, content);
        expect(showSave).toHaveBeenCalled();
        expect(writable.write).toHaveBeenCalledWith(content);
        expect(writable.close).toHaveBeenCalled();
        vi.unstubAllGlobals();
      }),
    );
  });

  it("falls back to anchor download when API not available", async () => {
    await fc.assert(
      fc.property(fc.string(), fc.string(), async (fileName, content) => {
        const origCreate = document.createElement.bind(document);
        const anchor = document.createElement("a");
        const clickSpy = vi
          .spyOn(anchor, "click")
          .mockImplementation(() => undefined);
        const appendSpy = vi
          .spyOn(document.body, "appendChild")
          .mockImplementation(() => anchor);
        const removeSpy = vi
          .spyOn(document.body, "removeChild")
          .mockImplementation(() => anchor);
        const createElSpy = vi
          .spyOn(document, "createElement")
          .mockImplementation((tag: string): HTMLElement => {
            if (tag === "a") return anchor;
            return origCreate(tag);
          });
        const urlSpy = vi
          .spyOn(URL, "createObjectURL")
          .mockReturnValue("blob:fake");
        const revokeSpy = vi
          .spyOn(URL, "revokeObjectURL")
          .mockImplementation(vi.fn());

        const hadPicker = "showSaveFilePicker" in window;
        const prevPicker = (window as { showSaveFilePicker?: unknown })
          .showSaveFilePicker;
        try {
          // Ensure fallback branch by removing the feature
          delete (window as { showSaveFilePicker?: unknown })
            .showSaveFilePicker;
        } catch {
          (window as { showSaveFilePicker?: unknown }).showSaveFilePicker =
            undefined;
        }

        await saveFile(fileName, content);
        expect(clickSpy).toHaveBeenCalled();
        expect(urlSpy).toHaveBeenCalled();
        expect(revokeSpy).toHaveBeenCalled();

        // restore picker if it originally existed
        if (hadPicker) {
          (window as { showSaveFilePicker?: unknown }).showSaveFilePicker =
            prevPicker;
        } else {
          delete (window as { showSaveFilePicker?: unknown })
            .showSaveFilePicker;
        }

        createElSpy.mockRestore();
        clickSpy.mockRestore();
        appendSpy.mockRestore();
        removeSpy.mockRestore();
        urlSpy.mockRestore();
        revokeSpy.mockRestore();
      }),
    );
  });

  it("logs nothing when the user cancels the picker", async () => {
    await fc.assert(
      fc.asyncProperty(fc.string(), fc.string(), async (fileName, content) => {
        const errSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
        vi.stubGlobal(
          "showSaveFilePicker",
          vi.fn().mockRejectedValue(new DOMException("", "AbortError")),
        );
        await saveFile(fileName, content);
        expect(errSpy).not.toHaveBeenCalled();
        errSpy.mockRestore();
        vi.unstubAllGlobals();
      }),
    );
  });

  it("logs error when saveFile fails", async () => {
    await fc.assert(
      fc.property(fc.string(), fc.string(), async (fileName, content) => {
        const errSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
        vi.stubGlobal(
          "showSaveFilePicker",
          vi.fn().mockRejectedValue(new Error("fail")),
        );
        await saveFile(fileName, content);
        expect(errSpy).toHaveBeenCalled();
        vi.unstubAllGlobals();
        errSpy.mockRestore();
      }),
    );
  });
});
