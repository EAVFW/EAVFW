interface ShowOptions {
  /** Where to go in the app. It stays where it is without one. */
  address?: string;
  kit?: string;
  /** Begins with new records. */
  isNew?: boolean;
}

const getTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/**
 * An app in a frame, drawn from a manifest, in the colours of the page. `show` draws another
 * manifest, and `choose` another look. It says `shown` or `problem` when the frame has answered.
 */
export class LiveApp extends HTMLElement {
  kit = 'fluent';
  private manifest: unknown = null;
  /** Sent until the frame has shown something, since it may not be ready for the first ones. */
  private address?: string;
  private isReady = false;
  private readonly themes = new MutationObserver(() =>
    this.post({ type: 'eavfw:theme', theme: getTheme() }),
  );

  connectedCallback(): void {
    this.manifest ??= JSON.parse(this.dataset.manifest ?? 'null');
    this.address ??= this.dataset.address;
    this.kit = this.dataset.kit ?? this.kit;
    window.addEventListener('message', this.listen);
    this.addEventListener('click', this.click);
    this.themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    // The frame may have been ready before this script was.
    this.send();
  }

  disconnectedCallback(): void {
    window.removeEventListener('message', this.listen);
    this.removeEventListener('click', this.click);
    this.themes.disconnect();
  }

  show(manifest: unknown, { address, kit, isNew }: ShowOptions = {}): void {
    this.manifest = manifest;
    this.address = address ?? this.address;
    if (kit) this.mark(kit);
    this.send(isNew);
  }

  choose(kit: string): void {
    this.mark(kit);
    this.send();
  }

  private mark(kit: string): void {
    this.kit = kit;
    for (const button of this.querySelectorAll<HTMLElement>('[data-choose]')) {
      button.setAttribute('aria-pressed', String(button.dataset.choose === kit));
    }
  }

  private readonly click = ({ target }: Event) => {
    const button = (target as HTMLElement).closest<HTMLElement>('[data-choose]');
    if (button?.dataset.choose) this.choose(button.dataset.choose);
  };

  private get frame(): Window | null | undefined {
    return this.querySelector('iframe')?.contentWindow;
  }

  private post(message: object): void {
    this.frame?.postMessage(message, window.location.origin);
  }

  private send(isNew = false): void {
    const { manifest, kit, address } = this;
    if (!manifest) return;
    this.post({ type: 'eavfw:show', manifest, kit, address, isNew, theme: getTheme() });
  }

  private readonly listen = ({ source, origin, data }: MessageEvent) => {
    if (origin !== window.location.origin || source !== this.frame) return;
    if (data?.type === 'eavfw:ready' && !this.isReady) {
      this.isReady = true;
      this.send();
    }
    if (data?.type === 'eavfw:shown') {
      this.address = undefined;
      this.tell('');
    }
    if (data?.type === 'eavfw:error') this.tell(data.message);
  };

  private tell(problem: string): void {
    const place = this.querySelector('.problem');
    if (place) place.textContent = problem;
    this.dispatchEvent(new CustomEvent(problem ? 'problem' : 'shown', { detail: problem }));
  }
}

if (!customElements.get('live-app')) customElements.define('live-app', LiveApp);
