import { h } from '../core/dom';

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
        if (api) resolve(api);
        else reject(new Error(`${provider} unavailable`));
      };
      script.onerror = () => {
        loading.delete(provider);
        reject(new Error(`${provider} could not be loaded`));
      };
      document.head.appendChild(script);
    });
    loading.set(provider, p);
  }
  return p;
}

/**
 * Widget CAPTCHA (Turnstile ou hCaptcha) exigé par le projet (/settings) :
 * onToken reçoit le jeton à passer en captchaToken ; reset() après chaque
 * envoi (un jeton ne sert qu'une fois).
 */
export function captcha(provider: Provider, siteKey: string, onToken: (token: string | null) => void): { el: HTMLElement; reset(): void } {
  const el = h('div', { style: 'min-height: 65px' });
  let widget: { api: WidgetApi; id: string } | null = null;
  void load(provider).then((api) => {
    const id = api.render(el, {
      sitekey: siteKey,
      callback: (t: string) => onToken(t),
      'expired-callback': () => onToken(null),
      'error-callback': () => onToken(null),
    });
    widget = { api, id };
  });
  return {
    el,
    reset() {
      onToken(null);
      if (widget) widget.api.reset(widget.id);
    },
  };
}
