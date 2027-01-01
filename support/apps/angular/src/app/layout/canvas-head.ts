import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * En-tête du canevas : contexte de page et actions propres à la page.
 *
 * Le thème et l'identité sont remontés en barre supérieure : ils ne dépendent
 * pas de la page affichée.
 *
 * Remplace l'ancienne barre supérieure pleine largeur, qui doublonnait le rail.
 * Le titre et le fil d'Ariane viennent des `data` de la route la plus profonde
 * (`title`, `breadcrumb`) — une page n'a rien à câbler pour en bénéficier.
 */
@Component({
    selector: 'header[canvas-head]',
    standalone: true,
    imports: [CommonModule],
    host: { class: 'canvas-head' },
    template: `
        <div style="min-width:0">
            @if (crumb()) {
                <div class="canvas-crumb">{{ crumb() }}</div>
            }
            <h1 class="canvas-title">{{ title() }}</h1>
        </div>

        <div class="canvas-actions">

            <ng-content />
        </div>
    `,
})
export class CanvasHead {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    readonly title = signal('');
    readonly crumb = signal('');

    constructor() {
        this.read();
        this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.read());
    }

    /**
     * Parcourt les routes activées jusqu'à la plus profonde.
     * `snapshot` peut être absent au moment où le layout se construit — la
     * première lecture a lieu avant la fin de l'activation.
     */
    private read(): void {
        let r: ActivatedRoute | null = this.route.root;
        const trail: string[] = [];

        while (r) {
            const data = r.snapshot?.data;
            const label = data?.['breadcrumb'] ?? data?.['title'];
            if (label) trail.push(String(label));
            r = r.firstChild;
        }

        this.title.set(trail.length ? trail[trail.length - 1] : titleFromUrl(this.router.url));
        this.crumb.set(trail.slice(0, -1).join(' · '));
    }
}

/**
 * Repli quand aucune route ne déclare `data.title` : on dérive un intitulé
 * lisible du dernier segment d'URL. Une page reste ainsi correctement titrée
 * sans rien avoir à câbler ; déclarer `data.title` reste préférable.
 */
function titleFromUrl(url: string): string {
    const segment = (url.split('?')[0] ?? '').split('/').filter(Boolean).pop();
    if (!segment) return 'Accueil';
    const words = decodeURIComponent(segment).replace(/[-_]+/g, ' ').trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
}
