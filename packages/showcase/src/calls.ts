/** A callback the kit called, sent from its pane to the showcase. */
export interface Call {
  kit: string;
  name: string;
  args: string;
}

/** Events and functions cannot be sent, and an event says nothing a reader needs. */
const toText = (value: unknown): string =>
  value instanceof Object && 'nativeEvent' in value ? 'event' : (JSON.stringify(value) ?? '');

export function sendCall(kit: string, name: string, args: unknown[]): void {
  const call: Call = { kit, name, args: args.map(toText).join(', ') };
  window.parent.postMessage(call, window.location.origin);
}

/** @returns A function that stops listening. */
export function listenForCalls(onCall: (call: Call) => void): () => void {
  const listen = ({ origin, source, data }: MessageEvent) => {
    const isPane = origin === window.location.origin && source !== window;
    if (isPane && typeof data?.kit === 'string' && typeof data.name === 'string') onCall(data);
  };
  window.addEventListener('message', listen);
  return () => window.removeEventListener('message', listen);
}
