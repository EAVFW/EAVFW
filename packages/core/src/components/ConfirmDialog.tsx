import type { ComponentType } from 'react';

import { notBuilt } from '../notBuilt';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: ComponentType<ConfirmDialogProps> = notBuilt('ConfirmDialog');
