/** What went wrong, for the user to read. */
export const getReason = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
