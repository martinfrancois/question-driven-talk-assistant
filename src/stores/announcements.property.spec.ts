import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import * as fc from "fast-check";
import {
  announce,
  clearAnnouncement,
  useAnnouncement,
} from "./announcements.ts";

describe("announcements store (properties)", () => {
  it("makes every message a new announcement, even a repeated one", async () => {
    const { result } = renderHook(() => useAnnouncement());

    await fc.assert(
      fc.property(fc.array(fc.string(), { minLength: 1 }), (messages) => {
        const ids = messages.flatMap((message) =>
          [message, message].map((repeated) => {
            act(() => announce(repeated));
            expect(result.current?.message).toBe(repeated);
            return result.current?.id;
          }),
        );

        expect(new Set(ids).size).toBe(ids.length);
        act(() => clearAnnouncement());
        expect(result.current).toBeNull();
      }),
    );
  });
});
