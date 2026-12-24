import type { Settings } from './types';

/** The manifest writes a control as a name, or as an object with the name in `type`. */
export function getControlName(settings: Settings): string | null {
  const { control } = settings;
  const name = typeof control === 'object' ? (control as { type?: unknown } | null)?.type : control;
  return typeof name === 'string' && name ? name : null;
}
