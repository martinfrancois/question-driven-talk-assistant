import type { RefObject } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { shortcuts, type ShortcutName } from "@/lib/shortcuts.ts";

interface ShortcutOptions {
  /** The shortcut only works while focus is inside this element. */
  target?: RefObject<HTMLElement | null>;
  /** The browser handles the key press while this returns true. */
  leaveToBrowser?: () => boolean;
}

/**
 * Calls `callback` when the shortcut is pressed, instead of what the browser
 * does with those keys. Holding the keys down calls it once.
 */
export function useShortcut(
  name: ShortcutName,
  callback: () => void,
  { target, leaveToBrowser }: ShortcutOptions = {},
): void {
  useHotkey(
    shortcuts[name],
    (event) => {
      if (leaveToBrowser?.()) return;
      event.preventDefault();
      if (!event.repeat) callback();
    },
    {
      preventDefault: false,
      // An undefined target would wait for an element instead of listening on
      // the whole page.
      ...(target && { target }),
    },
  );
}
