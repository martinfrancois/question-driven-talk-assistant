import { useSetTitle, useTitle } from "@/stores";
import { useCallback, useMemo } from "react";
import TimeDisplay from "./TimeDisplay.tsx";
import { useShortcut } from "@/components/hooks/use-shortcut.ts";
import { ariaKeyShortcuts } from "@/lib/shortcuts.ts";

export function Header() {
  const title = useTitle();
  const setTitle = useSetTitle();

  const editTitle = useCallback(() => {
    const newTitle = prompt("Edit Title", title);
    if (newTitle !== null) setTitle(newTitle);
  }, [setTitle, title]);

  useShortcut("editTitle", editTitle);

  const createTitleAriaLabel = useMemo(() => {
    if (title.trim().length === 0) {
      return "Empty title. Click to add title.";
    } else {
      return "Title text: " + title + ". Click to edit title.";
    }
  }, [title]);

  return (
    <header className="flex shrink-0 items-center">
      <div className="grow">
        <h1>
          <button
            type="button"
            onClick={editTitle}
            className="block min-h-8 w-full cursor-pointer p-0 text-left text-3xl font-semibold"
            data-testid="main-header"
            aria-label={createTitleAriaLabel}
            aria-keyshortcuts={ariaKeyShortcuts("editTitle")}
          >
            {title}
          </button>
        </h1>
      </div>
      <TimeDisplay />
    </header>
  );
}
