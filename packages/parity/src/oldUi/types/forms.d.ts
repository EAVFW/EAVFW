interface FormActions {
  onChange: (
    change: (values: Record<string, unknown>, context: { autoSave?: boolean }) => void,
  ) => void;
}

/** What the scenarios use of `@eavfw/forms`. */
export function useEAVForm<T>(
  select: (state: { formValues: Record<string, unknown> }) => T,
): [T, FormActions];
