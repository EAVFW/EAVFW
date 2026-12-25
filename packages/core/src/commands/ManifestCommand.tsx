import { getReason } from '../data/getReason';
import type { RegisteredCommandProps } from '../extensions';
import { useEav } from '../EavProvider';
import { useCommand } from '../hooks/useCommand';
import { getAttribute, useCurrentRecord } from '../hooks/useCurrentRecord';
import { useMessages } from '../hooks/useMessages';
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
      return (
        <ActionsCommand name={name} settings={settings} icon={icon} actions={command.actions} />
      );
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
  const { model, texts } = useEav();
  const record = useCurrentRecord();
  const { show } = useMessages();
  const label = getCommandLabel(name, settings, model.locale);
  const run = async ({ type, data }: FormAction): Promise<boolean> => {
    if (!record) return false;
    if (type === 'SaveForm') return (await record.save()).ok;
    try {
      // All of them first, so the form is not left half filled in.
      const entity = model.get(record.entityName);
      Object.keys(data).forEach((attribute) => getAttribute(model, entity, attribute));
      Object.entries(data).forEach(([attribute, value]) => record.setValue(attribute, value));
      return true;
    } catch (error) {
      const title = texts.workflow.failed(label);
      show({ key: `command:${name}`, intent: 'error', title, text: getReason(error) });
      return false;
    }
  };
  useCommand({
    key: name,
    label,
    title: localize(settings, 'title', model.locale),
    icon,
    isDisabled: !record,
    onRun: () => void runActions(actions, run),
  });
  return null;
}
