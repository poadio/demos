import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PoadButtonComponent, PoadCardComponent, PoadFieldComponent, PoadInputDirective, PoadSelectComponent } from '@poadio/ui-angular';
import { AuthService } from '../../core/auth.service';
import { Poad } from '../../core/poad';

/** Second facteur demandé après la connexion (aal1 → aal2) */
/** Options de la route (titre, accès), lues par le générateur de routes */
export const route = { title: 'Vérification en deux étapes', auth: { mfa: false } };

@Component({
  selector: 'app-mfa-challenge',
  imports: [FormsModule, PoadButtonComponent, PoadCardComponent, PoadFieldComponent, PoadInputDirective, PoadSelectComponent],
  template: `
    <section class="page page-narrow">
      <h1>Vérification en deux étapes</h1>
      <p class="lead">Saisissez le code à 6 chiffres de votre application d’authentification.</p>
      <poad-card>
        <form class="form" (ngSubmit)="verify()">
          @if (factors().length > 1) {
            <poad-field label="Facteur">
              <poad-select name="factor" [(ngModel)]="factorId" [options]="factors()" optionLabel="label" optionValue="id" />
            </poad-field>
          }
          <poad-field label="Code" required>
            <input poadInput mono name="code" [(ngModel)]="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
          </poad-field>
          <div class="row">
            <button poadButton type="submit" [loading]="busy()" [disabled]="code().length !== 6">Vérifier</button>
            <button poadButton type="button" variant="text" (click)="signOut()">Se déconnecter</button>
          </div>
        </form>
      </poad-card>
    </section>
  `,
})
export default class MfaChallengePage {
  protected readonly auth = inject(AuthService);
  protected readonly poad = inject(Poad);
  protected readonly factors = computed(() =>
    (this.auth.user()?.factors ?? [])
      .filter((f) => f.status === 'verified')
      .map((f) => ({ id: f.id, label: f.friendly_name || `TOTP ${f.id.slice(0, 8)}` }))
  );
  protected readonly factorId = signal(this.factors()[0]?.id ?? '');
  protected readonly code = signal('');
  protected readonly busy = signal(false);

  protected async verify(): Promise<void> {
    const factorId = this.factorId() || this.factors()[0]?.id;
    if (!factorId) return;
    this.busy.set(true);
    await this.auth.run(() => this.poad.auth.mfa.challengeAndVerify({ factorId, code: this.code() }));
    this.busy.set(false);
    this.code.set('');
  }

  protected signOut(): void {
    void this.auth.run(() => this.poad.auth.signOut());
  }
}
