import { Missing } from '../components/Missing';
import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { getDialogFormNames } from '../model/formModel';
import type { FieldControlProps } from './controlProps';
import { getLookupFilter } from './lookupFilter';
import { LookupPicker } from './LookupPicker';
import { usePolyLookup } from './usePolyLookup';

/** First the kind of record, then the record. */
export function PolyLookupControl({ field, state, shared }: FieldControlProps<string>) {
  const { kit, model, texts } = useEav();
  const poly = usePolyLookup(field, state);
  const scope = useExpressionScope(state.values);
  const entityName = poly.target?.lookupEntity;
  if (!poly.target || !entityName) return <Missing name={field.logicalName} label={field.label} />;
  return (
    <kit.FieldFrame {...shared} id={`${shared.id}-frame`} errors={[]}>
      <kit.Stack direction="row" align="start">
        {!shared.readOnly && (
          <kit.Picker
            label={texts.fields.kindOf(field.label)}
            isLabelHidden
            options={poly.targets.map(({ logicalName, lookupEntity = '' }) => ({
              key: logicalName,
              label: model.title(model.get(lookupEntity)),
            }))}
            selectedKey={poly.target.logicalName}
            onSelect={(key) => {
              const target = poly.targets.find(({ logicalName }) => logicalName === key);
              if (target) poly.setTarget(target);
            }}
          />
        )}
        <LookupPicker
          {...shared}
          key={poly.target.logicalName}
          isLabelHidden
          description={null}
          entityName={entityName}
          value={poly.id}
          onChange={poly.choose}
          record={poly.record}
          draft={poly.draft}
          filter={getLookupFilter(field, scope)}
          canCreate={field.settings.disableCreate !== true}
          formNames={getDialogFormNames(model.get(entityName), field.attribute)}
          onDraft={poly.setDraft}
        />
      </kit.Stack>
    </kit.FieldFrame>
  );
}
