import type { ExpressionFunctions } from '../types';

/** What the app knows: the record and the day. */
export const recordFunctions: ExpressionFunctions = {
  /** One value of the record by logical name, or all of them. */
  formvalue: ([name], { values }) => (name === undefined ? values : (values[String(name)] ?? null)),
  /** All of them as they are now, with what is not saved yet. */
  record: (_, { values }) => values,
  year: () => String(new Date().getFullYear()),
};
