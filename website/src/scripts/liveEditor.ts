import { CHANGES, formatManifest, HERO_ADDRESS, heroManifest } from '../examples/hero';
import type { Change } from '../examples/hero';
import { LiveApp } from './liveApp';

/** After the last key, before the app is drawn again. */
const PAUSE = 400;
/** Rows above the one that is scrolled to. */
const ABOVE = 4;
/** Here the app is below the text. The same as in LiveEditor.astro. */
const NARROW = '(max-width: 60rem)';

/** The first row that writes the key, and how many rows belong to it. */
function findRows(rows: string[], key: string): { from: number; count: number } | null {
  const from = rows.findIndex((row) => row.trimStart().startsWith(`"${key}":`));
  if (from < 0) return null;
  if (!/[{[]$/.test(rows[from])) return { from, count: 1 };
  const indent = rows[from].search(/\S/);
  const end = rows.findIndex((row, index) => index > from && row.search(/\S/) === indent);
  return { from, count: end - from + 1 };
}

/** Marks what a change has written, and scrolls to it. */
function markChange(text: HTMLTextAreaElement, key: string): void {
  const rows = text.value.split('\n');
  const { from, count } = findRows(rows, key) ?? { from: 0, count: 0 };
  text.style.setProperty('--from', String(from));
  text.style.setProperty('--count', String(count));
  text.scrollTop = (text.scrollHeight / rows.length) * Math.max(0, from - ABOVE);
  text.scrollLeft = 0;
}

/** Draws the app beside the text again when the text is changed. */
class LiveEditor extends HTMLElement {
  private timer = 0;
  private text!: HTMLTextAreaElement;
  private app!: LiveApp;

  connectedCallback(): void {
    const text = this.querySelector('textarea');
    const app = this.querySelector<LiveApp>('live-app');
    if (!text || !app) return;
    this.text = text;
    this.app = app;
    app.addEventListener('shown', () => this.say('.mistake', ''));
    app.addEventListener('problem', (event) => {
      this.explain((event as CustomEvent<string>).detail);
    });
    text.addEventListener('input', () => {
      text.style.removeProperty('--count');
      this.say('.effect', '');
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        const manifest = this.read();
        if (manifest !== undefined) app.show(manifest);
      }, PAUSE);
    });
    for (const change of CHANGES) this.addButton(change.label, () => this.make(change));
    this.addButton('Start over', () => this.startOver()).className = 'over';
  }

  private addButton(label: string, press: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      window.clearTimeout(this.timer);
      press();
    });
    this.querySelector('.changes')?.append(button);
    return button;
  }

  private say(place: '.mistake' | '.effect', message: string): void {
    const line = this.querySelector(place);
    if (line) line.textContent = message;
  }

  private explain(problem: string): void {
    this.say('.effect', '');
    this.say('.mistake', `The app shows the last manifest that worked. ${problem}`);
  }

  /** What is written, or `undefined` when it is not JSON. */
  private read(): unknown {
    try {
      return JSON.parse(this.text.value);
    } catch (error) {
      this.explain(`Not JSON yet: ${(error as Error).message}`);
      return undefined;
    }
  }

  private make({ apply, key, address, effect, effectOnBoard }: Change): void {
    const manifest = this.read();
    if (manifest === undefined) return;
    try {
      apply(manifest as Parameters<typeof apply>[0]);
    } catch {
      this.say('.effect', '');
      this.say(
        '.mistake',
        'This change needs the entity Deal with its Company. Start over to get them.',
      );
      return;
    }
    this.text.value = formatManifest(manifest);
    markChange(this.text, key);
    const isBoard = this.app.kit === 'own';
    const mustLeave = isBoard && !effectOnBoard;
    this.app.show(manifest, { address, kit: mustLeave ? 'shadcn' : undefined });
    const seen = isBoard && effectOnBoard ? effectOnBoard : effect;
    this.say(
      '.effect',
      mustLeave
        ? `${seen} The app changed to shadcn/ui, because the board does not show it.`
        : seen,
    );
    this.showApp();
  }

  private startOver(): void {
    this.text.value = heroManifest;
    this.text.style.removeProperty('--count');
    this.text.scrollTo(0, 0);
    this.app.show(JSON.parse(heroManifest), { address: HERO_ADDRESS, isNew: true });
    this.say('.mistake', '');
    this.say('.effect', 'The first manifest is back, with new records.');
    this.showApp();
  }

  private showApp(): void {
    if (!window.matchMedia(NARROW).matches) return;
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.app.scrollIntoView({ block: 'nearest', behavior: isCalm ? 'auto' : 'smooth' });
  }
}

if (!customElements.get('live-editor')) customElements.define('live-editor', LiveEditor);
