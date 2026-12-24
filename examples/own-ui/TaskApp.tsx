import { useState } from 'react';
import { useMessages } from '@eavfw/core';

import { TaskForm } from './TaskForm';
import { TaskList } from './TaskList';

/** A list and a form without a kit. Put it in `<EavProvider>` with no `kit`. */
export function TaskApp() {
  const [openId, setOpenId] = useState<string | null>(null);
  const { messages, close } = useMessages();
  return (
    <main>
      {messages.map(({ key, title }) => (
        <p key={key} role="status">
          {title} <button onClick={() => close(key)}>Close</button>
        </p>
      ))}
      {openId ? (
        <TaskForm id={openId} onClose={() => setOpenId(null)} />
      ) : (
        <TaskList onOpen={setOpenId} />
      )}
    </main>
  );
}
