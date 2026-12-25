import type { FieldLink } from '../kit';
import type { TextFormat } from '../model/types';
import type { FieldTexts } from '../words/fieldWords';

const EMAIL = /^[^\s@]+@[^\s@]+$/;
const DIGITS = /^\+?[\d\s().-]{3,}$/;

/** Only addresses of web pages. `example.test/a` is one too. */
function toPageUrl(text: string): string | null {
  const address = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  if (/\s/.test(text) || !URL.canParse(address)) return null;
  const { protocol, hostname, href } = new URL(address);
  return ['http:', 'https:'].includes(protocol) && hostname.includes('.') ? href : null;
}

/**
 * What can be done with the text in a field: write to it, call it or open it.
 *
 * @example
 * getTextLink('email', 'shop@example.test', texts.fields)?.href; // 'mailto:shop@example.test'
 */
export function getTextLink(
  format: TextFormat | undefined,
  value: unknown,
  words: FieldTexts,
): FieldLink | undefined {
  const text = typeof value === 'string' ? value.trim() : '';
  if (format === 'email' && EMAIL.test(text)) {
    return { href: `mailto:${text}`, label: words.writeTo(text) };
  }
  if (format === 'tel' && DIGITS.test(text)) {
    return { href: `tel:${text.replace(/[^\d+]/g, '')}`, label: words.call(text) };
  }
  const href = format === 'url' ? toPageUrl(text) : null;
  return href ? { href, label: words.open(text) } : undefined;
}
