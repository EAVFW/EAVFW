import type { EavUser } from '../EavProvider';

/**
 * Turns the answer of `/.auth/me` into the user for `<EavProvider>`. A claim is a text, or a list
 * when there are several of it. Gives null when the answer names nobody.
 *
 * @example
 * ```ts
 * const response = await fetch('/.auth/me', { credentials: 'include' });
 * const user = response.ok ? readUser(await response.json()) : null;
 * ```
 */
export function readUser(answer: unknown): EavUser | null {
  const claims = Object(answer) as Record<string, unknown>;
  const read = (name: string): string[] =>
    [claims[name]].flat().filter((value): value is string => typeof value === 'string' && !!value);
  const [id] = read('sub');
  const [name = ''] = read('name');
  const [fullName] = read('fullname');
  const [email = null] = read('email');
  return id || name || email ? { id, name, fullName, email, roles: read('role') } : null;
}
