import { describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { cleanup, renderHook } from "@testing-library/react";
import { resolveHotkeys } from "@tanstack/react-hotkeys";
import { useShortcut } from "./use-shortcut.ts";
import { shortcuts, type ShortcutName } from "@/lib/shortcuts.ts";

const name = fc.constantFrom(...(Object.keys(shortcuts) as ShortcutName[]));

const press = (hotkey: string, target: EventTarget, repeat: boolean) => {
  const event = new KeyboardEvent("keydown", {
    key: hotkey.split("+").pop(),
    ctrlKey: hotkey.includes("Control"),
    metaKey: hotkey.includes("Meta"),
    shiftKey: hotkey.includes("Shift"),
    repeat,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
};

describe("useShortcut (properties)", () => {
  it("fires once however long the keys are held, and never reaches the browser", async () => {
    await fc.assert(
      fc.property(name, fc.nat({ max: 5 }), (shortcut, repeats) => {
        for (const hotkey of resolveHotkeys(shortcuts[shortcut])) {
          const callback = vi.fn();
          renderHook(() => useShortcut(shortcut, callback));

          const events = Array.from({ length: repeats + 1 }, (_, i) =>
            press(hotkey, document, i > 0),
          );

          expect(callback).toHaveBeenCalledTimes(1);
          expect(events.every((event) => event.defaultPrevented)).toBe(true);
          cleanup();
        }
      }),
      { numRuns: 30 },
    );
  });

  it("does nothing while it leaves the keys to the browser", async () => {
    await fc.assert(
      fc.property(name, fc.boolean(), (shortcut, repeat) => {
        const callback = vi.fn();
        renderHook(() =>
          useShortcut(shortcut, callback, { leaveToBrowser: () => true }),
        );

        for (const hotkey of resolveHotkeys(shortcuts[shortcut])) {
          expect(press(hotkey, document, repeat).defaultPrevented).toBe(false);
        }
        expect(callback).not.toHaveBeenCalled();
        cleanup();
      }),
      { numRuns: 30 },
    );
  });

  it("fires only for key presses inside the target", async () => {
    const inside = document.createElement("textarea");
    const outside = document.createElement("textarea");
    document.body.append(inside, outside);

    await fc.assert(
      fc.property(name, fc.boolean(), (shortcut, isInside) => {
        const [hotkey] = resolveHotkeys(shortcuts[shortcut]);
        const callback = vi.fn();
        renderHook(() =>
          useShortcut(shortcut, callback, { target: { current: inside } }),
        );

        press(hotkey, isInside ? inside : outside, false);

        expect(callback).toHaveBeenCalledTimes(isInside ? 1 : 0);
        cleanup();
      }),
      { numRuns: 30 },
    );

    inside.remove();
    outside.remove();
  });
});
