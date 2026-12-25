import { useEav } from '../EavProvider';
import { useApps } from '../hooks/useApps';

/** The apps of the manifest, to choose between. */
export function AppPicker() {
  const { kit, texts, navigation } = useEav();
  const items = useApps().map((app) => ({ ...app, icon: 'entity' }));
  return <kit.Tiles label={texts.apps} items={items} onNavigate={navigation.navigate} />;
}
