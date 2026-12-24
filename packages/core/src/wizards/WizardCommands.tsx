import { NO_VALUES } from '../data/objects';
import { useEav } from '../EavProvider';
import { useCommand } from '../hooks/useCommand';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { useWizard } from '../hooks/useWizard';
import { getWizardCommands } from '../model/wizardTriggers';
import type { TriggerPlace, WizardCommandModel } from '../model/wizardTriggers';

export interface WizardCommandsProps {
  entityName: string;
  place: TriggerPlace;
}

/** Puts a command in the command bar for each wizard that asks for one. */
export function WizardCommands({ entityName, place }: WizardCommandsProps) {
  const { model } = useEav();
  const scope = useExpressionScope(NO_VALUES);
  const commands = getWizardCommands(model, model.get(entityName), place, scope);
  return (
    <>
      {commands.map((command) => (
        <WizardCommand key={command.key} entityName={entityName} command={command} />
      ))}
    </>
  );
}

interface WizardCommandProps {
  entityName: string;
  command: WizardCommandModel;
}

function WizardCommand({ entityName, command }: WizardCommandProps) {
  const { open } = useWizard();
  const { key, label, icon, wizardName } = command;
  useCommand({ key, label, icon, onRun: () => open(entityName, wizardName) });
  return null;
}
