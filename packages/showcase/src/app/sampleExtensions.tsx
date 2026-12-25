import {
  useCommand,
  useCurrentRecord,
  useEav,
  useMessages,
  useRecordList,
  useWizard,
} from '@eavfw/core';
import type { CustomControlProps, Extensions } from '@eavfw/core';

const HIGHEST = 5;

/** A control made of the kit's parts, so it looks right in each. */
function Stars({ label, value, onChange }: CustomControlProps) {
  const { kit } = useEav();
  const stars = Number(value ?? 0);
  return (
    <kit.Button disabled={stars === HIGHEST} onClick={() => onChange(stars + 1)}>
      {`${label}: ${'★'.repeat(stars)}${'☆'.repeat(HIGHEST - stars)}`}
    </kit.Button>
  );
}

function PlanCommand() {
  const { open } = useWizard();
  useCommand({ key: 'plan', label: 'Planlæg', icon: 'add', onRun: () => open('event', 'Plan') });
  return null;
}

/** The last step of the wizard. */
function EventSummary() {
  const { kit } = useEav();
  const { show } = useMessages();
  const values = useCurrentRecord()?.values;
  const tell = () => show({ key: 'told', intent: 'info', title: 'Personalet har fået besked' });
  return (
    <kit.Stack direction="column" align="start">
      <p>{[values?.name, values?.kind].filter(Boolean).join(', ')}</p>
      <kit.Button onClick={tell}>Fortæl det til personalet</kit.Button>
    </kit.Stack>
  );
}

/** A dashboard. The hooks give it the numbers, and the kit draws it. */
function Today() {
  const { kit } = useEav();
  const { total = 0 } = useRecordList({ entityName: 'loan', filter: 'status eq 2', pageSize: 1 });
  return (
    <kit.Section title="Udlån" toolbar={null} fillsHeight={false}>
      <p>{`${total} er ikke afleveret til tiden`}</p>
    </kit.Section>
  );
}

/** What the library app adds, by the names its manifest uses. */
export const sampleExtensions: Extensions = {
  controls: { Stars },
  commands: { plan: PlanCommand },
  panels: { EventSummary, Today },
};
