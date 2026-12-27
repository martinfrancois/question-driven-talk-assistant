import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { LiveRegion } from "./LiveRegion.tsx";
import { announce } from "@/stores";
import { interact } from "@/test-utils/react.ts";

describe("LiveRegion", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps a message for seven seconds, counted from the latest one", async () => {
    const { container } = await render(<LiveRegion />);
    const region = container.querySelector("[aria-live='polite']");
    expect(region?.textContent).toBe("");

    await interact(() => announce("First"));
    await interact(() => void vi.advanceTimersByTime(6000));
    await interact(() => announce("Second"));
    await interact(() => void vi.advanceTimersByTime(6999));
    expect(region?.textContent).toBe("Second");

    await interact(() => void vi.advanceTimersByTime(1));
    expect(region?.textContent).toBe("");
  });
});
