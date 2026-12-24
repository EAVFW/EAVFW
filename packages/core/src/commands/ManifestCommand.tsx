import type { RegisteredCommandProps } from '../extensions';
import { useEav } from '../EavProvider';
import { useCommand } from '../hooks/useCommand';
import { useCurrentRecord } from '../hooks/useCurrentRecord';
import { localize } from '../model/EntityModel';
import { getCommandLabel, readManifestCommand, runActions } from '../model/manifestCommand';
import type { FormAction } from '../model/manifestCommand';
import type { Settings } from '../model/types';
import { WorkflowCommand } from './WorkflowCommand';

/** A command the app has no code for. The manifest says what it does. */
export function ManifestCommand({ name, settings }: RegisteredCommandProps) {
  const { model } = useEav();
  const command = readManifestCommand(settings);
  switch (command?.kind) {
    case 'actions':
      return <ActionsCommand name={name} settings={settings} actions={command.actions} />;
    case 'workflow':
      return (
        <WorkflowCommand
          name={name}
          label={getCommandLabel(name, settings, model.locale)}
          title={localize(settings, 'title', model.locale)}
          icon={getIcon(settings)}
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
  actions: FormAction[];
}

/** Fills in the form and saves it. */
function ActionsCommand({ name, settings, actions }: ActionsCommandProps) {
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
    icon: getIcon(settings),
    isDisabled: !record,
    onRun: () => void runActions(actions, run),
  });
  return null;
}

const getIcon = ({ iconProps }: Settings): string | undefined =>
  (iconProps as { iconName?: string } | undefined)?.iconName;
