import { CHANGES, formatManifest } from '../examples/hero';
import { LiveApp } from './liveApp';

/** After the last key, before the app is drawn again. */
const PAUSE = 400;

/** Scrolls to the first row that is another one, and marks it. */
function showChange(text: HTMLTextAreaElement, earlier: string): void {
  const rows = text.value.split('\n');
  const old = earlier.split('\n');
  const row = rows.findIndex((line, index) => line !== old[index] && line !== `${old[index]},`);
  if (row < 0) return;
  const start = rows.slice(0, row).join('\n').length + 1;
  text.focus({ preventScroll: true });
  text.setSelectionRange(start, start + rows[row].length);
  text.scrollTop = (text.scrollHeight / rows.length) * Math.max(0, row - 4);
}

/** Draws the app beside the text again when the text is changed. */
class LiveEditor extends HTMLElement {
  private timer = 0;

  connectedCallback(): void {
    const text = this.querySelector('textarea');
    const app = this.querySelector<LiveApp>('live-app');
    const problem = this.querySelector('.problem');
    if (!text || !app) return;
    const draw = (address?: string) => {
      try {
        app.show(JSON.parse(text.value), address);
      } catch (error) {
        if (problem) problem.textContent = `Not JSON yet: ${(error as Error).message}`;
      }
    };
    text.addEventListener('input', () => {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => draw(), PAUSE);
    });
    for (const { label, address, apply } of CHANGES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        try {
          const manifest = JSON.parse(text.value);
          apply(manifest);
          const earlier = text.value;
          text.value = formatManifest(manifest);
          showChange(text, earlier);
          button.disabled = true;
          draw(address);
        } catch {
          if (problem) problem.textContent = 'Mend the manifest first, then try the change again.';
        }
      });
      this.querySelector('.changes')?.append(button);
    }
  }
}

if (!customElements.get('live-editor')) customElements.define('live-editor', LiveEditor);
