import { followLink } from '@eavfw/core/kit';
import type {
  ColumnsProps,
  HtmlContentProps,
  PageHeaderProps,
  PagerProps,
  PickerProps,
  SearchProps,
  SectionProps,
  StackProps,
  StepsProps,
  TabItem,
  TabsProps,
  TilesProps,
} from '@eavfw/core/kit';
import { Children, useId } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import { hiddenStyle, Icon } from './shared';

export function PageHeader({ title, subtitle, isTitleHidden, children }: PageHeaderProps) {
  return (
    <header data-region="header">
      <h1 style={isTitleHidden ? hiddenStyle : undefined}>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
      {children}
    </header>
  );
}

const tabName = (tab: TabItem) => [tab.title, tab.errorHint].filter(Boolean);

export function Tabs({ idBase, label, items, selectedKey, onSelect }: TabsProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')];
    const index = tabs.findIndex((tab) => tab === document.activeElement);
    tabs[(index + step + tabs.length) % tabs.length]?.focus();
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
          title={tab.disabledHint ?? undefined}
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

export function Section(props: SectionProps) {
  const { title, labelledBy, toolbar, fillsHeight, css, children } = props;
  const id = useId();
  return (
    <section
      data-region="section"
      aria-labelledby={title ? id : labelledBy}
      style={{ ...(fillsHeight && fillStyle), ...css }}
    >
      {title && <h2 id={id}>{title}</h2>}
      {toolbar}
      {children}
    </section>
  );
}

const fillStyle = { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } as const;

const justify = {
  start: 'flex-start',
  fill: 'flex-start',
  end: 'flex-end',
  between: 'space-between',
};

/** The last child takes the room that is left. */
const makeFillStyle = (children: ReactNode) => ({
  display: 'grid',
  gridTemplateColumns: [...Children.toArray(children).slice(1).fill('auto'), '1fr'].join(' '),
  alignItems: 'start',
});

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
          : { start: 'flex-start', fill: 'flex-start', end: 'flex-end', between: 'stretch' }[align],
        ...(isRow && align === 'fill' && makeFillStyle(children)),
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

export function Steps({ label, items, currentKey, onSelect, doneLabel, children }: StepsProps) {
  return (
    <>
      {' '}
      <ol aria-label={label}>
        {items.map((step) => (
          <li key={step.key}>
            <button
              type="button"
              aria-current={step.key === currentKey ? 'step' : undefined}
              disabled={step.isDisabled}
              onClick={() => onSelect(step.key)}
            >
              {step.title}
              {step.isDone && <span> {doneLabel}</span>}
            </button>
          </li>
        ))}
      </ol>
      {children}
    </>
  );
}

export function Tiles({ label, items, onNavigate }: TilesProps) {
  return (
    <ul aria-label={label}>
      {items.map((tile) => (
        <li key={tile.key}>
          <a href={tile.href} onClick={followLink(() => onNavigate(tile.href))}>
            <Icon name={tile.icon} />
            {tile.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function HtmlContent({ html }: HtmlContentProps) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
