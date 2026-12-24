import { useEav } from '../EavProvider';

/** A gap must be visible: a silently missing field looks like missing data. */
export function Missing({ name, label }: { name: string; label: string }) {
  const { kit, texts } = useEav();
  return (
    <kit.Message intent="warning" title={label} close={null}>
      {texts.missingControl(name)}
    </kit.Message>
  );
}
