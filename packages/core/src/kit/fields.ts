import type { ReactNode } from 'react';

import type { ManifestCss } from './shared';

/** Beside the label, e.g. to write to the address in the field. */
export interface FieldLink {
  href: string;
  label: string;
  /** Leave out when it leaves the app. */
  onNavigate?: (href: string) => void;
}

export interface FieldProps<T> {
  /** Unique on the page. Belongs on the element that takes focus. */
  id: string;
  label: string;
  /** Keep the label for screen readers without drawing it. */
  isLabelHidden: boolean;
  /** Help behind an info button. */
  description: { text: string; buttonLabel: string } | null;
  /** Shown in an empty field, e.g. that the value is calculated on save. */
  placeholder: string | null;
  required: boolean;
  readOnly: boolean;
  errors: string[];
  /** Worth noticing, but the record can be saved. */
  warnings?: string[];
  link?: FieldLink;
  css?: ManifestCss;
  /** For the label and the control together, inside the outermost element. */
  bodyCss?: ManifestCss;
  /** Whether the user is in the field or in what it has opened. Reported by `focusProps`. */
  onFocusChange?: (hasFocus: boolean) => void;
  value: T | null;
  onChange: (value: T | null) => void;
}

/** A field of any type, for what does not depend on its value. */
export type AnyField = Omit<FieldProps<unknown>, 'value' | 'onChange'>;

export interface TextFieldProps extends FieldProps<string> {
  /** Chooses the keyboard on a phone. Core checks the text. */
  format?: 'text' | 'email' | 'tel' | 'url';
}

export interface MultilineFieldProps extends FieldProps<string> {
  rows: number;
  /** Every letter has the same width, and nothing is corrected. */
  isCode?: boolean;
}

/** The value is the text as typed. Core reads and checks it. */
export interface NumberFieldProps extends FieldProps<string> {
  /** Only a hint for the keyboard on a phone. */
  integer: boolean;
  /** Drawn after the number, e.g. `%`. */
  suffix?: string;
}

export interface ChoiceOption {
  value: number;
  label: string;
}

export interface ChoiceFieldProps extends FieldProps<number> {
  options: ChoiceOption[];
}

/** The value is `YYYY-MM-DD`, or an ISO date and time when `withTime` is set. */
export interface DateFieldProps extends FieldProps<string> {
  withTime: boolean;
  /** BCP 47, e.g. `da-DK`. Gives a kit the names of months and days through `Intl`. */
  culture: string;
  texts: {
    openCalendar: string;
    closeCalendar: string;
    today: string;
    previousMonth: string;
    nextMonth: string;
    previousYear: string;
    nextYear: string;
  };
}

export interface LookupOption {
  id: string;
  label: string;
}

/**
 * `value` is only an id to compare with. It may stand for a record that is not saved yet and is not
 * among the options, so show `selectedLabel` and never look the name up. Offer to clear it when not null.
 * `useLookupKeys` has all of the behaviour, so a kit only draws.
 */
export interface LookupFieldProps extends FieldProps<string> {
  selectedLabel: string;
  options: LookupOption[];
  isLoading: boolean;
  isOpen: boolean;
  /** Closing this way, as Escape does, changes nothing. */
  onOpenChange: (isOpen: boolean) => void;
  /**
   * Focus went elsewhere while the list was open, or Enter was pressed on an erased name. Core
   * closes the list and decides what is kept.
   */
  onLeave: () => void;
  /** What has been typed since the list opened. Null until then: show `selectedLabel`. */
  search: string | null;
  onSearch: (text: string) => void;
  onSelect: (option: LookupOption | null) => void;
  /** Null when the user cannot create a record from here. */
  onCreate: (() => void) | null;
  texts: {
    search: string;
    clear: string;
    empty: string;
    loading: string;
    choose: string;
    create: string;
  };
}

export interface ChoicesFieldProps extends FieldProps<number[]> {
  options: ChoiceOption[];
}

/** The value is `HH:MM` or `HH:MM:SS`. */
export interface TimeFieldProps extends FieldProps<string> {
  withSeconds: boolean;
}

export interface StoredFile {
  name: string;
  /** Null when it is not stored yet. */
  href: string | null;
}

/** `onChange(null)` takes the file away. */
export interface FileFieldProps extends FieldProps<StoredFile> {
  /** As in the `accept` of an input. Null for every kind. */
  accept: string | null;
  onPick: (file: File) => void;
  texts: { choose: string; remove: string };
}

/**
 * The label, help, warnings and errors of a field, around a control that is not the kit's own. The
 * control uses `controlProps`, or `aria-labelledby={`${id}-label`}` when it is not an input.
 */
export interface FieldFrameProps extends AnyField {
  children: ReactNode;
}
