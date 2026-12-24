import { useContext, useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import {
  Button,
  FluentProvider,
  makeStyles,
  mergeClasses,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import { ChevronLeft20Regular, ChevronRight20Regular } from '@fluentui/react-icons';
import { followLink, moveBetweenLinks } from '@eavfw/core/kit';
import type { NavigationItem, NavigationProps } from '@eavfw/core/kit';

import { Icon } from './icons';
import { Picker } from './listTools';
import { metrics } from './metrics';
import { ThemesContext, useSharedStyles } from './shared';

const useStyles = makeStyles({
  navigation: {
    boxSizing: 'border-box',
    flex: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: metrics.cardMargin,
    width: `calc(${metrics.navigationWidth} + 2 * ${metrics.cardMargin})`,
    padding: metrics.cardMargin,
  },
  strip: { width: `calc(${metrics.navigationStripWidth} + 2 * ${metrics.cardMargin})` },
  overlay: { position: 'absolute', insetBlock: 0, left: 0, maxWidth: '100%', zIndex: 2 },
  main: { flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', padding: 0 },
  logo: {
    flex: 'none',
    alignSelf: 'flex-start',
    margin: '5px 24px 5px 12px',
    maxWidth: 'calc(100% - 36px)',
  },
  list: { flex: '1 1 0', minHeight: 0, overflowY: 'auto', padding: '0 4px 0 10px' },
  heading: { ...typographyStyles.caption1Strong, margin: '8px 10px' },
  items: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '2px',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
  },
  item: {
    ...typographyStyles.body1,
    position: 'relative',
    display: 'flex',
    gap: '16px',
    padding: '10px 8px 10px 10px',
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorBrandForegroundLink,
    textDecorationLine: 'none',
    overflowWrap: 'anywhere',
    ':hover': { backgroundColor: metrics.navigationHover },
    '& svg': { flex: 'none' },
  },
  currentItem: {
    fontWeight: tokens.fontWeightSemibold,
    '::after': {
      content: '""',
      position: 'absolute',
      left: '-6px',
      top: '10px',
      width: '4px',
      height: '20px',
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorNeutralForeground2BrandSelected,
    },
    '& svg': { color: tokens.colorNeutralForeground2BrandSelected },
  },
  footer: {
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    minHeight: metrics.navigationFooterHeight,
    padding: 0,
  },
  areas: { flex: '1 1 0', minWidth: 0 },
  toggle: { flex: '1 1 0', minWidth: 0, maxWidth: 'none', padding: 0 },
  toggleBesideAreas: { flex: 'none' },
});

export function Navigation(props: NavigationProps) {
  const { size, label, areas, isOpen, onOpenChange, texts } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const { topBar } = useContext(ThemesContext);
  const isOverlay = size === 'narrow';
  if (isOverlay && !isOpen) return null;

  const closeOverlay = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented) onOpenChange(false);
  };
  return (
    <FluentProvider theme={topBar} className={shared.noBox}>
      <nav
        data-region="navigation"
        aria-label={label}
        className={mergeClasses(
          styles.navigation,
          !isOpen && styles.strip,
          isOverlay && styles.overlay,
        )}
        onKeyDown={isOverlay ? closeOverlay : undefined}
      >
        <div className={mergeClasses(shared.card, styles.main)}>
          {isOpen && <Content {...props} />}
        </div>
        <div className={mergeClasses(shared.card, styles.footer)}>
          {isOpen && areas && (
            <div className={styles.areas}>
              <Picker {...areas} />
            </div>
          )}
          <Button
            appearance="transparent"
            size="small"
            className={mergeClasses(
              styles.toggle,
              isOpen && areas !== null && styles.toggleBesideAreas,
            )}
            icon={isOpen ? <ChevronLeft20Regular /> : <ChevronRight20Regular />}
            aria-label={isOpen ? texts.collapse : texts.expand}
            aria-expanded={isOpen}
            onClick={() => onOpenChange(!isOpen)}
          />
        </div>
      </nav>
    </FluentProvider>
  );
}

function Content({ logo, groups, onNavigate }: NavigationProps) {
  const styles = useStyles();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <>
      {logo && <img src={logo.src} alt={logo.alt} className={styles.logo} />}
      <div ref={list} onKeyDown={moveBetweenLinks} className={styles.list}>
        {groups.map((group) => (
          <section key={group.key} aria-label={group.title}>
            <h2 className={styles.heading}>{group.title}</h2>
            <ul className={styles.items}>
              {group.items.map((item) => (
                <li key={item.key}>
                  <Item item={item} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

interface ItemProps {
  item: NavigationItem;
  onNavigate: NavigationProps['onNavigate'];
}

function Item({ item, onNavigate }: ItemProps) {
  const styles = useStyles();
  return (
    <a
      href={item.href}
      aria-current={item.isCurrent ? 'page' : undefined}
      className={mergeClasses(styles.item, item.isCurrent && styles.currentItem)}
      onClick={followLink(() => onNavigate(item.href))}
    >
      <Icon name={item.icon} filled={item.isCurrent} />
      {item.title}
    </a>
  );
}
