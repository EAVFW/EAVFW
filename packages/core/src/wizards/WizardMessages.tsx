import { useState } from 'react';

import { HtmlBlock } from '../components/HtmlBlock';
import { useAfter } from '../data/timers';
import { useEav } from '../EavProvider';
import { WORKING } from './useStepWorkflows';
import type { WizardMessage } from './wizardMessages';

export interface WizardMessagesProps {
  messages: WizardMessage[];
  onClose: (key: string) => void;
}

/** What the wizard says above its step. */
export function WizardMessages({ messages, onClose }: WizardMessagesProps) {
  const { kit, texts } = useEav();
  return (
    <>
      {messages.map(({ key, intent, title, text, details }) => {
        const isWorking = key === WORKING;
        const close = { label: texts.close, onClose: () => onClose(key) };
        return (
          <kit.Message key={key} intent={intent} title={title} close={isWorking ? null : close}>
            {isWorking ? <WorkingText text={text} /> : text}
            {details && <Details html={details} />}
          </kit.Message>
        );
      })}
    </>
  );
}

function Details({ html }: { html: string }) {
  const { kit, texts } = useEav();
  const [isOpen, setIsOpen] = useState(false);
  if (isOpen) return <HtmlBlock html={html} />;
  return <kit.Button onClick={() => setIsOpen(true)}>{texts.wizard.details}</kit.Button>;
}

/** Milliseconds from one text to the next. */
const PAUSES = [5000, 6000, 7000];

/** Says something new when it takes long. */
function WorkingText({ text }: { text: string | null }) {
  const { stillWorking } = useEav().texts.wizard;
  const [changes, setChanges] = useState(0);
  useAfter(PAUSES[changes] ?? null, () => setChanges(changes + 1));
  return <>{changes === 0 ? text : stillWorking[changes - 1]}</>;
}
