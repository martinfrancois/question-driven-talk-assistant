import { Component, lazy, Suspense, type ComponentType } from "react";

/** Shows nothing instead of its content after an error. */
class HideOnError extends Component<
  React.PropsWithChildren,
  { hasFailed: boolean }
> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}

/**
 * Keeps a component out of the initial bundle. It starts loading when it is
 * first rendered. For the dialogs that is with the page, while they are still
 * closed, so they are usually there before anyone opens them. If a component
 * can't be loaded, only it is missing and the questions stay usable.
 */
function deferred<Props extends object>(
  load: () => Promise<ComponentType<Props>>,
): ComponentType<Props> {
  const Loaded = lazy(async () => ({ default: await load() }));
  return function Deferred(props: Props) {
    return (
      <HideOnError>
        <Suspense fallback={null}>
          <Loaded {...props} />
        </Suspense>
      </HideOnError>
    );
  };
}

export const FullScreenQrCodeDialog = deferred(
  async () =>
    (await import("./qr/FullScreenQrCodeDialog.tsx")).FullScreenQrCodeDialog,
);
export const GuidedTour = deferred(
  async () => (await import("./onboarding/GuidedTour.tsx")).default,
);
export const HelpModal = deferred(
  async () => (await import("./help/HelpModal.tsx")).HelpModal,
);
export const Modal = deferred(
  async () => (await import("./ui/Modal.tsx")).default,
);
export const TextEditDialog = deferred(
  async () => (await import("./ui/TextEditDialog.tsx")).TextEditDialog,
);
export const UpdateNotice = deferred(
  async () => (await import("./ui/UpdateNotice.tsx")).UpdateNotice,
);
