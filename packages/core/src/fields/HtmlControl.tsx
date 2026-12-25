import { HtmlBlock } from '../components/HtmlBlock';
import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';

/** Shown as it looks when it cannot be changed, else as the text it is. */
export function HtmlControl({ field, shared }: FieldControlProps<string>) {
  const { kit } = useEav();
  if (!shared.readOnly) return <kit.MultilineField {...shared} rows={field.rows} isCode />;
  return (
    <kit.FieldFrame {...shared}>{shared.value && <HtmlBlock html={shared.value} />}</kit.FieldFrame>
  );
}
