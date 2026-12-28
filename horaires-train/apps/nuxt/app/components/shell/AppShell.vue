<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { PoadIcon, PoadMenu, PoadTooltip, type PoadMenuItem } from '@poadio/ui-vue';
import { APP } from '~/app.meta';
import { useAuth } from '~/core/auth';
import type { MessageKey } from '~/i18n';
import { useT } from '~/i18n/use-i18n';
import { RAIL_MAX, RAIL_MIN, useRailLayout } from '~/composables/use-rail-layout';
import AppMenu from './AppMenu.vue';
import ThemeSwitch from './ThemeSwitch.vue';

/**
 * Cadre de l'application, repris du starter Angular (layout du template Cadriciel).
 *
 * Un RAIL de navigation, une BARRE SUPÉRIEURE qui porte l'utilisateur, un
 * CANEVAS flottant qui porte le contenu.
 *
 * Le rail obéit à un seul concept : sa visibilité.
 *  - verrouillé (cadenas fermé) : il occupe la mise en page, largeur ajustable ;
 *  - déverrouillé : il devient un tiroir, rappelé au survol du bord ou par le hamburger ;
 *  - fenêtre étroite : le tiroir s'impose, sans choix offert.
 * ⌘B (Ctrl+B) range ou rappelle le rail.
 */
const layout = useRailLayout();
const auth = useAuth();
const t = useT();
const route = useRoute();
const router = useRouter();
const query = ref('');

// Naviguer referme le tiroir
watch(() => route.path, () => layout.closeDrawer());

// ⌘B / Ctrl+B : range ou rappelle le rail
const onKeydown = (e: KeyboardEvent) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b') return;
  e.preventDefault();
  layout.toggleFromKeyboard();
};
onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

const projectInitials = APP.description
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((w) => w[0])
  .join('')
  .toUpperCase();

const initials = computed(() => {
  const parts = auth.displayName.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
});
// Sous le nom : l'adresse (si le nom n'est pas déjà l'adresse), sinon « anonyme »
const subtitle = computed(() => {
  const user = auth.user;
  if (!user) return '';
  if (user.is_anonymous) return t('common.anonymous');
  return user.email && user.email !== auth.displayName ? user.email : '';
});
const lockLabel = computed(() => (layout.locked ? t('shell.locked') : t('shell.unlocked')));

const userItems = computed<PoadMenuItem[]>(() => [
  { label: t('menu.myAccount'), icon: 'user', command: () => void router.push('/app/account') },
  { separator: true },
  { label: t('common.signOut'), icon: 'log-out', command: () => auth.signOut() },
]);

/** Glissement de la poignée ; le seuil de 4 px ignore les micro-mouvements. */
function onHandleDown(event: PointerEvent) {
  event.preventDefault();
  const startX = event.clientX;
  const target = event.currentTarget as HTMLElement;
  target.setPointerCapture?.(event.pointerId);
  let moved = false;
  const move = (e: PointerEvent) => {
    if (!moved && Math.abs(e.clientX - startX) < 4) return;
    if (!moved) {
      moved = true;
      layout.setResizing(true);
    }
    layout.resizeTo(e.clientX);
  };
  const up = () => {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', up);
    target.removeEventListener('pointercancel', up);
    layout.setResizing(false);
  };
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
}

/** La poignée est atteignable au clavier : les flèches ajustent la largeur. */
function onHandleKey(event: KeyboardEvent) {
  const step = event.shiftKey ? 32 : 8;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    layout.resizeTo(layout.railWidth - step);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    layout.resizeTo(layout.railWidth + step);
  }
}

const classes = computed(() => [
  'layout-container',
  layout.loaded && 'is-ready',
  !layout.railInFlow && 'rail-drawer',
  layout.drawerOpen && 'drawer-open',
  layout.narrow && 'is-narrow',
  layout.resizing && 'is-resizing',
]);

/**
 * En-tête du canevas : titre déclaré par la page (definePageMeta({ title: 'title.account' })),
 * sinon dérivé du dernier segment d'URL — une page reste titrée sans rien avoir à câbler.
 */
const canvasTitle = computed(() => {
  const key = route.meta['title'] as MessageKey | undefined;
  if (key) return t(key);
  const segment = route.path.split('/').filter(Boolean).pop();
  if (!segment) return t('title.departures');
  const words = decodeURIComponent(segment).replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
});
</script>

<template>
  <div :class="classes" :style="{ '--lay-rail': `${layout.railWidth}px` }">
    <!-- Bande sensible du bord : rappelle le tiroir au survol. -->
    <div v-if="!layout.railInFlow" class="rail-hot" aria-hidden="true" @mouseenter="layout.peek(true)" />

    <button v-if="layout.drawerOpen" type="button" class="layout-scrim" :aria-label="t('shell.closeMenu')" @click="layout.closeDrawer()" />

    <aside class="layout-rail" @mouseenter="layout.holdOpen()" @mouseleave="layout.peek(false)">
      <div class="rail-head">
        <NuxtLink class="rail-brand" to="/" :title="APP.name">
          <span class="brand-mark" aria-hidden="true"><img src="/logo.svg" alt="" /></span>
          <span class="brand-name">{{ APP.name }}</span>
        </NuxtLink>

        <button v-if="!layout.railInFlow" type="button" class="rail-btn" :aria-label="t('shell.stowMenu')" @click="layout.closeDrawer()">
          <PoadIcon name="x" :size="15" />
        </button>

        <PoadTooltip v-if="!layout.narrow" :content="lockLabel">
          <button type="button" class="rail-btn is-lock" :aria-pressed="layout.locked" :aria-label="lockLabel" @click="layout.toggleLock()">
            <PoadIcon :name="layout.locked ? 'lock' : 'unlock'" :size="15" />
          </button>
        </PoadTooltip>
      </div>

      <label class="rail-search">
        <PoadIcon name="search" :size="14" />
        <input v-model="query" type="search" :placeholder="t('shell.search')" />
      </label>

      <AppMenu :filter-text="query" />

      <div class="rail-foot">
        <ThemeSwitch />
        <span class="rail-version">v{{ APP.version }}</span>
      </div>

      <div
        v-if="layout.railInFlow"
        :class="layout.resizing ? 'rail-handle is-active' : 'rail-handle'"
        role="separator"
        aria-orientation="vertical"
        tabindex="0"
        :aria-label="t('shell.resize')"
        :aria-valuenow="layout.railWidth"
        :aria-valuemin="RAIL_MIN"
        :aria-valuemax="RAIL_MAX"
        @pointerdown="onHandleDown"
        @dblclick="layout.resetWidth()"
        @keydown="onHandleKey"
      />
    </aside>

    <div class="layout-main">
      <header class="layout-topbar">
        <button v-if="!layout.railInFlow" type="button" class="topbar-btn" :aria-label="t('shell.openMenu')" @click="layout.toggleDrawer()">
          <PoadIcon name="menu" :size="17" />
        </button>

        <template v-if="APP.description">
          <span class="project-mark" aria-hidden="true">{{ projectInitials }}</span>
          <span class="project-title">{{ APP.description }}</span>
        </template>

        <span class="topbar-spacer" />

        <PoadMenu v-if="auth.user" :items="userItems" :min-width="210" :aria-label="t('shell.userMenu')">
          <template #trigger>
            <button type="button" class="topbar-user">
              <span class="user-avatar">{{ initials }}</span>
              <span class="user-id">
                <span class="user-name">{{ auth.displayName }}</span>
                <span v-if="subtitle" class="user-sub">{{ subtitle }}</span>
              </span>
              <PoadIcon class="user-chevron" name="chevron-down" :size="13" />
            </button>
          </template>
        </PoadMenu>
        <NuxtLink v-else-if="auth.ready" class="topbar-signin" :to="`/login?next=${encodeURIComponent(route.path)}`">
          <PoadIcon name="log-in" :size="15" /> {{ t('common.signIn') }}
        </NuxtLink>
      </header>

      <main class="layout-canvas">
        <header class="canvas-head">
          <div style="min-width: 0">
            <h1 class="canvas-title">{{ canvasTitle }}</h1>
          </div>
          <div class="canvas-actions" />
        </header>
        <div class="canvas-body"><slot /></div>
      </main>
    </div>
  </div>
</template>
