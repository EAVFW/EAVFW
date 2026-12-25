import type { ExpressionFunctions } from '../types';
import { encodingFunctions } from './encoding';
import { listFunctions } from './lists';
import { logicFunctions } from './logic';
import { mathFunctions } from './math';
import { recordFunctions } from './record';
import { textFunctions } from './text';

export const builtInFunctions: ExpressionFunctions = {
  ...logicFunctions,
  ...mathFunctions,
  ...textFunctions,
  ...listFunctions,
  ...encodingFunctions,
  ...recordFunctions,
};
