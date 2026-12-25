import type { ExpressionFunctions } from '../types';

/** What the app knows: the form, the record and the day. */
export const recordFunctions: ExpressionFunctions = {
  /** One value of the form by logical name, or all of them. */
  formvalue: ([name], { values }) => (name === undefined ? values : (values[String(name)] ?? null)),
  record: (_, { record, values }) => record ?? values,
  year: () => String(new Date().getFullYear()),
};
