import { Fragment, type JSX, type ReactNode, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRegisterSW } from "virtual:pwa-register/react";
import { SelectableTextFocusLock } from "../ui/SelectableTextFocusLock.tsx";
import { About } from "./About";
import { useRestartTour } from "@/stores";
import { shortcutKeys, type ShortcutName } from "@/lib/shortcuts.ts";
import { useDarkModeClassName } from "../hooks/dark-mode-classnames.ts";

function Kbd(props: { children: ReactNode }): JSX.Element {
  return (
    <kbd className="rounded bg-neutral-200 px-1.5 py-0.5 dark:bg-neutral-700">
      {props.children}
    </kbd>
  );
}

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Displays keyboard shortcuts, features, and helpful information.
 * Includes controls for restarting the guided tour and updating the PWA service worker.
 *
 * @param isOpen - Controls whether the modal is open or closed.
 * @param onClose - Callback to close the modal.
 */
export const HelpModal = ({ isOpen, onClose }: HelpModalProps): JSX.Element => {
  const restartTour = useRestartTour();

  const darkModeClassName = useDarkModeClassName();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedRefresh() {
      setNeedRefresh(true);
    },
  });

  const handleUpdate = useCallback(() => {
    void updateServiceWorker(true);
    setNeedRefresh(false);
  }, [setNeedRefresh, updateServiceWorker]);

  const onRestartTourAndClose = useCallback(() => {
    restartTour();
    onClose();
  }, [restartTour, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-testid="help-modal"
        className={`${darkModeClassName} max-w-6xl bg-white text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50`}
      >
        <SelectableTextFocusLock autoFocus={false}>
          <DialogHeader>
            <DialogTitle className="pl-4 text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
              Help
            </DialogTitle>
            <DialogDescription className="sr-only">
              Help dialog containing information about shortcuts, features,{" "}
              {needRefresh ? "a button to upgrade to the latest version, " : ""}
              and a button to restart the guided tour.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[70vh] overflow-y-auto pt-0 pb-0">
            <div className="flex flex-1 flex-col pr-2">
              {/* Firefox makes every scroll container a Tab stop, so a focusable
                  child inside one would trap Shift+Tab between the two. */}
              <div
                className="modal scrollbar-minimal overflow-y-auto p-2"
                tabIndex={0}
                role="region"
                aria-label="Keyboard shortcuts"
              >
                <div className="font-normal">
                  <table className="w-full text-left">
                    <caption className="sr-only">
                      Keyboard Shortcuts and Descriptions
                    </caption>
                    <thead className="text-neutral-950 dark:text-neutral-50">
                      <tr>
                        <th
                          scope="col"
                          className="border-b px-2 py-2 font-semibold"
                        >
                          Shortcut
                        </th>
                        <th
                          scope="col"
                          className="border-b px-2 py-2 font-semibold"
                        >
                          Description
                        </th>
                      </tr>
                    </thead>
                    <Features />
                    <ManagingQuestions />
                    <ReorderingQuestions />
                    <Navigation />
                    <HighlightingAndAnswering />
                  </table>
                </div>
              </div>
              {/* Sidebar on the bottom for smaller screens */}
              <aside className="border-t pt-4 pr-4 pl-4 lg:hidden">
                <About
                  newVersionAvailable={needRefresh}
                  updateVersion={handleUpdate}
                  onRestartTour={onRestartTourAndClose}
                />
              </aside>
            </div>
            {/* Sidebar on the right for larger screens */}
            <aside className="hidden w-65 shrink-0 flex-col border-l pl-4 lg:flex">
              <div className="flex h-full flex-col justify-between">
                <About
                  newVersionAvailable={needRefresh}
                  updateVersion={handleUpdate}
                  onRestartTour={onRestartTourAndClose}
                />
              </div>
            </aside>
          </div>
        </SelectableTextFocusLock>
      </DialogContent>
    </Dialog>
  );
};

/** A group of rows. The scope keeps its title from labelling later groups. */
function Section(props: { title: string; children: ReactNode }): JSX.Element {
  return (
    <tbody>
      <tr className="bg-neutral-100 dark:bg-neutral-800">
        <th
          colSpan={2}
          scope="rowgroup"
          className="text-md border-b px-2 py-2 font-semibold text-neutral-950 dark:text-neutral-50"
        >
          {props.title}
        </th>
      </tr>
      {props.children}
    </tbody>
  );
}

function Row(props: { action: ReactNode; children: ReactNode }): JSX.Element {
  const cellClassName =
    "border-b px-2 py-2 text-neutral-950 dark:text-neutral-50";
  return (
    <tr>
      <td className={cellClassName}>{props.action}</td>
      <td className={cellClassName}>{props.children}</td>
    </tr>
  );
}

function KeysRow(props: { keys: string[]; children: ReactNode }): JSX.Element {
  const keys = props.keys.map((key, index) => (
    <Fragment key={key}>
      {index > 0 && " + "}
      <Kbd>{key}</Kbd>
    </Fragment>
  ));
  return <Row action={keys}>{props.children}</Row>;
}

function ShortcutRow(props: {
  name: ShortcutName;
  children: ReactNode;
}): JSX.Element {
  return <KeysRow keys={shortcutKeys(props.name)}>{props.children}</KeysRow>;
}

function Mnemonic(props: { children: ReactNode }): JSX.Element {
  return <span className="text-sm text-neutral-500">{props.children}</span>;
}

function Features() {
  return (
    <Section title="Features">
      <ShortcutRow name="increaseFontSize">
        Increase font size <Mnemonic>(P for Plus)</Mnemonic>
      </ShortcutRow>
      <ShortcutRow name="decreaseFontSize">
        Decrease font size <Mnemonic>(M for Minus)</Mnemonic>
      </ShortcutRow>
      <ShortcutRow name="toggleDarkMode">Toggle dark mode</ShortcutRow>
      <ShortcutRow name="toggleFullscreenQrCode">
        Show or hide a large QR code on the screen
      </ShortcutRow>
      <KeysRow keys={["Escape"]}>Hide the large QR code</KeysRow>
      <ShortcutRow name="toggleFullscreen">
        Enter or leave full-screen mode
      </ShortcutRow>
      <ShortcutRow name="saveQuestions">
        Save questions to a Markdown file
      </ShortcutRow>
      <ShortcutRow name="openHelp">Show help (this pop-up window)</ShortcutRow>
      <ShortcutRow name="editTitle">Edit title text</ShortcutRow>
      <ShortcutRow name="editFooter">Edit footer text</ShortcutRow>
      <ShortcutRow name="editQrCodeUrl">Edit QR code URL</ShortcutRow>
      <ShortcutRow name="editFirstQuestion">
        Edit the first question&#39;s text
      </ShortcutRow>
    </Section>
  );
}

function ManagingQuestions() {
  return (
    <Section title="Managing Questions">
      <KeysRow keys={["Enter"]}>
        Add a new question below the current one
      </KeysRow>
      <KeysRow keys={["Shift", "Enter"]}>
        Add a new line within a question
      </KeysRow>
      <ShortcutRow name="clickCheckbox">
        Clicks the checkbox of the currently focused question text
      </ShortcutRow>
      <KeysRow keys={["Backspace"]}>
        Delete the current question (if empty)
      </KeysRow>
      <ShortcutRow name="clearQuestions">
        Clear all questions (with confirmation)
      </ShortcutRow>
      <ShortcutRow name="undoDeletion">
        Bring back deleted or cleared questions
      </ShortcutRow>
      <ShortcutRow name="redoDeletion">Delete them again</ShortcutRow>
    </Section>
  );
}

function ReorderingQuestions() {
  return (
    <Section title="Reordering Questions">
      <ShortcutRow name="moveQuestionUp">
        Move the current question up
      </ShortcutRow>
      <ShortcutRow name="moveQuestionDown">
        Move the current question down
      </ShortcutRow>
    </Section>
  );
}

function Navigation() {
  return (
    <Section title="Navigation">
      <KeysRow keys={["Tab"]}>Move to the next question</KeysRow>
      <KeysRow keys={["Shift", "Tab"]}>Move to the previous question</KeysRow>
      <KeysRow keys={["Arrow Up"]}>
        Move cursor up or to the previous question
      </KeysRow>
      <KeysRow keys={["Arrow Down"]}>
        Move cursor down or to the next question
      </KeysRow>
    </Section>
  );
}

function HighlightingAndAnswering() {
  return (
    <Section title="Highlighting & Answering">
      <Row action="Click checkbox once">
        Highlight the question you are answering
      </Row>
      <Row action="Click highlighted checkbox">Mark question as answered</Row>
      <Row action="Click answered checkbox">Unmark as answered</Row>
    </Section>
  );
}
