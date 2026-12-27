import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

function InfoIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className="h-6 w-6"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
      />
    </svg>
  );
}

interface UpdateNoticeProps {
  onUpdate: () => void;
  onClose: () => void;
}

export function UpdateNotice({ onUpdate, onClose }: UpdateNoticeProps) {
  return (
    <div
      role="alert"
      aria-labelledby="toast-message"
      aria-describedby="toast-description"
      className="fixed right-4 bottom-4 z-50"
    >
      <Alert className="flex items-center justify-between border-neutral-300 bg-black p-4 text-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-white">
        <div className="flex items-center space-x-4 pr-6">
          <InfoIcon aria-hidden="true" />
          <div id="toast-message">
            <AlertTitle className="text-sm font-bold">
              New version available
            </AlertTitle>
            <AlertDescription>
              Click &apos;Update&apos; to get the latest improvements.
            </AlertDescription>
          </div>
        </div>
        <div className="flex space-x-3">
          <Button
            variant="confirmSafe"
            onClick={onUpdate}
            aria-label="Update to the new version"
          >
            Update
          </Button>
          <Button
            onClick={onClose}
            className="border-neutral-500 bg-neutral-200 text-neutral-900 hover:bg-white"
            aria-label="Close the update notification"
          >
            Close
          </Button>
        </div>
      </Alert>
    </div>
  );
}
