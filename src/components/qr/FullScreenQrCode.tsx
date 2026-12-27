import { useQrCodeUrl } from "@/stores";
import { SelectableTextFocusLock } from "../ui/SelectableTextFocusLock.tsx";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import { ariaKeyShortcuts, shortcutKeys } from "@/lib/shortcuts.ts";
import { QRCodeSVG } from "qrcode.react";

export function FullScreenQrCode() {
  const qrCodeUrl = useQrCodeUrl();
  return qrCodeUrl ? <QrCodeDialog qrCodeUrl={qrCodeUrl} /> : null;
}

function QrCodeDialog({ qrCodeUrl }: { qrCodeUrl: string }) {
  const [showFullScreenQr, setShowFullScreenQr] = useState(false);

  useShortcut("toggleFullscreenQrCode", () =>
    setShowFullScreenQr((prev) => !prev),
  );

  return (
    <Dialog.Root open={showFullScreenQr} onOpenChange={setShowFullScreenQr}>
      <Dialog.Portal>
        <Dialog.Content
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75"
          onClick={() => setShowFullScreenQr(false)}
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
