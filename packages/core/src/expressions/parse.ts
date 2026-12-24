export type ExpressionNode =
  | { kind: 'value'; value: unknown }
  | { kind: 'call'; name: string; args: ExpressionNode[] }
  | { kind: 'member'; target: ExpressionNode; key: ExpressionNode; isOptional: boolean }
  /** Text with values in it. Always gives text. */
  | { kind: 'template'; parts: ExpressionNode[] };

const WHOLE = /^@[a-z][a-z0-9]*\(/i;

/**
 * The only test of whether a text in the manifest is an expression. The name of a control, such as
 * `@eavfw/SomeControl`, and an email address are not.
 */
export const isExpression = (value: unknown): value is string =>
  typeof value === 'string' && (WHOLE.test(value) || /(^|[^@])(@@)*@\{/.test(value));

/** Null when the text does not follow the language. */
export function parseExpression(text: string): ExpressionNode | null {
  const reader = createReader(text);
  if (!WHOLE.test(text)) return readTemplate(reader);
  reader.skip('@');
  const node = readCall(reader);
  return node && reader.isAtEnd() ? node : null;
}

interface Reader {
  isAtEnd: () => boolean;
  /** Moves past the text when it is what comes next. */
  skip: (expected: string) => boolean;
  /** Moves past what the pattern finds here. It must be sticky. */
  read: (pattern: RegExp) => string | null;
}

function createReader(text: string): Reader {
  let position = 0;
  return {
    isAtEnd: () => position === text.length,
    skip: (expected) => {
      if (!text.startsWith(expected, position)) return false;
      position += expected.length;
      return true;
    },
    read: (pattern) => {
      pattern.lastIndex = position;
      const found = pattern.exec(text);
      if (!found) return null;
      position = pattern.lastIndex;
      return found[0];
    },
  };
}

function readTemplate(reader: Reader): ExpressionNode | null {
  const parts: ExpressionNode[] = [];
  while (!reader.isAtEnd()) {
    if (reader.skip('@{')) {
      const call = readCall(reader);
      if (!call || !reader.skip('}')) return null;
      parts.push(call);
    } else {
      const text = reader.skip('@@') ? '@' : reader.read(/@|[^@]+/y);
      parts.push({ kind: 'value', value: text });
    }
  }
  return { kind: 'template', parts };
}

/** `name(a, b)` and what is picked out of its result. */
function readCall(reader: Reader): ExpressionNode | null {
  const name = reader.read(/[a-z][a-z0-9]*/iy);
  if (!name || !reader.skip('(')) return null;
  const args: ExpressionNode[] = [];
  reader.read(/\s+/y);
  while (!reader.skip(')')) {
    if (args.length > 0 && !reader.skip(',')) return null;
    const argument = readArgument(reader);
    if (!argument) return null;
    args.push(argument);
  }
  return readMembers(reader, { kind: 'call', name, args });
}

function readArgument(reader: Reader): ExpressionNode | null {
  reader.read(/\s+/y);
  const node = readLiteral(reader) ?? readCall(reader);
  reader.read(/\s+/y);
  return node;
}

const WORDS: Record<string, unknown> = { true: true, false: false, null: null };

function readLiteral(reader: Reader): ExpressionNode | null {
  const quoted = reader.read(/'(?:[^']|'')*'/y);
  if (quoted) return { kind: 'value', value: quoted.slice(1, -1).replaceAll("''", "'") };
  const number = reader.read(/[-+]?\d+(\.\d+)?/y);
  if (number) return { kind: 'value', value: Number(number) };
  const word = reader.read(/(true|false|null)\b(?!\()/y);
  return word ? { kind: 'value', value: WORDS[word] } : null;
}

function readMembers(reader: Reader, target: ExpressionNode): ExpressionNode | null {
  const isOptional = reader.read(/\?(?=[.[])/y) !== null;
  if (reader.skip('.')) {
    const name = reader.read(/[^[\]{}()@,.?\s]+/y);
    if (!name) return null;
    const key: ExpressionNode = { kind: 'value', value: name };
    return readMembers(reader, { kind: 'member', target, key, isOptional });
  }
  if (!reader.skip('[')) return target;
  const key = readArgument(reader);
  if (!key || !reader.skip(']')) return null;
  return readMembers(reader, { kind: 'member', target, key, isOptional });
}
