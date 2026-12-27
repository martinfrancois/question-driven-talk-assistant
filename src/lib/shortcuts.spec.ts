import { describe, expect, it } from "vitest";
import { resolveHotkeys } from "@tanstack/react-hotkeys";
import { ariaKeyShortcuts, shortcutKeys, shortcuts } from "./shortcuts.ts";
import type { ShortcutName } from "./shortcuts.ts";

const names = Object.keys(shortcuts) as ShortcutName[];

const listed = (platform: "mac" | "windows" | "linux") =>
  Object.fromEntries(
    names.map((name) => [name, shortcutKeys(name, platform).join("+")]),
  );

describe("shortcuts", () => {
  const sameEverywhere = {
    increaseFontSize: "Ctrl+P",
    decreaseFontSize: "Ctrl+M",
    toggleDarkMode: "Ctrl+D",
    toggleFullscreen: "Ctrl+F",
    saveQuestions: "Ctrl+S",
    openHelp: "Ctrl+H",
    editFooter: "Ctrl+Shift+F",
    editFirstQuestion: "Ctrl+Shift+E",
    clearQuestions: "Ctrl+Shift+Backspace",
    undoDeletion: "Ctrl+Z",
    redoDeletion: "Ctrl+Shift+Z",
    clickCheckbox: "Ctrl+Enter",
    moveQuestionUp: "Ctrl+Shift+Up",
    moveQuestionDown: "Ctrl+Shift+Down",
  };

  it("keeps the original shortcuts on macOS", () => {
    expect(listed("mac")).toEqual({
      ...sameEverywhere,
      editTitle: "Ctrl+Shift+T",
      toggleFullscreenQrCode: "Ctrl+Q",
      editQrCodeUrl: "Ctrl+Shift+Q",
    });
  });

  it.each(["windows", "linux"] as const)(
    "replaces the shortcuts browsers keep for themselves on %s",
    (platform) => {
      expect(listed(platform)).toEqual({
        ...sameEverywhere,
        editTitle: "Ctrl+Shift+H",
        toggleFullscreenQrCode: "Ctrl+B",
        editQrCodeUrl: "Ctrl+Shift+B",
      });
    },
  );

  it.each(["mac", "windows", "linux"] as const)(
    "never gives two shortcuts the same keys on %s",
    (platform) => {
      const keys = names.flatMap((name): string[] =>
        resolveHotkeys(shortcuts[name], platform),
      );

      expect(keys).toEqual([...new Set(keys)]);
    },
  );

  // Chrome: IsReservedCommandOrKey in browser_command_controller.cc
  // Firefox: keys with reserved="true" in browser-sets.inc.xhtml
  it.each([
    ["windows", ["Ctrl+Shift+P", "Ctrl+Shift+Q"]],
    ["linux", ["Ctrl+Shift+P", "Ctrl+Q"]],
  ] as const)(
    "lists no shortcut that a browser reserves on %s",
    (platform, reservedByFirefox) => {
      const reserved = [
        ...["Ctrl+N", "Ctrl+T", "Ctrl+W"],
        ...["Ctrl+Shift+N", "Ctrl+Shift+T", "Ctrl+Shift+W"],
        ...reservedByFirefox,
      ];

      expect(
        Object.values(listed(platform)).filter((keys) =>
          reserved.includes(keys),
        ),
      ).toEqual([]);
    },
  );

  it("describes several shortcuts for assistive technology", () => {
    expect(ariaKeyShortcuts("moveQuestionUp", "clickCheckbox")).toBe(
      "Control+Shift+ArrowUp Control+Enter",
    );
  });
});
