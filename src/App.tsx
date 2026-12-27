import { lazy, Suspense, useCallback, type JSX } from "react";
import PWABadge from "./PWABadge.tsx";
import screenfull from "screenfull";
import {
  generateFileName,
  generateMarkdownContent,
  saveFile,
} from "./save-questions.ts";
import {
  useDecreaseFontSize,
  useFontSize,
  useFooter,
  useIncreaseFontSize,
  useQuestions,
  useTitle,
  useToggleDarkMode,
  useTourCompleted,
} from "./stores";
import { Help } from "./components/help/Help.tsx";
import MainLayout from "./components/layout/MainLayout.tsx";
import { FullScreenQrCode } from "./components/qr/FullScreenQrCode.tsx";
import { ClearQuestionsModal } from "./components/questions/ClearQuestionsModal.tsx";
import { LiveRegion } from "./components/ui/LiveRegion.tsx";
import { useShortcut } from "./components/hooks/use-shortcut.ts";
import { useDarkModeClassName } from "./components/hooks/dark-mode-classnames.ts";

// Split out because react-joyride is only needed while the tour runs, so users
// who completed it never load or execute it.
const GuidedTour = lazy(() => import("./components/onboarding/GuidedTour.tsx"));

/**
 * Root component of the application.
 *
 * Sets up global behaviors such as:
 * - Font size management via hotkeys (Ctrl+P / Ctrl+M)
 * - Theme toggling (Ctrl+D)
 * - Fullscreen toggle via keyboard (Ctrl+F)
 * - Save content to file (Ctrl+S)
 * - Initializes layout, modals, and onboarding flow
 *
 * Also triggers localStorage migration and manages dark mode styling.
 * Note: the app's shortcuts replace what the browser does with the same keys,
 * such as Ctrl+F for "Find".
 */
const App = (): JSX.Element => {
  const toggleDarkMode = useToggleDarkMode();
  const fontSize = useFontSize();
  const increaseFontSize = useIncreaseFontSize();
  const decreaseFontSize = useDecreaseFontSize();
  const title = useTitle();
  const footer = useFooter();
  const questions = useQuestions();
  const isTourCompleted = useTourCompleted();

  const darkModeClassName = useDarkModeClassName();

  const toggleFullscreen = useCallback(() => {
    if (screenfull.isEnabled) void screenfull.toggle();
  }, []);

  useShortcut("toggleFullscreen", toggleFullscreen);
  useShortcut("increaseFontSize", increaseFontSize);
  useShortcut("decreaseFontSize", decreaseFontSize);
  useShortcut("toggleDarkMode", toggleDarkMode);

  const saveToFile = useCallback(async () => {
    const date = new Date();
    const fileName = generateFileName(title, date);
    const markdownContent = generateMarkdownContent(
      title,
      footer,
      date,
      questions,
    );

    await saveFile(fileName, markdownContent);
  }, [questions, title, footer]);

  useShortcut("saveQuestions", () => void saveToFile());

  return (
    <div
      className={`${darkModeClassName} bg-white text-black dark:bg-neutral-900 dark:text-white`}
      style={{ fontSize: `${fontSize}px` }}
    >
      <MainLayout />
      <ClearQuestionsModal />
      <FullScreenQrCode />
      <Help />
      <PWABadge />
      <LiveRegion />
      {!isTourCompleted && (
        <Suspense fallback={null}>
          <GuidedTour />
        </Suspense>
      )}
    </div>
  );
};

export default App;
