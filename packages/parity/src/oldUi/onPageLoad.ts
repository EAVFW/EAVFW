interface NavigateEvent extends Event {
  destination: { url: string; sameDocument: boolean };
}

/**
 * `location.reload()` and `location.href = …` would end the test. This holds them back.
 *
 * @param load - Called with the address the browser was about to load.
 * @returns Stops listening.
 */
export function onPageLoad(load: (address: string) => void): () => void {
  const { navigation } = window as unknown as { navigation: EventTarget };
  const hold = (event: Event) => {
    const { destination } = event as NavigateEvent;
    if (destination.sameDocument) return;
    event.preventDefault();
    const { pathname, search } = new URL(destination.url);
    load(pathname + search);
  };
  navigation.addEventListener('navigate', hold);
  return () => navigation.removeEventListener('navigate', hold);
}

/**
 * A page with unsaved changes stops the router by throwing. In an app nobody sees that; here it
 * would fail the test.
 *
 * @returns Stops listening.
 */
export function ignoreHeldNavigation(): () => void {
  const ignore = (event: PromiseRejectionEvent) => {
    if (!String(event.reason).includes('routeChange aborted')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener('unhandledrejection', ignore, { capture: true });
  return () => window.removeEventListener('unhandledrejection', ignore, { capture: true });
}
