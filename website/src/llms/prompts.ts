const files: Record<string, string> = import.meta.glob('../../../.claude/skills/eavfw/prompts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
  // Without it, folders that begin with a dot are left out.
  exhaustive: true,
});

export interface AgentPrompt {
  title: string;
  text: string;
}

/** A prompt from the skill. Its id is the name of the file. */
export function findPrompt(id: string): AgentPrompt {
  const file = files[`../../../.claude/skills/eavfw/prompts/${id}.md`];
  if (!file) throw new Error(`There is no prompt ${id} in .claude/skills/eavfw/prompts`);
  const [, head, text] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(file) ?? [];
  const title = /^title:\s*(.+)$/m.exec(head ?? '')?.[1];
  if (!title || !text?.trim()) throw new Error(`The prompt ${id} has no title or no text`);
  return { title, text: text.trim() };
}
