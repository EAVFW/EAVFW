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
