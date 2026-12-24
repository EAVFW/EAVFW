import { getReason } from '../data/getReason';
import { builtInFunctions } from './functions';
import { lazyFunctions } from './functions/logic';
import { toText } from './functions/text';
import { isExpression, parseExpression } from './parse';
import type { ExpressionNode } from './parse';
import type { ExpressionScope } from './types';

type CallNode = Extract<ExpressionNode, { kind: 'call' }>;

export type Evaluation = { ok: true; value: unknown } | { ok: false; reason: string };

/** The value of a setting in the manifest. What is not an expression is its own value. */
export function evaluate(setting: unknown, scope: ExpressionScope): Evaluation {
  if (!isExpression(setting)) return { ok: true, value: setting };
  const node = parseExpression(setting);
  if (!node) return { ok: false, reason: 'This is not an expression' };
  try {
    return { ok: true, value: valueOf(node, scope) };
  } catch (error) {
    return { ok: false, reason: getReason(error) };
  }
}

/** For yes and no. The fallback is used when it is not set, or cannot be worked out. */
export function resolveFlag(setting: unknown, scope: ExpressionScope, fallback: boolean): boolean {
  const result = evaluate(setting, scope);
  return result.ok && typeof result.value === 'boolean' ? result.value : fallback;
}

/** For words. A text that cannot be worked out is shown as it is written. */
export function resolveText(text: string, scope: ExpressionScope): string {
  const result = evaluate(text, scope);
  return result.ok ? toText(result.value) : text;
}

/** A piece of a text: as it stands in the manifest, or what an expression in it gives. */
export interface TextPart {
  text: string;
  isResult: boolean;
}

/**
 * The pieces of a text, for who must know which of them the manifest has written.
 *
 * @param fillIn - Changes what is written inside an expression that is the whole text.
 */
export function readTextParts(
  text: string,
  scope: ExpressionScope,
  fillIn: (written: string) => string,
): TextPart[] {
  const asWritten = [{ text, isResult: false }];
  const node = isExpression(text) ? parseExpression(text) : null;
  if (!node) return asWritten;
  const parts = node.kind === 'template' ? node.parts : [changeWords(node, fillIn)];
  try {
    return parts.map((part) => ({
      text: toText(valueOf(part, scope)),
      isResult: part.kind !== 'value',
    }));
  } catch {
    return asWritten;
  }
}

function changeWords(node: ExpressionNode, change: (text: string) => string): ExpressionNode {
  if (node.kind === 'call') {
    return { ...node, args: node.args.map((argument) => changeWords(argument, change)) };
  }
  const isText = node.kind === 'value' && typeof node.value === 'string';
  return isText ? { kind: 'value', value: change(String(node.value)) } : node;
}

/** Whether it can be worked out at all, whatever the values are. */
export function canEvaluate(expression: string, functions: readonly string[]): boolean {
  const node = parseExpression(expression);
  return (
    node !== null &&
    namesIn(node).every(
      (name) =>
        functions.includes(name) || find(builtInFunctions, name) || find(lazyFunctions, name),
    )
  );
}

function valueOf(node: ExpressionNode, scope: ExpressionScope): unknown {
  switch (node.kind) {
    case 'value':
      return node.value;
    case 'template':
      return node.parts.map((part) => toText(valueOf(part, scope))).join('');
    case 'member':
      return pick(valueOf(node.target, scope), valueOf(node.key, scope), node.isOptional);
    case 'call':
      return call(node, scope);
  }
}

function call({ name, args }: CallNode, scope: ExpressionScope): unknown {
  const readers = args.map((argument) => () => valueOf(argument, scope));
  const appFunction = find(scope.functions, name);
  const runLazily = find(lazyFunctions, name);
  if (!appFunction && runLazily) return runLazily(readers);
  const run = appFunction ?? find(builtInFunctions, name);
  if (!run) throw new Error(`There is no function "${name}"`);
  return run(
    readers.map((read) => read()),
    scope,
  );
}

function pick(target: unknown, key: unknown, isOptional: boolean): unknown {
  if (typeof target === 'object' && target !== null && Object.hasOwn(target, String(key))) {
    return (target as Record<string, unknown>)[String(key)];
  }
  const isNothing = target === null || target === undefined;
  if (isOptional && (isNothing || typeof target === 'object')) return null;
  throw new Error(`There is no "${String(key)}"`);
}

const find = <T>(functions: Record<string, T>, name: string): T | undefined =>
  Object.hasOwn(functions, name) ? functions[name] : undefined;

function namesIn(node: ExpressionNode): string[] {
  switch (node.kind) {
    case 'value':
      return [];
    case 'template':
      return node.parts.flatMap(namesIn);
    case 'member':
      return [...namesIn(node.target), ...namesIn(node.key)];
    case 'call':
      return [node.name, ...node.args.flatMap(namesIn)];
  }
}
