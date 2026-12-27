import { useMemo } from 'react';
import { AppFrame, useEav, usePageContent, useRecordCount } from '@eavfw/core';

/** Your own page, in the frame of the kit. */
export function PipelinePage() {
  return (
    <AppFrame>
      <Pipeline />
    </AppFrame>
  );
}

function Pipeline() {
  const { kit } = useEav();
  const { count } = useRecordCount({ entityName: 'deal', filter: 'stage eq 2' });
  usePageContent(
    useMemo(
      () => ({
        entityName: null,
        recordId: null,
        viewName: null,
        commands: [],
        header: <kit.PageHeader title="Pipeline" subtitle={null} isTitleHidden={false} />,
        messages: null,
        contentFillsHeight: false,
        isBusy: false,
        unsaved: null,
      }),
      [kit],
    ),
  );
  return (
    <kit.Section title="Won" toolbar={null} fillsHeight={false}>
      <p>{count ?? '…'} deals</p>
    </kit.Section>
  );
}
