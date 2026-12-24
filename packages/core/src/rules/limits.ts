import { getTypeInfo } from '../model/EntityModel';
import { toNumberText } from '../model/numberText';
import type { FieldModel } from '../model/types';
import type { RuleTexts } from '../words/ruleWords';

/**
 * How long a text and how large a number may be. An empty value breaks no limit.
 *
 * @returns One text for each limit the value breaks.
 */
export function findBrokenLimits(
  field: FieldModel,
  value: unknown,
  words: RuleTexts,
  locale: string,
): string[] {
  const limits = getTypeInfo(field.attribute).props;
  const broken: string[] = [];
  const check = (limit: unknown, isKept: (limit: number) => boolean, say: Say) => {
    if (typeof limit === 'number' && !isKept(limit)) broken.push(say(limit));
  };
  const inLanguage =
    (say: (limit: string) => string): Say =>
    (limit) =>
      say(toNumberText(limit, locale));

  if (typeof value === 'string' && value !== '' && isText(field)) {
    const shortest = field.settings.minLength ?? limits.minLength;
    check(shortest, (limit) => value.length >= limit, words.tooShort);
    check(limits.maxLength, (limit) => value.length <= limit, words.tooLong);
  }
  if (typeof value === 'number' && isNumber(field)) {
    check(limits.minimum, (limit) => value >= limit, inLanguage(words.atLeast));
    check(limits.maximum, (limit) => value <= limit, inLanguage(words.atMost));
    check(limits.exclusiveMinimum, (limit) => value > limit, inLanguage(words.above));
    check(limits.exclusiveMaximum, (limit) => value < limit, inLanguage(words.below));
  }
  return broken;
}

type Say = (limit: number) => string;

const isText = ({ kind }: FieldModel): boolean => kind === 'text' || kind === 'multiline';

export const isNumber = ({ kind }: FieldModel): boolean => kind === 'integer' || kind === 'decimal';
