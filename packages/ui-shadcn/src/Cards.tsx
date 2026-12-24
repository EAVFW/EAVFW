import { followLink } from '@eavfw/core/kit';
import type { CardItem, CardsProps } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';
import { CommandBar } from './CommandBar';
import { Loading } from './feedback';

export function Cards(props: CardsProps) {
  return (
    <div className="space-y-3">
      {props.isLoading && <Loading label={props.loadingLabel} shape="inline" />}
      {!props.isLoading && props.items.length === 0 && (
        <p className="m-0 text-sm text-muted-foreground">{props.emptyText}</p>
      )}
      <ul aria-label={props.label} className="m-0 list-none space-y-3 p-0">
        {props.items.map((card) => (
          <Card key={card.id} card={card} texts={props.texts} onNavigate={props.onNavigate} />
        ))}
      </ul>
      {props.pager}
    </div>
  );
}

interface CardProps extends Pick<CardsProps, 'texts' | 'onNavigate'> {
  card: CardItem;
}

function Card({ card, texts, onNavigate }: CardProps) {
  return (
    <li className="space-y-3 break-words rounded-lg border border-border bg-card p-4 text-sm">
      <a
        href={card.href}
        onClick={followLink(() => onNavigate(card.href))}
        className={cn('rounded-sm font-medium text-primary no-underline', focusRing)}
      >
        {card.title}
      </a>
      <dl className="m-0 space-y-1">
        {card.lines.map((line) => (
          <div key={line.key} className="flex gap-3">
            <dt className="w-2/5 shrink-0 text-muted-foreground">{line.label}</dt>
            <dd className="m-0 min-w-0 flex-1">{line.content}</dd>
          </div>
        ))}
      </dl>
      {card.commands.length > 0 && (
        <CommandBar label={card.commandsLabel} back={null} commands={card.commands} texts={texts} />
      )}
    </li>
  );
}
