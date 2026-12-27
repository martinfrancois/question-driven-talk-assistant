import { create } from "zustand";

interface Announcement {
  /** Tells a repeated message from the one before it. */
  id: number;
  message: string;
}

const useAnnouncementsStore = create<{ announcement: Announcement | null }>()(
  () => ({ announcement: null }),
);

let nextId = 0;

/** Has screen readers read out `message`, through `LiveRegion`. */
export const announce = (message: string): void =>
  useAnnouncementsStore.setState({ announcement: { id: nextId++, message } });

export const clearAnnouncement = (): void =>
  useAnnouncementsStore.setState({ announcement: null });

export const useAnnouncement = () =>
  useAnnouncementsStore((state) => state.announcement);
