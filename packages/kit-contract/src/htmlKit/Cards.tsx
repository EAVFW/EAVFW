import { followLink } from '@eavfw/core/kit';
import type { CardsProps } from '@eavfw/core/kit';

export function Cards(props: CardsProps) {
  const { items, isLoading, onNavigate } = props;
  return (
    <div>
      {isLoading && <div role="status">{props.loadingLabel}</div>}
      {!isLoading && items.length === 0 && <p>{props.emptyText}</p>}
      <ul aria-label={props.label}>
        {items.map((card) => (
          <li key={card.id}>
            <a href={card.href} onClick={followLink(() => onNavigate(card.href))}>
              {card.title}
            </a>
            {card.subtitle && <div>{card.subtitle}</div>}
            <dl>
              {card.lines.map((line) => (
                <div key={line.key}>
                  <dt>{line.label}:</dt>
                  <dd>{line.content}</dd>
                </div>
              ))}
            </dl>
            {card.commands}
          </li>
        ))}
      </ul>
      {props.pager}
    </div>
  );
}
