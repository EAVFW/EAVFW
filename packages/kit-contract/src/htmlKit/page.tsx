import type {
  ColumnsProps,
  PageHeaderProps,
  PagerProps,
  PickerProps,
  SearchProps,
  SectionProps,
  StackProps,
  TabItem,
  TabsProps,
} from '@eavfw/core/kit';
import { useId } from 'react';
import type { KeyboardEvent } from 'react';

import { hiddenStyle } from './shared';

export function PageHeader({ title, subtitle, isTitleHidden, children }: PageHeaderProps) {
  return (
    <header data-region="header">
      <h1 style={isTitleHidden ? hiddenStyle : undefined}>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
      {children}
    </header>
  );
}

const tabName = (tab: TabItem) => [tab.title, tab.errorHint, tab.disabledHint].filter(Boolean);

export function Tabs({ idBase, label, items, selectedKey, onSelect }: TabsProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const open = items.filter((tab) => !tab.disabledHint);
    const index = open.findIndex((tab) => tab.key === selectedKey);
    const next = open[(index + step + open.length) % open.length];
    if (!next) return;
    onSelect(next.key);
    document.getElementById(`${idBase}-tab-${next.key}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {items.map((tab) => (
        <button
          key={tab.key}
          id={`${idBase}-tab-${tab.key}`}
          type="button"
          role="tab"
          aria-selected={tab.key === selectedKey}
          aria-controls={tab.key === selectedKey ? `${idBase}-panel` : undefined}
          aria-disabled={tab.disabledHint !== null}
          tabIndex={tab.key === selectedKey ? 0 : -1}
          onClick={() => !tab.disabledHint && onSelect(tab.key)}
        >
          {tabName(tab).join(' - ')}
        </button>
      ))}
    </div>
  );
}

/** The last card fills the column. */
const columnStyle = `
  .eavfw-html-column { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column }
  .eavfw-html-column > :last-child { flex: 1 }
`;

export function Columns({ columns }: ColumnsProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      <style>{columnStyle}</style>
      {columns.map((column) => (
        <div key={column.key} className="eavfw-html-column">
          {column.content}
        </div>
      ))}
    </div>
  );
}

export function Section({ title, toolbar, fillsHeight, children }: SectionProps) {
  const id = useId();
  return (
    <section
      data-region="section"
      aria-labelledby={title ? id : undefined}
      style={fillsHeight ? fillStyle : undefined}
    >
      {title && <h2 id={id}>{title}</h2>}
      {toolbar}
      {children}
    </section>
  );
}

const fillStyle = { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } as const;

const justify = { start: 'flex-start', end: 'flex-end', between: 'space-between' };

export function Stack({ direction, align, children }: StackProps) {
  const isRow = direction === 'row';
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: direction,
        flexWrap: isRow ? 'wrap' : 'nowrap',
        gap: 8,
        justifyContent: isRow ? justify[align] : undefined,
        alignItems: isRow
          ? 'center'
          : { start: 'flex-start', end: 'flex-end', between: 'stretch' }[align],
      }}
    >
      {children}
    </div>
  );
}

export function Picker({ label, isLabelHidden, options, selectedKey, onSelect }: PickerProps) {
  return (
    <label>
      <span style={isLabelHidden ? hiddenStyle : undefined}>{label}</span>
      <select value={selectedKey} onChange={(event) => onSelect(event.target.value)}>
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Search({ label, value, onChange }: SearchProps) {
  return (
    <input
      type="search"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function Pager({ summary, current, onFirst, onPrevious, onNext, texts }: PagerProps) {
  const button = (label: string, onClick: (() => void) | null) => (
    <button type="button" aria-label={label} disabled={!onClick} onClick={onClick ?? undefined} />
  );
  return (
    <div>
      <span>{summary}</span>
      {button(texts.first, onFirst)}
      {button(texts.previous, onPrevious)}
      <span>{current}</span>
      {button(texts.next, onNext)}
    </div>
  );
}
