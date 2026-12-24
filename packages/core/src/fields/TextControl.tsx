import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';
import { getTextLink } from './textLink';

export function TextControl({ field, shared }: FieldControlProps<string>) {
  const { kit, texts } = useEav();
  const { value, onChange } = shared;
  const { format } = field;
  const isKeyboard = format === 'email' || format === 'tel' || format === 'url';
  return (
    <kit.TextField
      {...shared}
      format={isKeyboard ? format : undefined}
      link={getTextLink(format, value, texts.fields)}
      // The server takes no empty text for an id.
      onChange={(text) => onChange(format === 'id' ? text?.trim() || null : text)}
    />
  );
}
