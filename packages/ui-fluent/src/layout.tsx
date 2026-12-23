import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Button as FluentButton,
  Caption1,
  Link,
  makeStyles,
  mergeClasses,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  SearchBox,
  Spinner,
  Subtitle2,
  Tab,
  Table as FluentTable,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TabList,
  Title2,
  tokens,
} from '@fluentui/react-components';
import type {
  ButtonProps,
  MessageProps,
  PagerProps,
  ShellProps,
  TableProps,
  TabsProps,
} from '@eavfw/core/kit';
import { isPlainClick } from '@eavfw/core/kit';

const useStyles = makeStyles({
  shell: {
    display: 'grid',
    gridTemplateColumns: '240px minmax(0, 1fr)',
    minHeight: '100vh',
    backgroundColor: tokens.colorNeutralBackground2,
    '@media (max-width: 760px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'auto 1fr',
    },
  },
  main: { minWidth: 0 },
  nav: {
    padding: '20px 12px',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    '@media (max-width: 760px)': { maxHeight: '180px', overflowY: 'auto' },
  },
  brand: { display: 'block', padding: '0 10px 16px' },
  group: { display: 'block', padding: '12px 10px 4px', color: tokens.colorNeutralForeground3 },
  navLink: {
    display: 'block',
    padding: '7px 10px',
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: 'none',
    ':hover': { backgroundColor: tokens.colorNeutralBackground3Hover },
  },
  current: {
    backgroundColor: tokens.colorNeutralBackground3Selected,
    fontWeight: tokens.fontWeightSemibold,
  },
  page: { padding: '24px 32px', '@media (max-width: 760px)': { padding: '16px' } },
  pageHeader: { display: 'flex', alignItems: 'end', gap: '16px', marginBottom: '20px' },
  grow: { flexGrow: 1, minWidth: 0 },
  eyebrow: { display: 'block', color: tokens.colorNeutralForeground3 },
  stack: { display: 'flex', flexDirection: 'column', gap: '16px' },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    maxWidth: '640px',
    padding: '20px',
    marginBottom: '16px',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
  },
  columns: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '16px',
  },
  tableWrap: {
    overflowX: 'auto',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
  },
  table: { minWidth: '640px' },
  cell: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  number: { textAlign: 'right' },
  row: { cursor: 'pointer' },
  empty: { padding: '32px', textAlign: 'center', color: tokens.colorNeutralForeground3 },
  pager: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '12px',
    paddingTop: '12px',
  },
  hidden: { display: 'none' },
});

export function Shell({ brand, groups, menuLabel, onNavigate, children }: ShellProps) {
  const styles = useStyles();
  return (
    <div className={styles.shell}>
      <nav className={styles.nav} aria-label={menuLabel}>
        <Subtitle2 className={styles.brand}>{brand}</Subtitle2>
        {groups.map((group) => (
          <div key={group.title}>
            <Caption1 className={styles.group}>{group.title}</Caption1>
            {group.items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={mergeClasses(styles.navLink, item.isCurrent && styles.current)}
                aria-current={item.isCurrent ? 'page' : undefined}
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  onNavigate(item.href);
                }}
              >
                {item.title}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <main className={styles.main}>{children}</main>
    </div>
  );
}

export function Page(props: {
  title: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.grow}>
          {props.eyebrow && <Caption1 className={styles.eyebrow}>{props.eyebrow}</Caption1>}
          <Title2 as="h1">{props.title}</Title2>
        </div>
        {props.actions}
      </header>
      <div className={styles.stack}>{props.children}</div>
    </div>
  );
}

export function Tabs({ items, label }: TabsProps) {
  const styles = useStyles();
  const [selected, setSelected] = useState(items[0]?.key);
  return (
    <div className={styles.stack}>
      <TabList
        aria-label={label}
        selectedValue={selected}
        onTabSelect={(_, data) => setSelected(String(data.value))}
      >
        {items.map((item) => (
          <Tab key={item.key} value={item.key} id={`tab-${item.key}`}>
            {item.title}
            {item.hasErrors && ' (!)'}
          </Tab>
        ))}
      </TabList>
      {items.map((item) => (
        <div
          key={item.key}
          role="tabpanel"
          aria-labelledby={`tab-${item.key}`}
          className={item.key === selected ? undefined : styles.hidden}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

export function Columns({ children }: { children: ReactNode }) {
  return <div className={useStyles().columns}>{children}</div>;
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={useStyles().section}>
      {title && <Subtitle2 as="h2">{title}</Subtitle2>}
      {children}
    </section>
  );
}

export function Button({ intent = 'secondary', busy, children, ...props }: ButtonProps) {
  return (
    <FluentButton
      {...props}
      appearance={intent === 'primary' ? 'primary' : 'secondary'}
      icon={busy ? <Spinner size="tiny" /> : undefined}
    >
      {children}
    </FluentButton>
  );
}

export function Message({ intent, title, children }: MessageProps) {
  return (
    <MessageBar intent={intent}>
      <MessageBarBody>
        <MessageBarTitle>{title}</MessageBarTitle>
        {children}
      </MessageBarBody>
    </MessageBar>
  );
}

export function Loading({ label }: { label: string }) {
  return <Spinner label={label} />;
}

export function Search(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <SearchBox
      aria-label={props.label}
      placeholder={props.label}
      value={props.value}
      onChange={(_, data) => props.onChange(data.value)}
    />
  );
}

export function Table(props: TableProps) {
  const { columns, rows, sort, onSort, onOpen, isLoading, emptyText, label } = props;
  const styles = useStyles();
  return (
    <div className={styles.tableWrap} aria-busy={isLoading}>
      <FluentTable aria-label={label} className={styles.table} sortable>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHeaderCell
                key={column.key}
                sortDirection={
                  sort?.key === column.key
                    ? sort.descending
                      ? 'descending'
                      : 'ascending'
                    : undefined
                }
                onClick={() => onSort(column.key)}
              >
                {column.label}
              </TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} className={styles.row} onClick={() => onOpen(row.id)}>
              {row.cells.map((cell, index) => (
                <TableCell
                  key={cell.key}
                  title={cell.content}
                  className={mergeClasses(styles.cell, columns[index].isNumeric && styles.number)}
                >
                  {cell.isLink ? (
                    <Link
                      href={row.href}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!isPlainClick(event)) return;
                        event.preventDefault();
                        onOpen(row.id);
                      }}
                    >
                      {cell.content}
                    </Link>
                  ) : (
                    cell.content
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </FluentTable>
      {isLoading && rows.length === 0 && <Spinner />}
      {!isLoading && rows.length === 0 && <div className={styles.empty}>{emptyText}</div>}
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage, texts }: PagerProps) {
  const styles = useStyles();
  const last = Math.min((page + 1) * pageSize, total);
  return (
    <div className={styles.pager}>
      <Caption1>
        {page * pageSize + 1}–{last} {texts.of} {total}
      </Caption1>
      <FluentButton size="small" disabled={page === 0} onClick={() => onPage(page - 1)}>
        {texts.previous}
      </FluentButton>
      <FluentButton size="small" disabled={last >= total} onClick={() => onPage(page + 1)}>
        {texts.next}
      </FluentButton>
    </div>
  );
}
