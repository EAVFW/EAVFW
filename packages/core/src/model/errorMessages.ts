import { getTexts } from '../texts';
import type { EntityModel } from './EntityModel';

export interface CodedMessage {
  code?: string;
  /** Used when the manifest has no words for the code. */
  text?: string;
  args?: unknown[];
}

const format = (template: string, args: unknown[] = []): string =>
  template.replace(/\{(\d+)\}/g, (match, index) => String(args[Number(index)] ?? match));

/** The words of the manifest's `errorMessages` in the language of the app. */
export function getMessage(model: EntityModel, { code, text, args }: CodedMessage): string {
  const messages = (model.manifest as unknown as Record<string, unknown>).errorMessages as
    | Record<string, Record<string, string>>
    | undefined;
  const template = code ? messages?.[model.locale]?.[code] : undefined;
  if (template) return format(template, args);
  return text || code || getTexts(model.locale, 'app').failures.unknown;
}
