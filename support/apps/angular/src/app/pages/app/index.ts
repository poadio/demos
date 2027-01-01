import { Component, computed, effect, input, linkedSignal, signal, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { readableSignal } from '@poadio/data/angular';
import { PoadButtonComponent, PoadFieldComponent, PoadIconComponent, PoadMessageComponent, PoadSegmentedComponent, PoadTagComponent } from '@poadio/ui-angular';
import { auteur, categorie, creerTicket, deMoi, ecrire, FILTRES, liste, origine, ouvrir, quand, resoudre, sources, statut, stores, urgent, valider, voirTicket } from '../../core/stores';

export const route = { title: 'Demandes' };
type Ligne = Record<string, unknown>;

/** Les tickets à gauche, la conversation à droite : /app, /app/tickets/nouveau et /app/tickets/:id */
@Component({
  selector: 'app-support',
  imports: [RouterLink, PoadButtonComponent, PoadFieldComponent, PoadIconComponent, PoadMessageComponent, PoadSegmentedComponent, PoadTagComponent],
  template: `
    <section class="page page-wide support" [class.ouvert]="id()">
      <div class="colonne">
        <div class="tete">
          <poad-segmented ariaLabel="Tickets montrés" [options]="filtres" [value]="filtre()" (valueChange)="filtre.set('' + $event)" />
          @if (!agent()) { <a poadButton routerLink="/app/tickets/nouveau" role="button"><poad-icon name="plus" [size]="16" /> Nouvelle demande</a> }
        </div>
        @if (vus().length) {
          <ul class="tickets">
            @for (t of vus(); track t['id']) {
              <li>
                <a class="ticket" [routerLink]="'/app/tickets/' + t['id']" [attr.aria-current]="t['id'] === id() ? 'page' : null">
                  <strong>{{ t['sujet'] }}</strong>
                  <span class="ligne">
                    <poad-tag [value]="statut(t, agent()).texte" [severity]="ton(t)" size="sm" />
                    @if (agent() && urgent(t)) { <poad-tag value="Urgent" severity="danger" size="sm" /> }
                    {{ agent() ? categorie(t) : '' }}<time>{{ quand(t['maj_le']) }}</time>
                  </span>
                </a>
              </li>
            }
          </ul>
        } @else {
          <p class="lead">{{ tickets().status !== 'ready' ? 'Chargement…' : agent() ? 'Rien à traiter.' : 'Aucune demande pour le moment.' }}</p>
        }
      </div>

      @if (id() === 'nouveau') {
        <div class="fil">
          <h2>Nouvelle demande</h2>
          <form (submit)="agir($event, demander)">
            <poad-field label="Sujet"><input class="poad-input" name="sujet" required minlength="3" maxlength="120" placeholder="Ma batterie ne charge plus" /></poad-field>
            <poad-field label="Message"><textarea class="poad-input" name="message" required rows="4" maxlength="4000" placeholder="Dites-nous ce qui se passe, et depuis quand."></textarea></poad-field>
            <div role="alert">@if (erreur()) { <poad-message severity="danger" variant="soft">{{ erreur() }}</poad-message> }</div>
            <div class="actions"><button poadButton type="submit" [loading]="envoi()"><poad-icon name="mail" [size]="16" /> Envoyer</button></div>
          </form>
        </div>
      } @else if (ticket(); as t) {
        <div class="fil">
          <a class="retour" routerLink="/app">← Tous les tickets</a>
          <header>
            <h2>{{ t['sujet'] }}</h2>
            <div class="infos">
              N° {{ t['numero'] }}
              <poad-tag [value]="statut(t, agent()).texte" [severity]="ton(t)" size="sm" />
              @if (agent() && urgent(t)) { <poad-tag value="Urgent" severity="danger" size="sm" /> }
              @if (agent() && categorie(t)) { <poad-tag [value]="categorie(t)" severity="neutral" size="sm" /> }
            </div>
          </header>
          <ul class="bulles">
            @for (m of messages().rows; track m['id']) { <li class="bulle" [class.moi]="deMoi(m, agent())"><small>{{ auteur(m, agent()) }}</small><p>{{ m['corps'] }}</p></li> }
          </ul>
          @if (brouillon(); as b) {
            <section class="brouillon" aria-label="Réponse proposée">
              <header><h3>Réponse à relire</h3><poad-tag [value]="origine(b)" [severity]="b['origine'] === 'ia' ? 'info' : 'neutral'" size="sm" /></header>
              @if (sources(b).length) { <p class="sources">D’après : {{ sources(b).join(', ') }}</p> }
              <form (submit)="agir($event, envoyer)">
                <textarea class="poad-input" name="texte" required rows="7" maxlength="4000" aria-label="Réponse à relire" [value]="relu()"></textarea>
                <div role="alert">@if (erreur()) { <poad-message severity="danger" variant="soft">{{ erreur() }}</poad-message> }</div>
                <div class="actions"><button poadButton type="submit" [loading]="envoi()"><poad-icon name="check" [size]="16" /> Valider et envoyer</button><button poadButton type="button" variant="outline" (click)="resoudre(id())">Marquer résolu</button></div>
              </form>
            </section>
          } @else {
            @if (agent() && t['statut'] === 'nouveau') { <p class="attente" role="status">Une réponse se prépare…</p> }
            <form (submit)="agir($event, repondre)">
              <textarea class="poad-input" name="texte" required rows="4" maxlength="4000" aria-label="Votre message" [placeholder]="agent() ? 'Écrire au client…' : 'Ajouter un message…'"></textarea>
              <div role="alert">@if (erreur()) { <poad-message severity="danger" variant="soft">{{ erreur() }}</poad-message> }</div>
              <div class="actions">
                <button poadButton type="submit" [loading]="envoi()"><poad-icon name="mail" [size]="16" /> Envoyer</button>
                @if (agent() && t['statut'] !== 'resolu') { <button poadButton type="button" variant="outline" (click)="resoudre(id())">Marquer résolu</button> }
              </div>
            </form>
          }
        </div>
      } @else {
        <div class="fil" [class.vide]="!id()"><p class="lead">{{ !id() ? 'Choisissez un ticket pour lire la conversation.' : tickets().status === 'ready' ? 'Ce ticket n’existe pas, ou n’est pas à vous.' : 'Chargement…' }}</p></div>
      }
    </section>
  `,
})
export default class SupportPage {
  readonly id = input('');
  private readonly router = inject(Router);
  protected readonly filtres = FILTRES;
  protected readonly filtre = signal('ouverts');
  protected readonly envoi = signal(false);
  protected readonly erreur = linkedSignal({ source: this.id, computation: () => '' });
  private readonly agents = readableSignal(stores.agents);
  protected readonly tickets = readableSignal(stores.tickets);
  protected readonly messages = readableSignal(stores.messages);
  private readonly brouillons = readableSignal(stores.brouillons);
  protected readonly agent = computed(() => this.agents().rows.length > 0);
  protected readonly vus = computed(() => liste(this.tickets().rows, this.filtre(), this.agent()));
  protected readonly ticket = computed(() => this.tickets().rows.find((t) => t['id'] === this.id()));
  protected readonly brouillon = computed(() => (this.agent() ? this.brouillons().rows[0] : undefined));
  /** Ne change qu'avec le brouillon : la correction en cours n'est jamais écrasée */
  protected readonly relu = computed(() => String(this.brouillon()?.['corps'] ?? ''));

  protected readonly auteur = auteur;
  protected readonly categorie = categorie;
  protected readonly deMoi = deMoi;
  protected readonly origine = origine;
  protected readonly quand = quand;
  protected readonly resoudre = resoudre;
  protected readonly sources = sources;
  protected readonly statut = statut;
  protected readonly urgent = urgent;
  protected readonly ton = (t: Ligne) => statut(t, this.agent()).ton as 'info' | 'warning' | 'success' | 'neutral';

  constructor() {
    ouvrir();
    effect(() => voirTicket(this.id() === 'nouveau' ? '' : this.id()));
  }

  protected readonly demander = async (f: FormData): Promise<string> => {
    const r = await creerTicket(String(f.get('sujet')), String(f.get('message')));
    if (!r.erreur) void this.router.navigateByUrl(`/app/tickets/${r.id}`);
    return r.erreur;
  };
  protected readonly repondre = async (f: FormData): Promise<string> => (await ecrire(this.id(), String(f.get('texte')), this.agent())).erreur;
  protected readonly envoyer = async (f: FormData): Promise<string> => (await valider(String(this.brouillon()?.['id']), String(f.get('texte')))).erreur;

  /** Un formulaire : l'action rend une erreur en clair, ou '' */
  protected async agir(e: Event, action: (f: FormData) => Promise<string>): Promise<void> {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    this.envoi.set(true);
    const erreur = await action(new FormData(form));
    this.envoi.set(false);
    this.erreur.set(erreur);
    if (!erreur) form.reset();
  }
}
