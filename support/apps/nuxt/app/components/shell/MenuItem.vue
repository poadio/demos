<script setup lang="ts">
import { computed, ref } from 'vue';
import { PoadIcon } from '@poadio/ui-vue';
import type { AppMenuItem } from '~/app.meta';
import { useT } from '~/i18n/use-i18n';

/**
 * Une entrée : un lien, ou un parent dépliable dont les enfants s'affichent en
 * puces indentées. Les liens de premier niveau (« / », « /app ») se comparent
 * en exact : sinon « /app » resterait actif sur toutes les pages.
 */
const props = defineProps<{ item: AppMenuItem }>();
const t = useT();
const route = useRoute();
// Déplié par défaut : un sous-menu replié cacherait la page courante
const open = ref(true);
const children = computed(() => (props.item.items ?? []).filter((c) => c.visible !== false));
const active = (href?: string) => {
  if (!href) return false;
  const exact = href.split('/').filter(Boolean).length <= 1;
  return exact ? route.path === href : route.path === href || route.path.startsWith(`${href}/`);
};
</script>

<template>
  <template v-if="children.length">
    <button type="button" class="menu-item" :aria-expanded="open" :disabled="item.disabled" @click="open = !open">
      <PoadIcon v-if="item.icon" :name="item.icon" :size="15" />
      <span class="menu-label">{{ t(item.label) }}</span>
      <PoadIcon class="menu-caret" :name="open ? 'chevron-down' : 'chevron-right'" :size="13" />
    </button>
    <ul v-if="open" class="menu-submenu">
      <li v-for="child in children" :key="child.label">
        <NuxtLink :class="active(child.href) ? 'menu-subitem is-active' : 'menu-subitem'" :to="child.href ?? '#'">
          <span class="menu-dot" aria-hidden="true" />
          <span class="menu-label">{{ t(child.label) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </template>
  <a v-else-if="item.url" class="menu-item" :href="item.url" target="_blank" rel="noopener" :title="t(item.label)">
    <PoadIcon v-if="item.icon" :name="item.icon" :size="15" />
    <span class="menu-label">{{ t(item.label) }}</span>
    <span v-if="item.badge != null" class="menu-count">{{ item.badge }}</span>
  </a>
  <NuxtLink
    v-else
    :class="active(item.href) ? 'menu-item is-active' : 'menu-item'"
    :to="item.href ?? '#'"
    :title="t(item.label)"
    :aria-current="active(item.href) ? 'page' : undefined"
  >
    <PoadIcon v-if="item.icon" :name="item.icon" :size="15" />
    <span class="menu-label">{{ t(item.label) }}</span>
    <span v-if="item.badge != null" class="menu-count">{{ item.badge }}</span>
  </NuxtLink>
</template>
