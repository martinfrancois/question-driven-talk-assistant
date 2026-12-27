import QuestionList from "../questions/QuestionList.tsx";

import QrCodeComponent from "../qr/QrCodeComponent.tsx";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";

export function MainContent() {
  return (
    <div
      className="mt-4 flex flex-1 overflow-hidden"
      aria-keyshortcuts={ariaKeyShortcuts("toggleFullscreen")}
    >
      <main className="scrollbar-minimal max-h-full grow overflow-y-auto pr-2">
        <QuestionList />
      </main>
      <aside className="ml-4 shrink-0 self-start">
        <QrCodeComponent />
      </aside>
    </div>
  );
}
