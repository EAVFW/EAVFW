import { getDateTexts } from '../components/dateTexts';
import { Missing } from '../components/Missing';
import { useEav } from '../EavProvider';
import { PERCENT_CONTROL } from '../model/builtInControls';
import { toCulture } from '../model/formatValue';
import { ChoicesControl } from './ChoicesControl';
import type { FieldControlProps } from './controlProps';
import { FileControl } from './FileControl';
import { HtmlControl } from './HtmlControl';
import { LookupControl } from './LookupControl';
import { NumberControl, PercentControl } from './NumberControl';
import { PolyLookupControl } from './PolyLookupControl';
import { TextControl } from './TextControl';
import { TimeControl } from './TimeControl';

export interface KindControlProps {
  /** The value of a field is of the type its kind says. */
  getProps: <T>() => FieldControlProps<T>;
}

/** The usual control for each kind of field. */
export function KindControl({ getProps }: KindControlProps) {
  const { kit, model, preset, texts } = useEav();
  const { field, shared } = getProps();
  if (field.control === PERCENT_CONTROL) return <PercentControl {...getProps()} />;
  if (field.format === 'html') return <HtmlControl {...getProps()} />;

  switch (field.kind) {
    case 'text':
      return <TextControl {...getProps()} />;
    case 'multiline':
      return <kit.MultilineField {...getProps<string>().shared} rows={field.rows} />;
    case 'integer':
    case 'decimal':
      return <NumberControl {...getProps()} />;
    case 'boolean':
      return <kit.BooleanField {...getProps<boolean>().shared} />;
    case 'choice':
      return (
        <kit.ChoiceField
          {...getProps<number>().shared}
          options={field.options}
          placeholder={shared.placeholder ?? (preset.showChoiceHint ? texts.choose : null)}
        />
      );
    case 'choices':
      return <ChoicesControl {...getProps()} />;
    case 'time':
      return <TimeControl {...getProps()} />;
    case 'file':
      return <FileControl {...getProps()} />;
    case 'date':
    case 'datetime':
      return (
        <kit.DateField
          {...getProps<string>().shared}
          withTime={field.kind === 'datetime'}
          culture={toCulture(model.locale)}
          texts={getDateTexts(texts)}
        />
      );
    case 'lookup':
      if (!field.lookupEntity) return <Missing name={field.logicalName} label={field.label} />;
      return <LookupControl {...getProps()} entityName={field.lookupEntity} />;
    case 'polylookup':
      return <PolyLookupControl {...getProps()} />;
    case 'unsupported':
      return <Missing name={field.logicalName} label={field.label} />;
    default: {
      const unhandled: never = field.kind;
      throw new Error(`Unhandled field kind ${String(unhandled)}`);
    }
  }
}
