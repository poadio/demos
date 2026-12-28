<script setup lang="ts">
import { computed } from 'vue';
import { MENU, type AppMenuItem } from '~/app.meta';
import type { Translate } from '~/i18n';
import { useT } from '~/i18n/use-i18n';
import MenuItem from './MenuItem.vue';

/**
 * Menu du rail.
 *
 * Une entrée de premier niveau SANS lien et AVEC des enfants est un intitulé de
 * groupe : c'est ce qui donne au rail sa hiérarchie sans encadré ni séparateur.
 *
 * Le filtre de recherche traverse toute la profondeur : une entrée est conservée
 * si elle correspond, ou si l'un de ses enfants correspond.
 */
const props = defineProps<{ filterText: string }>();
const t = useT();

/** Conserve une entrée si elle correspond, ou si un descendant correspond (on ne garde alors que ceux-là) */
function keep(item: AppMenuItem, q: string, tr: Translate): AppMenuItem | null {
  const self = tr(item.label).toLowerCase().includes(q);
  const kids = (item.items ?? []).map((c) => keep(c, q, tr)).filter((c): c is AppMenuItem => c !== null);
  if (self) return item;
  if (kids.length) return { ...item, items: kids };
  return null;
}

const visible = computed(() => {
  const q = props.filterText.trim().toLowerCase();
  const shown = MENU.filter((i) => i.visible !== false);
  return q ? shown.map((i) => keep(i, q, t)).filter((i): i is AppMenuItem => i !== null) : shown;
});
const isGroup = (e: AppMenuItem) => !e.href && !e.url && !!e.items?.length;
</script>

<template>
  <nav class="layout-menu-host" :aria-label="t('shell.nav')">
    <ul class="layout-menu">
      <template v-for="entry in visible" :key="entry.label">
        <template v-if="isGroup(entry)">
          <li class="menu-group-label">{{ t(entry.label) }}</li>
          <li v-for="child in entry.items" :key="child.label" style="display: block">
            <MenuItem :item="child" />
          </li>
        </template>
        <li v-else style="display: block">
          <MenuItem :item="entry" />
        </li>
      </template>
      <li v-if="!visible.length" class="menu-empty">{{ t('menu.empty') }}</li>
    </ul>
  </nav>
</template>
