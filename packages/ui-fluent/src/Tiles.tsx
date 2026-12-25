import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { followLink } from '@eavfw/core/kit';
import type { TilesProps } from '@eavfw/core/kit';

import { Icon } from './icons';
import { metrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  list: {
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${metrics.tileWidth}), 1fr))`,
    gap: metrics.stackGap,
    margin: metrics.cardMargin,
    padding: 0,
    listStyleType: 'none',
  },
  tile: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    padding: '24px 16px',
    color: tokens.colorNeutralForeground1,
    textAlign: 'center',
    textDecorationLine: 'none',
    overflowWrap: 'anywhere',
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
});

export function Tiles({ label, items, onNavigate }: TilesProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <ul aria-label={label} className={styles.list}>
      {items.map((tile) => (
        <li key={tile.key}>
          <a
            href={tile.href}
            className={mergeClasses(shared.card, styles.tile)}
            onClick={followLink(() => onNavigate(tile.href))}
          >
            <Icon name={tile.icon} />
            {tile.title}
          </a>
        </li>
      ))}
    </ul>
  );
}
