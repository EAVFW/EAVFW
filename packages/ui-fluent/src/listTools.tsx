import { useContext, useId } from 'react';
import {
  Button,
  Dropdown,
  Input,
  Label,
  makeStyles,
  mergeClasses,
  Option,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import {
  ChevronDoubleLeft20Regular,
  ChevronLeft20Regular,
  ChevronRight20Regular,
  Search20Regular,
} from '@fluentui/react-icons';
import type { FluentIcon } from '@fluentui/react-icons';
import type { PagerProps, PickerProps, SearchProps } from '@eavfw/core/kit';

import { metrics } from './metrics';
import { IsInToolbarContext, useSharedStyles } from './shared';

const useStyles = makeStyles({
  picker: { display: 'flex', flexDirection: 'column', gap: metrics.labelGap, minWidth: 0 },
  inToolbar: { width: metrics.pickerWidth, maxWidth: '100%', margin: metrics.pickerMargin },
  dropdown: { minWidth: 0, width: '100%' },
  search: { width: metrics.pickerWidth, maxWidth: '100%', margin: '5px 0' },
  pager: {
    ...typographyStyles.body1,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pages: { display: 'flex', alignItems: 'center' },
  page: { color: tokens.colorBrandForeground1 },
});

export function Picker({ label, isLabelHidden, options, selectedKey, onSelect }: PickerProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const labelId = useId();
  const isInToolbar = useContext(IsInToolbarContext);
  const selected = options.find((option) => option.key === selectedKey);
  return (
    <div className={mergeClasses(styles.picker, isInToolbar && styles.inToolbar)}>
      {!isLabelHidden && <Label id={labelId}>{label}</Label>}
      <Dropdown
        clearButton={null}
        className={styles.dropdown}
        aria-label={isLabelHidden ? label : undefined}
        aria-labelledby={isLabelHidden ? undefined : labelId}
        button={{
          title: selected?.label,
          children: <span className={shared.cutText}>{selected?.label}</span>,
        }}
        value={selected?.label ?? ''}
        selectedOptions={[selectedKey]}
        onOptionSelect={(_, { optionValue }) => {
          if (optionValue !== undefined && optionValue !== selectedKey) onSelect(optionValue);
        }}
      >
        {options.map((option) => (
          <Option key={option.key} value={option.key}>
            {option.label}
          </Option>
        ))}
      </Dropdown>
    </div>
  );
}

export function Search({ label, value, onChange }: SearchProps) {
  const styles = useStyles();
  return (
    <Input
      type="search"
      className={styles.search}
      aria-label={label}
      contentBefore={<Search20Regular aria-hidden />}
      value={value}
      onChange={(_, data) => onChange(data.value)}
    />
  );
}

export function Pager({ summary, current, onFirst, onPrevious, onNext, texts }: PagerProps) {
  const styles = useStyles();
  return (
    <div className={styles.pager}>
      <span>{summary}</span>
      <div className={styles.pages}>
        <PageButton label={texts.first} onClick={onFirst} Picture={ChevronDoubleLeft20Regular} />
        <PageButton label={texts.previous} onClick={onPrevious} Picture={ChevronLeft20Regular} />
        <span>{current}</span>
        <PageButton label={texts.next} onClick={onNext} Picture={ChevronRight20Regular} />
      </div>
    </div>
  );
}

interface PageButtonProps {
  label: string;
  onClick: (() => void) | null;
  Picture: FluentIcon;
}

function PageButton({ label, onClick, Picture }: PageButtonProps) {
  const styles = useStyles();
  return (
    <Button
      appearance="subtle"
      aria-label={label}
      title={label}
      disabled={!onClick}
      icon={<Picture className={onClick ? styles.page : undefined} />}
      onClick={onClick ?? undefined}
    />
  );
}
