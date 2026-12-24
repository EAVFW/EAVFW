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

/** The manifest writes a control as a name, or as an object with the name in `type`. */
export function getControlName(settings: Record<string, unknown>): string | null {
  const { control } = settings;
  const name = typeof control === 'object' ? (control as { type?: unknown } | null)?.type : control;
  return typeof name === 'string' && name ? name : null;
}
