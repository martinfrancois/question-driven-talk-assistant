import type { RefObject } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { shortcuts, type ShortcutName } from "@/lib/shortcuts.ts";

/**
 * Calls `callback` when the shortcut is pressed, instead of what the browser
 * does with those keys. Holding the keys down calls it once.
 *
 * With `target`, the shortcut only works while focus is inside that element.
 */
export function useShortcut(
  name: ShortcutName,
  callback: () => void,
  target?: RefObject<HTMLElement | null>,
): void {
  useHotkey(
    shortcuts[name],
    (event) => {
      if (!event.repeat) callback();
    },
    // An undefined target would wait for an element instead of listening on the
    // whole page.
    target ? { target } : {},
  );
}
