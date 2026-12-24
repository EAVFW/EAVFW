import type { HtmlContentProps } from '@eavfw/core/kit';

export function HtmlContent({ html }: HtmlContentProps) {
  return (
    <div
      className="min-w-0 space-y-2 break-words text-sm [&_a]:text-primary"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
