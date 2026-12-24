const FIELDS = 'input:not([type="hidden"]), textarea, select, [role="combobox"], [role="textbox"]';

/** Where someone starts in a dialog, when there is something to fill in. */
export const findFirstField = (dialog: HTMLElement): HTMLElement | undefined =>
  [...dialog.querySelectorAll<HTMLElement>(FIELDS)].find(
    (field) => !field.matches(':disabled, [readonly]'),
  );
