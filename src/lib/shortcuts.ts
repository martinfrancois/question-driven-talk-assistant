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
 *
 * Some shortcuts differ outside macOS, because browsers there keep the
 * original ones for themselves and the page never sees the key press:
 * - Ctrl+Shift+T reopens a closed tab in Chrome and Edge.
 * - Ctrl+Q quits Firefox on Linux.
 * - Ctrl+Shift+Q quits Firefox on Windows.
 *
 * The original shortcut stays as an alternate, because it still works where
 * the browser passes it on, such as in the installed app.
 */
export const shortcuts = {
  increaseFontSize: "Control+P",
  decreaseFontSize: "Control+M",
  toggleDarkMode: "Control+D",
  toggleFullscreenQrCode: {
    default: "Control+B",
    mac: "Control+Q",
    alternates: [{ default: "Control+Q", mac: null }],
  },
  toggleFullscreen: "Control+F",
  saveQuestions: "Control+S",
  openHelp: "Control+H",
  editTitle: {
    default: "Control+Shift+H",
    mac: "Control+Shift+T",
    alternates: [{ default: "Control+Shift+T", mac: null }],
  },
  editFooter: "Control+Shift+F",
  editQrCodeUrl: {
    default: "Control+Shift+B",
    mac: "Control+Shift+Q",
    alternates: [{ default: "Control+Shift+Q", mac: null }],
  },
  editFirstQuestion: "Control+Shift+E",
  clearQuestions: "Control+Shift+Backspace",
  // On macOS the usual Cmd works too.
  undoDeletion: {
    default: "Control+Z",
    alternates: [{ default: null, mac: "Meta+Z" }],
  },
  redoDeletion: {
    default: "Control+Shift+Z",
    alternates: [{ default: null, mac: "Shift+Meta+Z" }],
  },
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
