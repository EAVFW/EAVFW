import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ContextType, PropsWithChildren } from 'react';
import { MessagesContext, ProgressBarContext } from '@eavfw/apps';
import { useTask } from '@eavfw/core';

type OldMessages = ContextType<typeof MessagesContext>;

/** Answers `useMessageContext`. Old messages draw themselves, so they show beside the old code. */
function useOldMessages(): OldMessages {
  const [messages, setMessages] = useState<OldMessages['messages']>({});
  return useMemo(
    () => ({
      messages,
      addMessage: (key, render) => setMessages((old) => ({ ...old, [key]: render })),
      removeMessage: (key) =>
        setMessages((old) =>
          Object.fromEntries(Object.entries(old).filter(([other]) => other !== key)),
        ),
    }),
    [messages],
  );
}

/** Answers `useProgressBarContext` with the progress bar of the page. */
function useOldProgress(): ContextType<typeof ProgressBarContext> {
  const run = useTask();
  const stop = useRef<(() => void) | null>(null);
  const progress = useMemo(() => {
    const hide = () => {
      stop.current?.();
      stop.current = null;
    };
    const show = () => {
      hide();
      void run(() => new Promise<void>((resolve) => (stop.current = resolve)));
    };
    return {
      progressBarProps: {},
      showIndeterminateProgressIndicator: show,
      showDefaultProgressIndicator: show,
      setProgressBarProps: ({ progressHidden }: { progressHidden?: boolean }) =>
        progressHidden ? hide() : show(),
      hideProgressBar: hide,
    };
  }, [run]);
  useEffect(() => progress.hideProgressBar, [progress]);
  return progress;
}

export function OldNoticeContexts({ children }: PropsWithChildren) {
  const messages = useOldMessages();
  const progress = useOldProgress();
  return (
    <MessagesContext.Provider value={messages}>
      <ProgressBarContext.Provider value={progress}>
        {children}
        {Object.entries(messages.messages).map(([key, render]) => (
          <Fragment key={key}>{render({})}</Fragment>
        ))}
      </ProgressBarContext.Provider>
    </MessagesContext.Provider>
  );
}
