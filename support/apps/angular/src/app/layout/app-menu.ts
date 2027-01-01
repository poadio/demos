import { Component, Input, computed, signal } from '@angular/core';
import { AppMenuitem } from './app-menuitem';
import { MENU, type AppMenuItem } from '../app.meta';

/**
 * Menu du rail.
 *
 * Une entrée de premier niveau SANS lien et AVEC des enfants est un intitulé de
 * groupe : c'est ce qui donne au rail sa hiérarchie sans encadré ni séparateur.
 *
 * Le filtre de recherche traverse toute la profondeur : une entrée est conservée
 * si elle correspond, ou si l'un de ses enfants correspond.
 */
@Component({
    selector: 'nav[app-menu]',
    standalone: true,
    imports: [AppMenuitem],
    host: { class: 'layout-menu-host' },
    template: `
        <ul class="layout-menu">
            @for (entry of visible(); track entry.label) {
                @if (isGroup(entry)) {
                    <li class="menu-group-label">{{ entry.label }}</li>
                    @for (child of entry.items ?? []; track child.label) {
                        <li app-menuitem [item]="child"></li>
                    }
                } @else {
                    <li app-menuitem [item]="entry"></li>
                }
            }
            @if (!visible().length) {
                <li class="menu-empty">Aucune entrée</li>
            }
        </ul>
    `,
})
export class AppMenu {
    private readonly query = signal('');

    @Input() set filterText(value: string) {
        this.query.set(value ?? '');
    }

    private readonly items = signal<AppMenuItem[]>(MENU);

    readonly visible = computed(() => {
        const q = this.query().trim().toLowerCase();
        const shown = this.items().filter((i) => i.visible !== false);
        return q ? shown.map((i) => keep(i, q)).filter((i): i is AppMenuItem => i !== null) : shown;
    });

    isGroup(entry: AppMenuItem): boolean {
        return !entry.routerLink && !entry.url && !!entry.items?.length;
    }
}

/**
 * Conserve une entrée si elle correspond, ou si un descendant correspond —
 * auquel cas on ne garde que les descendants retenus, pour que le résultat se
 * lise sans bruit.
 */
function keep(item: AppMenuItem, q: string): AppMenuItem | null {
    const self = (item.label ?? '').toLowerCase().includes(q);
    const kids = (item.items ?? []).map((c) => keep(c, q)).filter((c): c is AppMenuItem => c !== null);
    if (self) return item;
    if (kids.length) return { ...item, items: kids };
    return null;
}
