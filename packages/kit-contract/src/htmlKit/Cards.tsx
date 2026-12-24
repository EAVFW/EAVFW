import { followLink } from '@eavfw/core/kit';
import type { CardsProps } from '@eavfw/core/kit';

import { CommandBar } from './CommandBar';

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
            <dl>
              {card.lines.map((line) => (
                <div key={line.key}>
                  <dt>{line.label}</dt>
                  <dd>{line.content}</dd>
                </div>
              ))}
            </dl>
            {card.commands.length > 0 && (
              <CommandBar
                label={card.commandsLabel}
                back={null}
                commands={card.commands}
                texts={props.texts}
              />
            )}
          </li>
        ))}
      </ul>
      {props.pager}
    </div>
  );
}
