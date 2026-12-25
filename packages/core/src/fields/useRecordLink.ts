import { useEav } from '../EavProvider';
import type { FieldLink } from '../kit';

/** Opens a record from the field that points at it. Its name says which one, when it is known. */
export function useRecordLink(
  entityName: string | undefined,
  id: string | null,
  record: object | undefined,
): FieldLink | undefined {
  const { model, navigation, texts } = useEav();
  if (!entityName || !id) return undefined;
  const entity = model.get(entityName);
  const name = (record as Record<string, unknown> | undefined)?.[model.primaryField(entity)];
  return {
    href: navigation.recordUrl(entity.logicalName, id),
    label: texts.fields.open(name ? String(name) : model.title(entity)),
    onNavigate: navigation.navigate,
  };
}
