import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoadButtonComponent,
  PoadCardComponent,
  PoadDividerComponent,
  PoadFieldComponent,
  PoadIconComponent,
  PoadInputDirective,
  PoadMessageComponent,
  PoadPasswordComponent,
  PoadTabComponent,
  PoadTabsComponent,
} from '@poadio/ui-angular';
import { AuthService } from '../../core/auth.service';
import { Poad } from '../../core/poad';
import { CaptchaComponent } from '../../core/captcha';
import { providerLabel, providerLogo } from '../../core/providers';
import { BrandComponent } from '../../layout/brand';
import { RouterLink } from '@angular/router';

/** Options de la route (titre, accès), lues par le générateur de routes */
export const route = { title: 'Connexion', guest: true };

@Component({
  selector: 'app-login',
  imports: [
    FormsModule,
    NgTemplateOutlet,
    PoadButtonComponent,
    PoadCardComponent,
    PoadDividerComponent,
    PoadFieldComponent,
    PoadIconComponent,
    PoadInputDirective,
    PoadMessageComponent,
    PoadPasswordComponent,
    PoadTabComponent,
    PoadTabsComponent,
    CaptchaComponent,
    BrandComponent,
    RouterLink,
  ],
  templateUrl: './login.html',
  styles: `
    :host {
      display: grid;
      /* Une colonne qui ne dépasse jamais l'écran : sans minmax(0, …), la largeur
         minimale des onglets élargirait la page au-delà de 390 px */
      grid-template-columns: minmax(0, 1fr);
      place-items: center;
      overflow-wrap: anywhere;
      min-height: 100vh;
      padding: 32px 16px;
      background: var(--poad-bg);
    }
    .auth {
      width: 100%;
      max-width: 420px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .head {
      display: flex;
      flex-direction: column;
      gap: 18px;
      margin-bottom: 4px;
    }
    .head a {
      color: inherit;
      text-decoration: none;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      letter-spacing: -0.02em;
    }
    .providers {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .logo {
      width: 18px;
      height: 18px;
    }
  `,
})
export default class LoginPage {
  protected readonly auth = inject(AuthService);
  protected readonly poad = inject(Poad);
  protected readonly tab = signal<string>('password');
  protected readonly busy = signal(false);
  /** Fournisseur (ou « anonymous ») en cours, pour l'indicateur du bon bouton */
  protected readonly pending = signal<string | null>(null);
  protected readonly label = providerLabel;
  protected readonly logo = providerLogo;
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly name = signal('');
  protected readonly code = signal('');
  /** Adresse à laquelle un code vient d'être envoyé, et pour quoi */
  protected readonly sent = signal<{ email: string; type: 'signup' | 'email' | 'recovery' } | null>(null);

  /** CAPTCHA exigé par le service (/settings) */
  protected readonly captcha = computed(() => {
    const c = this.auth.settings()?.captcha;
    return c && c.site_key ? { provider: c.provider, siteKey: c.site_key } : null;
  });
  protected readonly captchaToken = signal<string | null>(null);
  /** Envoi impossible tant que le CAPTCHA exigé n'est pas résolu */
  protected readonly blocked = computed(() => Boolean(this.captcha()) && !this.captchaToken());
  private readonly widget = viewChild(CaptchaComponent);

  protected async signIn(): Promise<void> {
    await this.call(() => this.poad.auth.signInWithPassword({ email: this.email(), password: this.password(), captchaToken: this.token() }));
  }

  protected async signUp(): Promise<void> {
    const data = await this.call(() =>
      this.poad.auth.signUp({
        email: this.email(),
        password: this.password(),
        data: this.name() ? { name: this.name() } : {},
        redirectTo: this.auth.redirect('/app'),
        captchaToken: this.token(),
      })
    );
    if (data && !data.session) this.sent.set({ email: this.email(), type: 'signup' });
  }

  protected async sendLink(): Promise<void> {
    const data = await this.call(
      () => this.poad.auth.signInWithOtp({ email: this.email(), redirectTo: this.auth.redirect('/app'), captchaToken: this.token() }),
      'E-mail envoyé'
    );
    if (data) this.sent.set({ email: this.email(), type: 'email' });
  }

  protected async sendRecovery(): Promise<void> {
    const data = await this.call(
      () => this.poad.auth.resetPasswordForEmail(this.email(), { redirectTo: this.auth.redirect('/reset'), captchaToken: this.token() }),
      'E-mail envoyé s’il existe un compte'
    );
    if (data) this.sent.set({ email: this.email(), type: 'recovery' });
  }

  protected async verify(): Promise<void> {
    const sent = this.sent();
    if (!sent) return;
    const ok = await this.call(() => this.poad.auth.verifyOtp({ email: sent.email, token: this.code(), type: sent.type }));
    if (ok) {
      this.sent.set(null);
      this.code.set('');
    }
  }

  protected async resend(): Promise<void> {
    const sent = this.sent();
    if (sent?.type !== 'signup') return;
    await this.call(() => this.poad.auth.resend({ type: 'signup', email: sent.email, redirectTo: this.auth.redirect('/app'), captchaToken: this.token() }), 'E-mail renvoyé');
  }

  protected async oauth(provider: string): Promise<void> {
    // La page part chez le fournisseur : l'indicateur reste jusqu'au départ
    this.pending.set(provider);
    await this.call(() => this.poad.auth.signInWithOAuth({ provider, redirectTo: this.auth.redirect('/app') }));
  }

  protected async anonymous(): Promise<void> {
    this.pending.set('anonymous');
    await this.call(() => this.poad.auth.signInAnonymously({ captchaToken: this.token() }));
    this.pending.set(null);
  }

  protected changeTab(tab: unknown): void {
    this.tab.set(String(tab));
    this.sent.set(null);
    this.code.set('');
  }

  private async call<T>(fn: () => Promise<import('@poadio/client-js').Result<T>>, success?: string): Promise<T | null> {
    this.busy.set(true);
    try {
      return await this.auth.run(fn, success);
    } finally {
      this.busy.set(false);
      // Un jeton CAPTCHA ne sert qu'une fois
      this.widget()?.reset();
    }
  }

  private token(): string | undefined {
    return this.captchaToken() ?? undefined;
  }
}
