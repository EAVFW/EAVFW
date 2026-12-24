import type { RegisteredCommandProps } from '../extensions';
import { useEav } from '../EavProvider';
import { useCommand } from '../hooks/useCommand';
import { useCurrentRecord } from '../hooks/useCurrentRecord';
import type { IconDrawing, IconName } from '../kit';
import { localize } from '../model/EntityModel';
import {
  getCommandLabel,
  getIconName,
  readManifestCommand,
  runActions,
} from '../model/manifestCommand';
import type { FormAction } from '../model/manifestCommand';
import type { Settings } from '../model/types';
import { WorkflowCommand } from './WorkflowCommand';

export interface ManifestCommandProps extends RegisteredCommandProps {
  /** In place of the one the settings name. */
  icon?: IconDrawing;
}

/** A command the app has no code for. The manifest says what it does. */
export function ManifestCommand({ name, settings, ...props }: ManifestCommandProps) {
  const { model } = useEav();
  const command = readManifestCommand(settings);
  const icon = props.icon ?? getIconName(settings);
  switch (command?.kind) {
    case 'actions':
      return <ActionsCommand {...{ name, settings, icon }} actions={command.actions} />;
    case 'workflow':
      return (
        <WorkflowCommand
          name={name}
          label={getCommandLabel(name, settings, model.locale)}
          title={localize(settings, 'title', model.locale)}
          icon={icon}
          workflow={command.workflow}
        />
      );
    default:
      return null;
  }
}

interface ActionsCommandProps {
  name: string;
  settings: Settings;
  icon: IconName | IconDrawing | undefined;
  actions: FormAction[];
}

/** Fills in the form and saves it. */
function ActionsCommand({ name, settings, icon, actions }: ActionsCommandProps) {
  const { model } = useEav();
  const record = useCurrentRecord();
  const run = async ({ type, data }: FormAction): Promise<boolean> => {
    if (type === 'SaveForm') return !!(await record?.save())?.ok;
    for (const [attribute, value] of Object.entries(data)) record?.setValue(attribute, value);
    return true;
  };
  useCommand({
    key: name,
    label: getCommandLabel(name, settings, model.locale),
    title: localize(settings, 'title', model.locale),
    icon,
    isDisabled: !record,
    onRun: () => void runActions(actions, run),
  });
  return null;
}
