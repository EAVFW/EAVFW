import { useAfter } from '../data/timers';
import { useEav } from '../EavProvider';
import { useMessages } from '../hooks/useMessages';
import type { SessionMessage } from '../session';

/** Messages from `useMessages` that stay until they are closed. */
export function MessageArea() {
  const { kit, texts } = useEav();
  const { messages, close } = useMessages();
  return (
    <>
      {messages
        .filter(({ timeout }) => timeout === null)
        .map(({ key, intent, title, text }) => (
          <kit.Message
            key={key}
            intent={intent}
            title={title}
            close={{ label: texts.close, onClose: () => close(key) }}
          >
            {text}
          </kit.Message>
        ))}
    </>
  );
}

/** Those with a timeout, over the page. */
export function ToastArea() {
  const { kit, texts } = useEav();
  const { messages, close } = useMessages();
  const toasts = messages.filter(({ timeout }) => timeout !== null);
  return (
    <>
      <kit.Toasts items={toasts} closeLabel={texts.close} onClose={close} />
      {toasts.map((toast) => (
        <ToastTimer key={toast.key} toast={toast} onEnd={() => close(toast.key)} />
      ))}
    </>
  );
}

function ToastTimer({ toast, onEnd }: { toast: SessionMessage; onEnd: () => void }) {
  useAfter(toast.timeout, onEnd);
  return null;
}
