import { followLink } from '@eavfw/core/kit';
import type { TilesProps } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';
import { Icon } from './icons';

export function Tiles({ label, items, onNavigate }: TilesProps) {
  return (
    <ul
      aria-label={label}
      className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-4 p-0"
    >
      {items.map((tile) => (
        <li key={tile.key} className="min-w-0">
          <a
            href={tile.href}
            onClick={followLink(() => onNavigate(tile.href))}
            className={cn(
              'flex h-full flex-col items-center gap-3 break-words rounded-lg border border-border bg-card p-6 text-center text-sm font-medium text-foreground no-underline hover:bg-accent',
              focusRing,
            )}
          >
            <Icon name={tile.icon} className="h-6 w-6" />
            <span className="w-full min-w-0">{tile.title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
