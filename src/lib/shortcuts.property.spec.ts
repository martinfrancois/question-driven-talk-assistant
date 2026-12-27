import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { resolveHotkeys } from "@tanstack/react-hotkeys";
import {
  ariaKeyShortcuts,
  shortcutKeys,
  shortcuts,
  type ShortcutName,
} from "./shortcuts.ts";

const name = fc.constantFrom(...(Object.keys(shortcuts) as ShortcutName[]));
const platform = fc.constantFrom("mac", "windows", "linux");

describe("shortcuts (properties)", () => {
  it("never gives two shortcuts the same keys", async () => {
    await fc.assert(
      fc.property(name, name, platform, (a, b, on) => {
        fc.pre(a !== b);
        const keysOfB: string[] = resolveHotkeys(shortcuts[b], on);

        for (const keys of resolveHotkeys(shortcuts[a], on)) {
          expect(keysOfB).not.toContain(keys);
        }
      }),
    );
  });

  it("starts every label with Ctrl and ends it with one other key", async () => {
    await fc.assert(
      fc.property(name, platform, (shortcut, on) => {
        const [first, ...rest] = shortcutKeys(shortcut, on);

        expect(first).toBe("Ctrl");
        expect(rest.filter((key) => key !== "Shift")).toHaveLength(1);
      }),
    );
  });

  it("lists every shortcut it is given for assistive technology", async () => {
    await fc.assert(
      fc.property(fc.uniqueArray(name, { minLength: 1 }), (names) => {
        const listed = ariaKeyShortcuts(...names).split(" ");

        expect(listed).toEqual(
          names.flatMap((shortcut) => resolveHotkeys(shortcuts[shortcut])),
        );
      }),
    );
  });
});
