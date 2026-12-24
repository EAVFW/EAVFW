import type { IRecord } from '@eavfw/manifest';

import { getLookupDraft, isDraftSent } from '../data/formEdits';
import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { getNavigationName } from '../model/EntityModel';
import { getDialogFormNames } from '../model/formModel';
import type { FieldControlProps } from './fieldControlProps';
import { getLookupFilter } from './lookupFilter';
import { LookupPicker } from './LookupPicker';

export interface LookupControlProps extends FieldControlProps<string> {
  entityName: string;
}

export function LookupControl({ entityName, field, state, shared }: LookupControlProps) {
  const { model } = useEav();
  const scope = useExpressionScope(state.values);
  const draft = getLookupDraft(state.values, field);
  const stored = state.record && getLookupDraft({ ...state.record }, field);
  return (
    <LookupPicker
      {...shared}
      entityName={entityName}
      record={state.values[getNavigationName(field.logicalName)] as IRecord | null | undefined}
      readOnly={shared.readOnly || isDraftSent(draft, stored ?? null, state.isSaving)}
      draft={draft}
      filter={getLookupFilter(field, scope)}
      canCreate={field.settings.disableCreate !== true}
      formNames={getDialogFormNames(model.get(entityName), field.attribute)}
      onDraft={(draft) => state.setDraft(field, draft)}
      changeForNow={state.changeForNow}
    />
  );
}
