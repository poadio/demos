'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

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

export interface CaptchaHandle {
  /** Un jeton ne sert qu'une fois : à appeler après chaque envoi */
  reset(): void;
}

/**
 * Widget CAPTCHA (Turnstile ou hCaptcha) exigé par le projet (/settings) :
 * onToken reçoit le jeton à passer en captchaToken.
 */
export const Captcha = forwardRef<CaptchaHandle, { provider: Provider; siteKey: string; onToken(token: string | null): void }>(
  function Captcha({ provider, siteKey, onToken }, ref) {
    const host = useRef<HTMLDivElement>(null);
    const widget = useRef<{ api: WidgetApi; id: string } | null>(null);
    const cb = useRef(onToken);
    cb.current = onToken;

    useImperativeHandle(ref, () => ({
      reset() {
        cb.current(null);
        if (widget.current) widget.current.api.reset(widget.current.id);
      },
    }));

    useEffect(() => {
      let alive = true;
      void load(provider).then((api) => {
        const el = host.current;
        if (!alive || !el) return;
        el.innerHTML = '';
        const id = api.render(el, {
          sitekey: siteKey,
          callback: (t: string) => cb.current(t),
          'expired-callback': () => cb.current(null),
          'error-callback': () => cb.current(null),
        });
        widget.current = { api, id };
      });
      return () => {
        alive = false;
        const w = widget.current;
        if (w?.api.remove) w.api.remove(w.id);
        widget.current = null;
      };
    }, [provider, siteKey]);

    return <div ref={host} style={{ minHeight: 65 }} />;
  },
);
