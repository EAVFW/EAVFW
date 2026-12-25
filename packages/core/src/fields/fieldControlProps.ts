import type { RecordFormState } from '../data/useRecordForm';
import type { FieldProps } from '../kit';
import type { FieldModel } from '../model/types';

/** What the control of one kind of field gets. */
export interface FieldControlProps<T> {
  field: FieldModel;
  state: RecordFormState;
  /** What every field of a kit needs: name, value, errors and so on. */
  shared: FieldProps<T>;
}
