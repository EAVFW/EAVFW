import type { ExpressionFunctions } from '../types';
import { logicFunctions } from './logic';
import { mathFunctions } from './math';
import { recordFunctions } from './record';
import { textFunctions } from './text';

export const builtInFunctions: ExpressionFunctions = {
  ...logicFunctions,
  ...mathFunctions,
  ...textFunctions,
  ...recordFunctions,
};
