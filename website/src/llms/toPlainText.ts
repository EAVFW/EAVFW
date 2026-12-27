import { findPrompt } from './prompts';
import { cutSample, findSample } from './samples';
import { findTranscript } from './videos';

const TAGS = /<\/?(?:Steps|Tabs|TabItem|FileTree|Aside|Picture)(?:\s[^>]*)?>/g;

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)'|{'([^']*)'}|{"([^"]*)"}|{\`([^\`]*)\`})`)
    .exec(tag)
    ?.slice(1)
    .find((value) => value !== undefined)
    ?.replaceAll('\\n', '\n');

const fence = (language: string, text: string, title: string): string =>
  `\`\`\`${language} title="${title}"\n${text.trimEnd()}\n\`\`\``;

/** The code a `<Sample>` shows. */
function writeSample(tag: string): string {
  const file = attribute(tag, 'file') ?? '';
  const part = { from: attribute(tag, 'from'), before: attribute(tag, 'before') };
  return fence(file.split('.').pop() ?? '', cutSample(file, part), file);
}

/** The text a `<Prompt>` shows, and what the reader should see afterwards. */
function writePrompt(tag: string, result = ''): string {
  const { title, text } = findPrompt(attribute(tag, 'id') ?? '');
  const after = result.trim() && `\n\n**What you should see.** ${result.trim()}`;
  return `${fence('text', text, `Ask your agent: ${title}`)}${after}`;
}

/** What the voice in a `<Video>` says. */
function writeVideo(tag: string): string {
  const text = findTranscript(attribute(tag, 'id') ?? '').join('\n\n');
  return `Video: ${attribute(tag, 'title')}. What it says:\n\n${text}`;
}

/** A page as Markdown: samples and the manifests of live apps are written out, a picture or a video is its text. */
export function toPlainText(mdx: string): string {
  const imports = new Map(
    [...mdx.matchAll(/^import (\w+) from '([^']+\.json)';$/gm)].map(([, name, path]) => [
      name,
      path.split('/').pop() ?? '',
    ]),
  );
  return mdx
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part) => {
      if (part.startsWith('```')) return part;
      return part
        .replace(/^import .*;$\n?/gm, '')
        .replace(/<Prompt\s[^>]*\/>/g, (tag) => writePrompt(tag))
        .replace(/(<Prompt\s[^>]*>)([\s\S]*?)<\/Prompt>/g, (_, tag, result) =>
          writePrompt(tag, result),
        )
        .replace(/<Sample\s[\s\S]*?\/>/g, writeSample)
        .replace(/<Video\s[\s\S]*?\/>/g, writeVideo)
        .replace(/<LiveApp\s[\s\S]*?\/>/g, (tag) => {
          const file = imports.get(/manifest=\{(\w+)\}/.exec(tag)?.[1] ?? '');
          return file
            ? fence('json', findSample(file), `manifest.json: ${attribute(tag, 'title')}`)
            : '';
        })
        .replace(/\{\/\*[\s\S]*?\*\/\}\n?/g, '')
        .replace(/<Picture\s[\s\S]*?>/g, (tag) => `Picture: ${attribute(tag, 'alt')}`)
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(TAGS, '');
    })
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
