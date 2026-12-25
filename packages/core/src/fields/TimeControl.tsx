import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';

/** A time of day. The server has seconds; they are shown when they are not 0. */
export function TimeControl({ shared }: FieldControlProps<string>) {
  const { kit } = useEav();
  const { value, onChange } = shared;
  const withSeconds = !!value && !/^\d\d:\d\d(:00)?$/.test(value);
  return (
    <kit.TimeField
      {...shared}
      withSeconds={withSeconds}
      value={value && !withSeconds ? value.slice(0, 5) : value}
      onChange={(time) => onChange(time && time.length === 5 ? `${time}:00` : time)}
    />
  );
}
