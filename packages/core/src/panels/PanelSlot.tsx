import { Missing } from '../components/Missing';
import { Registered } from '../components/Registered';
import { useEav } from '../EavProvider';
import type { PanelProps } from '../extensions';

/** The panel the app has registered under the name, or a message that there is none. */
export function PanelSlot(props: PanelProps) {
  const { extensions } = useEav();
  const Panel = extensions.panels?.[props.name];
  if (!Panel) return <Missing name={props.name} label={props.name} />;
  return (
    <Registered>
      <Panel {...props} />
    </Registered>
  );
}
