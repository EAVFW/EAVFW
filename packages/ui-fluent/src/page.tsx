import { useContext, useId } from 'react';
import {
  makeStyles,
  mergeClasses,
  Tab,
  TabList,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import { ErrorCircle20Filled } from '@fluentui/react-icons';
import type {
  ColumnsProps,
  PageHeaderProps,
  SectionProps,
  StackProps,
  TabItem,
  TabsProps,
} from '@eavfw/core/kit';

import { metrics } from './metrics';
import { IsInStepsContext, IsInToolbarContext, useSharedStyles } from './shared';

const STACKED = `@media (max-width: ${metrics.stackColumnsUpTo})`;

const useStyles = makeStyles({
  header: { flex: 'none', margin: metrics.cardMargin },
  title: {
    margin: 0,
    fontSize: metrics.titleSize,
    lineHeight: metrics.headerLineHeight,
    fontWeight: tokens.fontWeightBold,
    overflowWrap: 'anywhere',
  },
  subtitle: {
    margin: 0,
    fontSize: metrics.subtitleSize,
    lineHeight: metrics.headerLineHeight,
    fontWeight: tokens.fontWeightBold,
    overflowWrap: 'anywhere',
  },
  tabs: { flexWrap: 'wrap' },
  tab: { maxWidth: '100%', overflowWrap: 'anywhere' },
  /** Looks disabled, but can be reached to hear why. */
  lockedTab: {
    cursor: 'not-allowed',
    '& .fui-Tab__content': { color: tokens.colorNeutralForegroundDisabled },
    ':hover .fui-Tab__content': { color: tokens.colorNeutralForegroundDisabled },
    ':active .fui-Tab__content': { color: tokens.colorNeutralForegroundDisabled },
    ':hover::before': { backgroundColor: tokens.colorTransparentStroke },
    ':active::before': { backgroundColor: tokens.colorTransparentStroke },
  },
  lockedLine: {
    '::after': { backgroundColor: tokens.colorNeutralForegroundDisabled },
    ':hover::after': { backgroundColor: tokens.colorNeutralForegroundDisabled },
    ':active::after': { backgroundColor: tokens.colorNeutralForegroundDisabled },
  },
  errorIcon: { color: tokens.colorPaletteRedForeground3 },

  columns: {
    flexGrow: 1,
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    [STACKED]: { gridAutoFlow: 'row' },
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    '& > :last-child': { flexGrow: 1 },
    // Taken from the column itself, so the first one is wider by this much.
    ':not(:first-child)': { marginLeft: metrics.columnIndent, [STACKED]: { marginLeft: 0 } },
  },

  plainSection: { minWidth: 0 },
  section: { margin: metrics.cardMargin, minWidth: 0 },
  fills: {
    flex: '1 1 0',
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    // The edge of the card is below the window, so that its content ends at the bottom.
    marginBottom: `calc(-1 * ${metrics.cardMargin})`,
  },
  sectionTitle: {
    ...typographyStyles.subtitle2,
    margin: '4px 0 12px',
    overflowWrap: 'anywhere',
  },

  stack: { display: 'flex', gap: metrics.stackGap },
  stackRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  stackColumn: { flexDirection: 'column' },
});

const useAlignStyles = makeStyles({
  rowstart: { justifyContent: 'flex-start' },
  rowend: { justifyContent: 'flex-end' },
  rowbetween: { justifyContent: 'space-between' },
  rowfill: {
    alignItems: 'flex-start',
    '& > :last-child': { flex: `1 1 ${metrics.pickerWidth}`, minWidth: 0 },
  },
  columnstart: { alignItems: 'flex-start' },
  columnend: { alignItems: 'flex-end' },
  columnbetween: { alignItems: 'stretch' },
  columnfill: { alignItems: 'flex-start' },
});

export function PageHeader({ title, subtitle, isTitleHidden, children }: PageHeaderProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const isEmpty = isTitleHidden && !subtitle && !children;
  // A new record has no name yet; its entity is then the title and keeps the size it has below one.
  const titleClass = subtitle ? styles.title : styles.subtitle;
  return (
    <header
      data-region="header"
      className={isEmpty ? shared.hidden : mergeClasses(shared.card, styles.header)}
    >
      <h1 className={isTitleHidden ? shared.hidden : titleClass}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {children}
    </header>
  );
}

export function Tabs({ idBase, label, items, selectedKey, onSelect }: TabsProps) {
  const styles = useStyles();
  const select = (key: unknown) => {
    const tab = items.find((item) => item.key === key);
    if (tab && tab.key !== selectedKey && tab.disabledHint === null) onSelect(tab.key);
  };
  return (
    <TabList
      aria-label={label}
      selectedValue={selectedKey}
      className={styles.tabs}
      onTabSelect={(_, { value }) => select(value)}
    >
      {items.map((tab) => (
        <Tab
          key={tab.key}
          id={`${idBase}-tab-${tab.key}`}
          value={tab.key}
          aria-disabled={tab.disabledHint !== null}
          title={tab.disabledHint ?? undefined}
          aria-controls={tab.key === selectedKey ? `${idBase}-panel` : undefined}
          className={mergeClasses(
            styles.tab,
            tab.disabledHint !== null && styles.lockedTab,
            tab.disabledHint !== null && tab.key === selectedKey && styles.lockedLine,
          )}
          icon={tab.errorHint ? <TabError hint={tab.errorHint} /> : undefined}
        >
          {tab.title}
        </Tab>
      ))}
    </TabList>
  );
}

function TabError({ hint }: { hint: NonNullable<TabItem['errorHint']> }) {
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <span title={hint}>
      <ErrorCircle20Filled className={styles.errorIcon} aria-hidden />
      <span className={shared.hidden}>{hint}</span>
    </span>
  );
}

export function Columns({ columns }: ColumnsProps) {
  const styles = useStyles();
  return (
    <div className={styles.columns}>
      {columns.map((column) => (
        <div key={column.key} className={styles.column}>
          {column.content}
        </div>
      ))}
    </div>
  );
}

export function Section({ title, labelledBy, toolbar, fillsHeight, css, children }: SectionProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const titleId = useId();
  const card = mergeClasses(shared.card, styles.section, fillsHeight && styles.fills);
  return (
    <section
      data-region="section"
      aria-labelledby={title ? titleId : labelledBy}
      className={useContext(IsInStepsContext) ? styles.plainSection : card}
      style={css}
    >
      {title && (
        <h2 id={titleId} className={styles.sectionTitle}>
          {title}
        </h2>
      )}
      <IsInToolbarContext.Provider value>{toolbar}</IsInToolbarContext.Provider>
      <IsInStepsContext.Provider value={false}>{children}</IsInStepsContext.Provider>
    </section>
  );
}

export function Stack({ direction, align, children }: StackProps) {
  const styles = useStyles();
  const alignStyles = useAlignStyles();
  return (
    <div
      className={mergeClasses(
        styles.stack,
        direction === 'row' ? styles.stackRow : styles.stackColumn,
        alignStyles[`${direction}${align}`],
      )}
    >
      {children}
    </div>
  );
}
