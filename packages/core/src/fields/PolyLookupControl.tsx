import { Missing } from '../components/Missing';
import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { getDialogFormNames } from '../model/formModel';
import type { FieldControlProps } from './fieldControlProps';
import { getLookupFilter } from './lookupFilter';
import { LookupPicker } from './LookupPicker';
import { usePolyLookup } from './usePolyLookup';
import { useRecordLink } from './useRecordLink';

/** First the kind of record, then the record. */
export function PolyLookupControl({ field, state, shared }: FieldControlProps<string>) {
  const { kit, model, texts } = useEav();
  const poly = usePolyLookup(field, state);
  const readOnly = shared.readOnly || poly.isSent;
  const scope = useExpressionScope(state.values);
  const entityName = poly.target?.lookupEntity;
  const link = useRecordLink(entityName, poly.id, poly.record);
  if (!poly.target || !entityName) return <Missing name={field.logicalName} label={field.label} />;
  return (
    <kit.FieldFrame {...shared} id={`${shared.id}-frame`} errors={[]} link={link}>
      <kit.Stack direction="row" align="fill">
        {!readOnly && (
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
          readOnly={readOnly}
          key={poly.target.logicalName}
          isLabelHidden
          description={null}
          isLinkHidden
          entityName={entityName}
          value={poly.id}
          onChange={poly.choose}
          record={poly.record}
          draft={poly.draft}
          filter={getLookupFilter(field, scope)}
          canCreate={field.settings.disableCreate !== true}
          formNames={getDialogFormNames(model.get(entityName), field.attribute)}
          onDraft={poly.setDraft}
          changeForNow={state.changeForNow}
        />
      </kit.Stack>
    </kit.FieldFrame>
  );
}
