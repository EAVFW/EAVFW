import { evaluate, resolveText } from '../expressions';
import type { ExpressionScope } from '../expressions';
import { entriesOf } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { getMessage } from '../model/errorMessages';
import type { FieldModel } from '../model/types';

/**
 * What `validation` on the attribute says about the value, without stopping a save. A rule that
 * cannot be worked out says nothing.
 */
export function findWarnings(
  { attribute }: FieldModel,
  model: EntityModel,
  scope: ExpressionScope,
): string[] {
  return entriesOf(attribute.validation)
    .filter(([, rule]) => rule.type === 'warning')
    .filter(([, { isValid }]) => {
      const result = evaluate(isValid, scope);
      return result.ok && result.value === false;
    })
    .map(([, { message, messageCode, messageArgs }]) =>
      resolveText(
        getMessage(model, {
          code: messageCode as string | undefined,
          text: message as string | undefined,
          args: messageArgs as unknown[] | undefined,
        }),
        scope,
      ),
    );
}
