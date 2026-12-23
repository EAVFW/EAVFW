import type { ComponentType } from 'react';

import type { RelatedModel } from '../model/types';
import { notBuilt } from '../notBuilt';

export interface RelatedListProps {
  related: RelatedModel;
  recordId: string;
}

/** Records that point back at this one, with their own commands and selection. */
export const RelatedList: ComponentType<RelatedListProps> = notBuilt('RelatedList');
