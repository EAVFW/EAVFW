import { useEav } from '../EavProvider';
import { getViews } from '../model/listModel';

export interface ViewPickerProps {
  entityName: string;
  viewName: string | null;
}

/** Each view has its own address. Nothing to choose between with a single view. */
export function ViewPicker({ entityName, viewName }: ViewPickerProps) {
  const { kit, model, user, texts, navigation } = useEav();
  const views = getViews(model.get(entityName), user);
  if (views.length < 2) return null;
  return (
    <kit.Picker
      label={texts.view}
      isLabelHidden
      options={views.map(({ key, title }) => ({ key, label: title }))}
      selectedKey={viewName ?? ''}
      onSelect={(key) => navigation.navigate(navigation.listUrl(entityName, key))}
    />
  );
}
