import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { renderHook, act } from "@testing-library/react";
import { useAutoResizeTextArea } from "./use-auto-resize-textarea.ts";

describe("useAutoResizeTextArea (properties)", () => {
  it("adjustHeight sets height to auto then to scrollHeight px", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 0, max: 10_000 }), (scrollHeight) => {
        const el = document.createElement("textarea");
        Object.defineProperty(el, "scrollHeight", {
          value: scrollHeight,
          configurable: true,
        });
        const ref = { current: el } as React.RefObject<HTMLTextAreaElement>;
        const { result } = renderHook(() => useAutoResizeTextArea(ref));
        act(() => {
          result.current.adjustHeight();
        });
        expect(el.style.height).toBe(`${scrollHeight}px`);
      }),
    );
  });

  it("does nothing when ref current is null", () => {
    const ref = {
      current: null,
    } as React.RefObject<HTMLTextAreaElement | null>;
    const { result } = renderHook(() => useAutoResizeTextArea(ref));

    expect(() => act(() => result.current.adjustHeight())).not.toThrow();
  });
});
