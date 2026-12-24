import { evaluate, isExpression, resolveFlag, resolveText } from '../expressions';
import type { ExpressionScope } from '../expressions';
import type { FieldModel, FormModel, TabModel } from '../model/types';

/** The form as it is for these values: what is hidden is left out, and words are worked out. */
export const applyRules = (form: FormModel, scope: ExpressionScope): FormModel => ({
  ...form,
  tabs: form.tabs.filter((tab) => isShown(tab, scope)).map((tab) => applyToTab(tab, scope)),
});

const isShown = ({ settings }: { settings: FieldModel['settings'] }, scope: ExpressionScope) =>
  resolveFlag(settings.visible, scope, true);

const applyToTab = (tab: TabModel, scope: ExpressionScope): TabModel => ({
  ...tab,
  title: resolveText(tab.title, scope),
  columns: tab.columns.map((column) => ({
    ...column,
    sections: column.sections
      .filter((section) => isShown(section, scope))
      .map((section) => ({
        ...section,
        title: section.title && resolveText(section.title, scope),
        fields: section.fields
          .filter((field) => isShown(field, scope))
          .map((field) => applyToField(field, scope)),
      })),
  })),
});

/** What is not an expression has been read when the form was built. */
function applyToField(field: FieldModel, scope: ExpressionScope): FieldModel {
  const { required, readonly, disabled, label } = field.settings;
  const isOn = (setting: unknown) => isExpression(setting) && resolveFlag(setting, scope, false);
  return {
    ...field,
    label: resolveLabel(label, scope) ?? field.label,
    required: field.required || isOn(required),
    readOnly: field.readOnly || isOn(readonly) || isOn(disabled),
  };
}

function resolveLabel(label: unknown, scope: ExpressionScope): string | null {
  if (!isExpression(label)) return null;
  const result = evaluate(label, scope);
  return result.ok && typeof result.value === 'string' ? result.value : null;
}
