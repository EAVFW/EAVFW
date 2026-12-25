import { ChevronLeft, ChevronRight, ChevronsLeft, Search as SearchIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PagerProps, PickerProps, SearchProps } from '@eavfw/core/kit';

import { cn, control } from './cn';
import { IconButton } from './ui/button';
import { Select } from './ui/select';

export function Picker({ label, isLabelHidden, options, selectedKey, onSelect }: PickerProps) {
  return (
    <label className="block min-w-0">
      <span className={isLabelHidden ? 'sr-only' : 'mb-1.5 block text-sm font-medium'}>
        {label}
      </span>
      <Select value={selectedKey} onChange={(event) => onSelect(event.target.value)}>
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  );
}

export function Search({ label, value, onChange }: SearchProps) {
  return (
    <div className="relative w-72 max-w-full">
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(control, 'pl-9')}
      />
    </div>
  );
}

/** The buttons are left out when everything is on one page. */
export function Pager({ summary, current, onFirst, onPrevious, onNext, texts }: PagerProps) {
  const button = (label: string, Drawing: LucideIcon, onClick: (() => void) | null) => (
    <IconButton label={label} disabled={!onClick} onClick={onClick ?? undefined}>
      <Drawing aria-hidden className="h-4 w-4" />
    </IconButton>
  );
  const hasPages = onFirst || onPrevious || onNext;
  return (
    <div className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-1 px-5 py-2 text-sm tabular-nums text-muted-foreground">
      <span>{summary}</span>
      {hasPages && (
        <div className="ml-auto flex items-center gap-x-1">
          {button(texts.first, ChevronsLeft, onFirst)}
          {button(texts.previous, ChevronLeft, onPrevious)}
          <span className="px-1 text-foreground">{current}</span>
          {button(texts.next, ChevronRight, onNext)}
        </div>
      )}
    </div>
  );
}
