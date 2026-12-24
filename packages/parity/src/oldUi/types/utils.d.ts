/** What the scenarios use of `@eavfw/utils`. */
export function runWorkflow(
  workflow: string,
  trigger: string,
  values: Record<string, unknown>,
  options: {
    currentEntityCollectionSchemaName: string;
    currentRecordId: string;
    refreshInterval: number;
  },
): Promise<unknown>;
