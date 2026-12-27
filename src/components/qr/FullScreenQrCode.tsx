import { useState } from "react";
import { FullScreenQrCodeDialog } from "@/components/deferred.tsx";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import { useQrCodeUrl } from "@/stores";

export function FullScreenQrCode() {
  const qrCodeUrl = useQrCodeUrl();
  return qrCodeUrl ? <ToggledQrCode qrCodeUrl={qrCodeUrl} /> : null;
}

function ToggledQrCode({ qrCodeUrl }: { qrCodeUrl: string }) {
  const [isOpen, setIsOpen] = useState(false);

  useShortcut("toggleFullscreenQrCode", () => setIsOpen((prev) => !prev));

  return (
    <FullScreenQrCodeDialog
      qrCodeUrl={qrCodeUrl}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
    />
  );
}
