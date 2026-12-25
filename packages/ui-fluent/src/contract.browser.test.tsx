import { referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';
import { describeKit } from '@eavfw/kit-contract/describeKit';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

describeKit({ kit: fluentKit, Root: TestRoot, narrowTable: { dropsBelow: 52 } });
