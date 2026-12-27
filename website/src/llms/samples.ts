const files: Record<string, string> = import.meta.glob(
  [
    '../examples/**/*.{ts,tsx,css,json,cs}',
    '../../../examples/own-ui/*.{ts,tsx}',
    '../../../examples/ui-kits/*.{ts,tsx}',
    '../../../packages/playground/src/samples/*',
  ],
  { query: '?raw', import: 'default', eager: true },
);

export function findSample(file: string): string {
  const found = Object.entries(files).filter(([path]) => path.endsWith(`/${file}`));
  if (found.length !== 1) throw new Error(`${file}: ${found.length} samples have that name`);
  return found[0][1];
}

/** The part of a sample from one text and until another. */
export function cutSample(
  file: string,
  { from, before }: { from?: string; before?: string },
): string {
  const text = findSample(file);
  const start = from ? text.indexOf(from) : 0;
  const end = before ? text.indexOf(before, start) : text.length;
  if (start < 0 || end < 0) throw new Error(`${file}: the part from "${from}" is not there`);
  return text.slice(start, end).trimEnd();
}
