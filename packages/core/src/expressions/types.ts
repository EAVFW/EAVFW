import type { Values } from '../data/values';

/** What an expression can read. */
export interface ExpressionScope {
  /** Of the form, as they are now. By logical name. */
  values: Values;
  /** The record of a row or a card. The form's own when left out. */
  record?: Values;
  user: { name: string; roles: string[] } | null;
  /** The app's own functions. They win over the built-in ones. */
  functions: ExpressionFunctions;
}

/** Throw an error when it cannot be worked out. */
export type ExpressionFunction = (args: readonly unknown[], scope: ExpressionScope) => unknown;

/** By the name used in the manifest, without the `@`. */
export type ExpressionFunctions = Record<string, ExpressionFunction>;
