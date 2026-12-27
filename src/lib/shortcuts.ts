import {
  detectPlatform,
  formatForAria,
  resolvePlatformHotkey,
  type HotkeyPlatform,
  type RegisterableHotkey,
} from "@tanstack/react-hotkeys";

/**
 * Every keyboard shortcut that works anywhere in the app or on a question.
 * Components bind, describe and list shortcuts from here. The README lists
 * them too, so update it along with this file.
 */
export const shortcuts = {
  increaseFontSize: "Control+P",
  decreaseFontSize: "Control+M",
  toggleDarkMode: "Control+D",
  toggleFullscreenQrCode: "Control+Q",
  toggleFullscreen: "Control+F",
  saveQuestions: "Control+S",
  openHelp: "Control+H",
  editTitle: "Control+Shift+T",
  editFooter: "Control+Shift+F",
  editQrCodeUrl: "Control+Shift+Q",
  editFirstQuestion: "Control+Shift+E",
  clearQuestions: "Control+Shift+Backspace",
  clickCheckbox: "Control+Enter",
  moveQuestionUp: "Control+Shift+ArrowUp",
  moveQuestionDown: "Control+Shift+ArrowDown",
} as const satisfies Record<string, RegisterableHotkey>;

export type ShortcutName = keyof typeof shortcuts;

const keyLabels = new Map([
  ["Control", "Ctrl"],
  ["ArrowUp", "Up"],
  ["ArrowDown", "Down"],
]);

/** The labels of the keys to press, for example `["Ctrl", "Shift", "Up"]`. */
export const shortcutKeys = (
  name: ShortcutName,
  platform: HotkeyPlatform = detectPlatform(),
): string[] =>
  (resolvePlatformHotkey(shortcuts[name], platform) ?? "")
    .split("+")
    .map((key) => keyLabels.get(key) ?? key);

/** The shortcuts as a value for the `aria-keyshortcuts` attribute. */
export const ariaKeyShortcuts = (...names: ShortcutName[]): string =>
  names.map((name) => formatForAria(shortcuts[name])).join(" ");
