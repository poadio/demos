<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

/**
 * Widget CAPTCHA (Turnstile ou hCaptcha) exigé par le projet (/settings) :
 * l'évènement token donne le jeton à passer en captchaToken.
 */
type Provider = 'hcaptcha' | 'turnstile';

interface WidgetApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id?: string): void;
  remove?(id: string): void;
}

const props = defineProps<{ provider: Provider; siteKey: string }>();
const emit = defineEmits<{ token: [token: string | null] }>();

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

const host = ref<HTMLDivElement | null>(null);
let widget: { api: WidgetApi; id: string } | null = null;

function mount() {
  void load(props.provider).then((api) => {
    const el = host.value;
    if (!el) return;
    el.innerHTML = '';
    const id = api.render(el, {
      sitekey: props.siteKey,
      callback: (t: string) => emit('token', t),
      'expired-callback': () => emit('token', null),
      'error-callback': () => emit('token', null),
    });
    widget = { api, id };
  });
}
function unmount() {
  if (widget?.api.remove) widget.api.remove(widget.id);
  widget = null;
}

onMounted(mount);
onBeforeUnmount(unmount);
watch(() => [props.provider, props.siteKey], () => {
  unmount();
  mount();
});

/** Un jeton ne sert qu'une fois : à appeler après chaque envoi */
defineExpose({
  reset() {
    emit('token', null);
    if (widget) widget.api.reset(widget.id);
  },
});
</script>

<template>
  <div ref="host" style="min-height: 65px" />
</template>
