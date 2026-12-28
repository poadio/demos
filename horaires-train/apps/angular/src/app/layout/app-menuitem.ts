import { Component, Input, computed, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PoadIconComponent } from '@poadio/ui-angular';
import { type AppMenuItem } from '../app.meta';

/**
 * Une entrée du menu du rail.
 *
 * Deux formes seulement : un lien, ou un parent dépliable dont les enfants
 * s'affichent en puces indentées — hiérarchie lisible sans trait ni encadré.
 *
 * L'état actif vient de `routerLinkActive` : le layout n'a plus à le suivre.
 */
@Component({
    selector: 'li[app-menuitem]',
    standalone: true,
    imports: [RouterModule, PoadIconComponent],
    host: { style: 'display:block' },
    template: `
        @if (children.length) {
            <button
                type="button"
                class="menu-item"
                [attr.aria-expanded]="open()"
                [disabled]="item.disabled === true"
                (click)="open.set(!open())"
            >
                @if (item.icon) {
                    <poad-icon [name]="item.icon" [size]="15" />
                }
                <span class="menu-label">{{ item.label }}</span>
                <poad-icon class="menu-caret" [name]="open() ? 'chevron-down' : 'chevron-right'" [size]="13" />
            </button>

            @if (open()) {
                <ul class="menu-submenu">
                    @for (child of children; track child.label) {
                        <li>
                            <a
                                class="menu-subitem"
                                [routerLink]="commandsOf(child)"
                                [queryParams]="child.queryParams"
                                routerLinkActive="is-active"
                            >
                                <span class="menu-dot" aria-hidden="true"></span>
                                <span class="menu-label">{{ child.label }}</span>
                            </a>
                        </li>
                    }
                </ul>
            }
        } @else {
            <a
                class="menu-item"
                [routerLink]="commands()"
                [queryParams]="item.queryParams"
                routerLinkActive="is-active"
                [routerLinkActiveOptions]="{ exact: exact() }"
                [attr.target]="item.target"
                [attr.title]="item.title ?? item.label"
                (click)="run($event)"
            >
                @if (item.icon) {
                    <poad-icon [name]="item.icon" [size]="15" />
                }
                <span class="menu-label">{{ item.label }}</span>
                @if (item.badge != null) {
                    <span class="menu-count">{{ item.badge }}</span>
                }
            </a>
        }
    `,
})
export class AppMenuitem {
    @Input({ required: true }) item!: AppMenuItem;

    /** Déplié par défaut : un sous-menu replié cacherait la page courante. */
    readonly open = signal(true);

    get children(): AppMenuItem[] {
        return (this.item?.items ?? []).filter((c) => c.visible !== false);
    }

    /** `routerLink` accepte une chaîne ou un tableau ; le template exige un tableau. */
    commandsOf(item: AppMenuItem | undefined): unknown[] | null {
        const link = item?.routerLink;
        if (!link) return null;
        return Array.isArray(link) ? link : [link];
    }

    readonly commands = computed(() => this.commandsOf(this.item));

    /**
     * Les liens de premier niveau (« / », « /app ») se comparent en exact :
     * sinon « /app » resterait actif sur toutes les pages de l'application.
     */
    readonly exact = computed(() => {
        const c = this.commands();
        return !c || c.join('/').split('/').filter(Boolean).length <= 1;
    });

    run(event: Event): void {
        this.item.command?.({ item: this.item, originalEvent: event });
    }
}
