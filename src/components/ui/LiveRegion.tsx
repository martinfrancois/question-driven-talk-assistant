import { useEffect, type JSX } from "react";
import { clearAnnouncement, useAnnouncement } from "@/stores";

/** Long enough for a screen reader to pick the message up. */
const CLEAR_AFTER_MS = 7000;

/**
 * Reads out what `announce` is given. It stays mounted for as long as the app
 * runs, because screen readers miss messages in a region that appears or
 * disappears along with them.
 */
export function LiveRegion(): JSX.Element {
  const announcement = useAnnouncement();

  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(clearAnnouncement, CLEAR_AFTER_MS);
    return () => clearTimeout(timer);
  }, [announcement]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {/* A new key adds a new element, so a repeated message is read again. */}
      {announcement && <p key={announcement.id}>{announcement.message}</p>}
    </div>
  );
}
