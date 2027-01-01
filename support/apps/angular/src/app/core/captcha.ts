import { Component, ElementRef, OnDestroy, effect, input, output, viewChild } from '@angular/core';

type Provider = 'hcaptcha' | 'turnstile';

interface WidgetApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id?: string): void;
  remove?(id: string): void;
}

const SCRIPTS: Record<Provider, { src: string; global: string }> = {
  turnstile: { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', global: 'turnstile' },
  hcaptcha: { src: 'https://js.hcaptcha.com/1/api.js?render=explicit', global: 'hcaptcha' },
};

const loading = new Map<Provider, Promise<WidgetApi>>();

/** Charge une seule fois le script du fournisseur */
function load(provider: Provider): Promise<WidgetApi> {
  let p = loading.get(provider);
  if (!p) {
    const { src, global } = SCRIPTS[provider];
    p = new Promise<WidgetApi>((resolve, reject) => {
      const existing = (window as unknown as Record<string, WidgetApi | undefined>)[global];
      if (existing) return resolve(existing);
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => {
        const api = (window as unknown as Record<string, WidgetApi | undefined>)[global];
        api ? resolve(api) : reject(new Error(`${provider} non disponible`));
      };
      script.onerror = () => {
        loading.delete(provider);
        reject(new Error(`Impossible de charger ${provider}`));
      };
      document.head.appendChild(script);
    });
    loading.set(provider, p);
  }
  return p;
}

/**
 * Widget CAPTCHA (Turnstile ou hCaptcha) : émet le jeton à passer en
 * captchaToken. Un jeton ne sert qu'une fois : appeler reset() après chaque
 * envoi.
 */
@Component({
  selector: 'app-captcha',
  template: `<div #host></div>`,
  styles: `
    :host {
      display: block;
      min-height: 65px;
    }
  `,
})
export class CaptchaComponent implements OnDestroy {
  readonly provider = input.required<Provider>();
  readonly siteKey = input.required<string>();
  readonly token = output<string | null>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private api: WidgetApi | null = null;
  private id: string | null = null;

  constructor() {
    effect(() => {
      const provider = this.provider();
      const siteKey = this.siteKey();
      const el = this.host().nativeElement;
      void load(provider).then((api) => {
        this.api = api;
        el.innerHTML = '';
        this.id = api.render(el, {
          sitekey: siteKey,
          callback: (t: string) => this.token.emit(t),
          'expired-callback': () => this.token.emit(null),
          'error-callback': () => this.token.emit(null),
        });
      });
    });
  }

  reset(): void {
    this.token.emit(null);
    if (this.api && this.id !== null) this.api.reset(this.id);
  }

  ngOnDestroy(): void {
    if (this.api?.remove && this.id !== null) this.api.remove(this.id);
  }
}
