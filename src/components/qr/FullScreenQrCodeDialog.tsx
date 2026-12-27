import * as Dialog from "@radix-ui/react-dialog";
import { QRCodeSVG } from "qrcode.react";
import { SelectableTextFocusLock } from "../ui/SelectableTextFocusLock.tsx";
import { ariaKeyShortcuts, shortcutKeys } from "@/lib/shortcuts.ts";

interface FullScreenQrCodeDialogProps {
  qrCodeUrl: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function FullScreenQrCodeDialog({
  qrCodeUrl,
  isOpen,
  onOpenChange,
}: FullScreenQrCodeDialogProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75"
          onClick={() => onOpenChange(false)}
          data-testid="fullscreen-qr-code"
          aria-modal
          aria-label="Full Screen QR Code"
          aria-keyshortcuts={`${ariaKeyShortcuts("toggleFullscreenQrCode")} Escape`}
        >
          <Dialog.Description className="sr-only">
            Press Escape or {shortcutKeys("toggleFullscreenQrCode").join(" + ")}{" "}
            to close.
          </Dialog.Description>
          {/* Share Help's focus lock and give Radix a single Tab stop. */}
          <SelectableTextFocusLock
            autoFocus={false}
            noFocusGuards
            lockProps={{ tabIndex: 0 }}
            className="rounded-lg !bg-white p-8"
          >
            <QRCodeSVG
              aria-hidden
              value={qrCodeUrl}
              size={128}
              className="block h-[70vmin] w-[70vmin]"
            />
          </SelectableTextFocusLock>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
