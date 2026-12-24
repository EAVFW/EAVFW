import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';
import { useChoices } from './useChoices';

export function ChoicesControl({ field, state, shared }: FieldControlProps<number[]>) {
  const { kit, texts } = useEav();
  const { chosen, choose, isLoading, error } = useChoices(field, state);
  return (
    <kit.ChoicesField
      {...shared}
      readOnly={shared.readOnly || isLoading || !!error}
      errors={error ? [...shared.errors, texts.notLoaded] : shared.errors}
      options={field.options}
      value={chosen}
      onChange={(next) => choose(next ?? [])}
    />
  );
}
