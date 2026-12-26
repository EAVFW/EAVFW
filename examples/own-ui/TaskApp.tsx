import { useMessages, useNavigation, useRecordCount } from '@eavfw/core';

import { usePath, usePlace } from './browserNavigation';
import type { BrowserNavigation } from './browserNavigation';
import { Link } from './Link';
import { TaskBoard } from './TaskBoard';
import { TaskForm } from './TaskForm';
import { TaskList } from './TaskList';

/** The menu, the messages, and the page the address asks for. */
export function TaskApp({ navigation }: { navigation: BrowserNavigation }) {
  const [page = 'task', id] = usePath(navigation);
  const place = usePlace(navigation);
  return (
    <>
      <Menu />
      <Messages />
      <main>
        {page === 'board' && <TaskBoard />}
        {page === 'task' && !id && <TaskList key={place} />}
        {page === 'task' && id && <TaskForm key={id} recordId={id === 'new' ? undefined : id} />}
      </main>
    </>
  );
}

function Menu() {
  const { homeUrl, listUrl, createUrl } = useNavigation();
  const { count } = useRecordCount({ entityName: 'task', filter: 'status eq 0' });
  return (
    <nav>
      <Link href={listUrl('task')}>{`Tasks (${count ?? '…'} open)`}</Link>
      <Link href={`${homeUrl}board`}>Board</Link>
      <Link href={createUrl('task', { status: '0', hours: '1' })}>Quick task</Link>
    </nav>
  );
}

/** What `useMessages` has been told, here or by the code of core. */
function Messages() {
  const { messages, close } = useMessages();
  return (
    <>
      {messages.map(({ key, title, text }) => (
        <p key={key} role="status">
          {title} {text}{' '}
          <button type="button" onClick={() => close(key)}>
            Close
          </button>
        </p>
      ))}
    </>
  );
}
