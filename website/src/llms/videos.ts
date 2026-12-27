const files: Record<string, string> = import.meta.glob('../assets/videos/*.vtt', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** What the voice in a video says, from its subtitles, with a paragraph for each scene. */
export function findTranscript(id: string): string[] {
  const file = files[`../assets/videos/${id}.vtt`];
  if (!file) throw new Error(`There are no subtitles ${id}.vtt in src/assets/videos`);
  const paragraphs: string[] = [];
  for (const block of file
    .trim()
    .split(/\r?\n\r?\n/)
    .slice(1)) {
    const lines = block.split(/\r?\n/).filter((line) => !line.includes('-->'));
    if (lines[0] === 'NOTE scene') paragraphs.push('');
    else paragraphs[paragraphs.length - 1] = `${paragraphs.at(-1)} ${lines.join(' ')}`.trim();
  }
  return paragraphs;
}
