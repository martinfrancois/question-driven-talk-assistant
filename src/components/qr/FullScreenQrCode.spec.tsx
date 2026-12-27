import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FullScreenQrCodeDialog } from "@/components/deferred.tsx";
import { loadDialog } from "@/test-utils/load-dialog.tsx";
import { render } from "vitest-browser-react";
import { renderHook, act } from "@testing-library/react";
import { FullScreenQrCode } from "./FullScreenQrCode.tsx";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";
import { StorageName, useSetQrCodeUrl } from "@/stores";
import { pressKey } from "@/test-utils/keyboard.ts";
import { interact } from "@/test-utils/react.ts";

/**
 * Exercises the real component with the real `@tanstack/react-hotkeys` binding and
 * the real `qrcode.react` renderer behind it.
 */
describe("FullScreenQrCode", () => {
  beforeAll(() =>
    loadDialog(
      <FullScreenQrCodeDialog qrCodeUrl="x" isOpen onOpenChange={vi.fn()} />,
    ),
  );

  beforeEach(() => {
    localStorage.removeItem(StorageName.QR_CODE);
  });

  /** The QR store is shared by this file, so set the url explicitly. */
  const setUrl = (url: string) => {
    const { result } = renderHook(() => useSetQrCodeUrl());
    act(() => {
      result.current(url);
    });
  };

  const renderWithUrl = async (url: string) => {
    setUrl(url);
    return render(<FullScreenQrCode />);
  };

  const toggle = async () => {
    await interact(() => {
      pressKey({ key: "q", code: "KeyQ", ctrl: true });
    });
  };

  const pressEscape = async (): Promise<void> => {
    await interact(() => {
      pressKey({ key: "Escape", code: "Escape" });
    });
  };

  const overlay = (): HTMLElement | null =>
    document.body.querySelector("[data-testid='fullscreen-qr-code']");

  it("moves focus into the QR code and returns it to the previous control", async () => {
    setUrl("https://example.com/talk");
    const { container } = await render(
      <>
        <textarea aria-label="Question" />
        <FullScreenQrCode />
      </>,
    );
    const question = container.querySelector("textarea")!;
    question.focus();

    await toggle();
    expect(overlay()?.contains(document.activeElement)).toBe(true);
    expect(question.closest('[aria-hidden="true"]')).not.toBeNull();

    await pressEscape();
    await expect.poll(() => document.activeElement).toBe(question);
    expect(question.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("renders nothing until the shortcut is pressed", async () => {
    await renderWithUrl("https://example.com/talk");

    expect(overlay()).toBeNull();
  });

  it("shows a full screen QR code on ctrl+q", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();

    expect(overlay()).not.toBeNull();
    const paths = overlay()?.querySelectorAll("svg path") ?? [];
    expect(paths.length).toBeGreaterThan(0);
  });

  it("hides again when ctrl+q is pressed a second time", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();
    await toggle();

    expect(overlay()).toBeNull();
  });

  it("hides when the overlay is clicked", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();
    const el = overlay();
    expect(el).not.toBeNull();

    await interact(() => el?.click());

    expect(overlay()).toBeNull();
  });

  it("hides when Escape is pressed", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();
    expect(overlay()).not.toBeNull();

    await pressEscape();

    expect(overlay()).toBeNull();
  });

  it("can be reopened with ctrl+q after Escape", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();
    await pressEscape();
    expect(overlay()).toBeNull();

    await toggle();

    expect(overlay()).not.toBeNull();
  });

  it("stays hidden when no url is configured", async () => {
    await renderWithUrl("");

    await toggle();

    expect(overlay()).toBeNull();
    setUrl("https://example.com/talk");
    expect(overlay()).toBeNull();
  });

  it("stays closed after clearing and replacing the URL of an open QR code", async () => {
    await renderWithUrl("https://example.com/first");
    await toggle();
    expect(overlay()).not.toBeNull();

    setUrl("");
    expect(overlay()).toBeNull();
    setUrl("https://example.com/second");
    expect(overlay()).toBeNull();

    await toggle();
    expect(overlay()).not.toBeNull();
    await toggle();
    expect(overlay()).toBeNull();
  });

  it("exposes itself as a labelled modal dialog", async () => {
    await renderWithUrl("https://example.com/talk");

    await toggle();

    const el = overlay();
    expect(el?.getAttribute("role")).toBe("dialog");
    expect(el?.getAttribute("aria-modal")).toBe("true");
    expect(el?.getAttribute("aria-label")).toBe("Full Screen QR Code");
    expect(el?.getAttribute("aria-keyshortcuts")).toBe(
      `${ariaKeyShortcuts("toggleFullscreenQrCode")} Escape`,
    );
  });
});
