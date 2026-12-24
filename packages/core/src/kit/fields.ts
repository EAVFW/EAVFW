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
  value: T | null;
  onChange: (value: T | null) => void;
}

export interface MultilineFieldProps extends FieldProps<string> {
  rows: number;
}

/** The value is the text as typed. Core reads and checks it. */
export interface NumberFieldProps extends FieldProps<string> {
  /** Only a hint for the keyboard on a phone. */
  integer: boolean;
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
 */
export interface LookupFieldProps extends FieldProps<string> {
  selectedLabel: string;
  options: LookupOption[];
  isLoading: boolean;
  isOpen: boolean;
  /** Closing this way, as Escape does, changes nothing. */
  onOpenChange: (isOpen: boolean) => void;
  /** Focus went elsewhere while the list was open. Core closes it and decides what is kept. */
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
