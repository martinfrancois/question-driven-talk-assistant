import {
  useId,
  useRef,
  type FormEvent,
  type JSX,
  type KeyboardEvent,
} from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { SelectableTextFocusLock } from "./SelectableTextFocusLock.tsx";
import { useDarkModeClassName } from "../hooks/dark-mode-classnames.ts";

interface TextEditDialogProps {
  title: string;
  /** Names the text field. */
  label: string;
  /** The text to start from. It is selected, so typing replaces it. */
  value: string;
  inputMode?: "text" | "url";
  isOpen: boolean;
  onSave: (value: string) => void;
  onClose: () => void;
}

/**
 * Asks for one line of text. Enter saves and Escape cancels, as in the
 * browser's own prompt.
 */
export function TextEditDialog({
  title,
  label,
  value,
  inputMode = "text",
  isOpen,
  onSave,
  onClose,
}: TextEditDialogProps): JSX.Element {
  const darkModeClassName = useDarkModeClassName();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const save = (event: FormEvent) => {
    event.preventDefault();
    onSave(inputRef.current?.value ?? value);
    onClose();
  };

  const focusInput = (event: Event) => {
    event.preventDefault();
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  // The app's shortcuts would open another dialog on top or save the questions
  // without this text.
  const keepShortcutsInside = (event: KeyboardEvent) => {
    if (event.ctrlKey) event.stopPropagation();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`${darkModeClassName} max-w-lg border border-neutral-300 bg-white text-neutral-950 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-50`}
        // The title and the field's label say everything there is to say.
        aria-describedby={undefined}
        onOpenAutoFocus={focusInput}
        onKeyDown={keepShortcutsInside}
        data-testid="text-edit-dialog"
      >
        <SelectableTextFocusLock autoFocus={false}>
          <form onSubmit={save}>
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
            </DialogHeader>
            <label htmlFor={inputId} className="block pt-4 pb-1 text-base">
              {label}
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              inputMode={inputMode}
              defaultValue={value}
              autoComplete="off"
              spellCheck={false}
              className="mb-6 w-full rounded-md border border-neutral-500 bg-transparent px-3 py-2 text-lg focus:ring-3 focus:ring-blue-300 focus:outline-hidden"
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="confirmSafe">
                Save
              </Button>
            </DialogFooter>
          </form>
        </SelectableTextFocusLock>
      </DialogContent>
    </Dialog>
  );
}
