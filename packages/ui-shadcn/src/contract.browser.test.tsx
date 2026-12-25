import { describeKit } from '@eavfw/kit-contract/describeKit';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

describeKit({ kit: shadcnKit, Root: KitRoot, narrowTable: 'scrolls' });
