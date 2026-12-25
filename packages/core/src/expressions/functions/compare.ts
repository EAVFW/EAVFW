/** Numbers, texts and yes/no with their own kind. Nothing is less than something. */
export function compare(a: unknown, b: unknown): number {
  const [left, right] = [a ?? null, b ?? null];
  if (left === null || right === null) return Number(left !== null) - Number(right !== null);
  if (typeof left === 'string' && typeof right === 'string') return left.localeCompare(right);
  const areAlike = typeof left === typeof right;
  if (areAlike && (typeof left === 'number' || typeof left === 'boolean')) {
    return Number(left) - Number(right);
  }
  throw new Error('These two cannot be compared');
}

/** The same kind and the same value. A number never equals a text. */
export function isEqual(a: unknown, b: unknown): boolean {
  const [left, right] = [a ?? null, b ?? null];
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
    return left === right;
  }
  const [before, after] = [Object.entries(left), Object.entries(right)];
  return (
    Array.isArray(left) === Array.isArray(right) &&
    before.length === after.length &&
    before.every(([key, value]) => isEqual(value, (right as Record<string, unknown>)[key]))
  );
}
