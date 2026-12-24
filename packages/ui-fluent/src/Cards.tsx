import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { followLink } from '@eavfw/core/kit';
import type { CardItem, CardsProps } from '@eavfw/core/kit';

import { Loading } from './feedback';
import { metrics } from './metrics';
import { IsInToolbarContext, useSharedStyles } from './shared';

const useStyles = makeStyles({
  list: { margin: 0, padding: 0, listStyleType: 'none' },
  card: { margin: metrics.cardMargin, overflowWrap: 'anywhere' },
  title: {
    color: metrics.linkColour,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'none',
  },
  subtitle: { color: tokens.colorNeutralForeground2 },
  lines: { margin: '8px 0 0' },
  line: { display: 'flex', gap: '8px' },
  label: { flex: '0 0 40%', color: tokens.colorNeutralForeground2 },
  content: { flex: '1 1 0', minWidth: 0, margin: 0 },
});

export function Cards(props: CardsProps) {
  const styles = useStyles();
  return (
    <div>
      {props.isLoading && <Loading label={props.loadingLabel} shape="inline" />}
      {!props.isLoading && props.items.length === 0 && <p>{props.emptyText}</p>}
      <ul aria-label={props.label} className={styles.list}>
        {props.items.map((card) => (
          <Card key={card.id} card={card} onNavigate={props.onNavigate} />
        ))}
      </ul>
      {props.pager}
    </div>
  );
}

interface CardProps extends Pick<CardsProps, 'onNavigate'> {
  card: CardItem;
}

function Card({ card, onNavigate }: CardProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <li className={mergeClasses(shared.card, styles.card)}>
      <a
        href={card.href}
        className={styles.title}
        onClick={followLink(() => onNavigate(card.href))}
      >
        {card.title}
      </a>
      {card.subtitle && <div className={styles.subtitle}>{card.subtitle}</div>}
      <dl className={styles.lines}>
        {card.lines.map((line) => (
          <div key={line.key} className={styles.line}>
            <dt className={styles.label}>{line.label}:</dt>
            <dd className={styles.content}>{line.content}</dd>
          </div>
        ))}
      </dl>
      <IsInToolbarContext.Provider value>{card.commands}</IsInToolbarContext.Provider>
    </li>
  );
}
