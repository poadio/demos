import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoadButtonComponent, PoadCardComponent, PoadFieldComponent, PoadPasswordComponent } from '@poadio/ui-angular';
import { AuthService } from '../../core/auth.service';
import { Poad } from '../../core/poad';

/** Options de la route (titre, accès), lues par le générateur de routes */
export const route = { title: 'Nouveau mot de passe', auth: { mfa: false } };

@Component({
  selector: 'app-reset',
  imports: [FormsModule, PoadButtonComponent, PoadCardComponent, PoadFieldComponent, PoadPasswordComponent],
  template: `
    <section class="page page-narrow">
      <h1>Nouveau mot de passe</h1>
      <p class="lead">Session ouverte par le lien de réinitialisation ({{ auth.user()?.email }}).</p>
      <poad-card>
        <form class="form" (ngSubmit)="save()">
          <poad-field plain label="Nouveau mot de passe" required>
            <poad-password name="password" [(ngModel)]="password" toggleMask feedback autocomplete="new-password" />
          </poad-field>
          <poad-field plain label="Confirmation" required [error]="confirm() && confirm() !== password() ? 'Les deux saisies diffèrent' : ''">
            <poad-password name="confirm" [(ngModel)]="confirm" autocomplete="new-password" />
          </poad-field>
          <div class="row">
            <button poadButton type="submit" [loading]="busy()" [disabled]="!password() || password() !== confirm()">Enregistrer</button>
            <button poadButton type="button" variant="text" (click)="skip()">Plus tard</button>
          </div>
        </form>
      </poad-card>
    </section>
  `,
})
export default class ResetPage {
  protected readonly auth = inject(AuthService);
  protected readonly poad = inject(Poad);
  private readonly router = inject(Router);
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly busy = signal(false);

  protected async save(): Promise<void> {
    this.busy.set(true);
    const user = await this.auth.run(() => this.poad.auth.updateUser({ password: this.password() }), 'Mot de passe changé');
    this.busy.set(false);
    if (user) void this.router.navigateByUrl(this.auth.needsMfa() ? '/mfa' : '/app');
  }

  protected skip(): void {
    void this.router.navigateByUrl(this.auth.needsMfa() ? '/mfa' : '/app');
  }
}
