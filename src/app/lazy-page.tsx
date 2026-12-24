import type { ComponentType } from "react";

type Loader<P> = () => Promise<{ default: ComponentType<P> }>;

/**
 * Like React.lazy, but a page that has already been loaded renders synchronously. That lets
 * the client hydrate prerendered HTML without a Suspense fallback, and lets links load the
 * next page before the view transition starts.
 */
export function lazyPage<P extends object>(load: Loader<P>) {
  let Loaded: ComponentType<P> | undefined;
  let pending: Promise<void> | undefined;
  let failure: unknown;

  const preload = () => {
    failure = undefined;
    return (pending ??= load().then(
      (module) => {
        Loaded = module.default;
      },
      (error) => {
        pending = undefined; // The next click may try again.
        failure = error;
        throw error;
      },
    ));
  };

  function Page(props: P) {
    if (Loaded) return <Loaded {...props} />;
    // Rendering must not retry, or a missing file would be requested forever.
    if (failure) throw failure;
    throw preload();
  }

  return Object.assign(Page, { preload });
}
