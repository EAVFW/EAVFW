/**
 * An app in a frame, drawn from a manifest. `show` draws another manifest, and `choose` another
 * look. It says `shown` or `problem` when the frame has answered.
 */
export class LiveApp extends HTMLElement {
  private manifest: unknown = null;
  private kit = 'fluent';
  private isReady = false;

  connectedCallback(): void {
    this.manifest ??= JSON.parse(this.dataset.manifest ?? 'null');
    this.kit = this.dataset.kit ?? this.kit;
    window.addEventListener('message', this.listen);
    this.addEventListener('click', this.click);
    // The frame may have been ready before this script was.
    this.send();
  }

  disconnectedCallback(): void {
    window.removeEventListener('message', this.listen);
    this.removeEventListener('click', this.click);
  }

  show(manifest: unknown, address = this.dataset.address): void {
    this.dataset.address = address;
    this.manifest = manifest;
    this.send();
  }

  choose(kit: string): void {
    this.kit = kit;
    for (const button of this.querySelectorAll<HTMLElement>('[data-choose]')) {
      button.setAttribute('aria-pressed', String(button.dataset.choose === kit));
    }
    this.send();
  }

  private readonly click = ({ target }: Event) => {
    const button = (target as HTMLElement).closest<HTMLElement>('[data-choose]');
    if (button?.dataset.choose) this.choose(button.dataset.choose);
  };

  private get frame(): Window | null | undefined {
    return this.querySelector('iframe')?.contentWindow;
  }

  private send(): void {
    const { manifest, kit } = this;
    if (!manifest) return;
    const { address } = this.dataset;
    this.frame?.postMessage({ type: 'eavfw:show', manifest, kit, address }, window.location.origin);
  }

  private readonly listen = ({ source, origin, data }: MessageEvent) => {
    if (origin !== window.location.origin || source !== this.frame) return;
    if (data?.type === 'eavfw:ready' && !this.isReady) {
      this.isReady = true;
      this.send();
    }
    if (data?.type === 'eavfw:shown') this.tell('');
    if (data?.type === 'eavfw:error') this.tell(data.message);
  };

  private tell(problem: string): void {
    const place = this.querySelector('.problem');
    if (place) place.textContent = problem;
    this.dispatchEvent(new CustomEvent(problem ? 'problem' : 'shown', { detail: problem }));
  }
}

if (!customElements.get('live-app')) customElements.define('live-app', LiveApp);
