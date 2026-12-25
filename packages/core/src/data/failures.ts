import type { EntityModel } from '../model/EntityModel';
import { getTexts } from '../texts';
import type { FailureTexts } from '../words/failureWords';
import { readReasons } from './serverErrors';

/** The answer was not a success. */
export class AnswerError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

/** For the user to read. What the server answered itself is never shown. */
export function describeStatus(words: FailureTexts, status: number): string {
  if (status === 401) return words.signedOut;
  if (status === 403) return words.noAccess;
  if (status === 404) return words.notFound;
  return status >= 500 ? words.broken : words.refused;
}

/** @param error - Whatever was thrown while the server was asked. */
export function describeFailure(words: FailureTexts, error: unknown): string {
  const { status } = Object(error) as { status?: unknown };
  if (typeof status === 'number') return describeStatus(words, status);
  return error instanceof SyntaxError ? words.broken : words.noAnswer;
}

export const getFailureTexts = (model: EntityModel): FailureTexts =>
  getTexts(model.locale, 'app').failures;

/** The errors in an answer in words, or what its status means when it has none. */
export const describeAnswer = (model: EntityModel, status: number, body: unknown): string =>
  readReasons(model, body).join(', ') || describeStatus(getFailureTexts(model), status);
