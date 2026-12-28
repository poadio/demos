import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoadButtonComponent,
  PoadCardComponent,
  PoadFieldComponent,
  PoadIconComponent,
  PoadInputDirective,
  PoadMessageComponent,
  PoadPasswordComponent,
  PoadSelectComponent,
  PoadTabComponent,
  PoadTabsComponent,
  PoadTagComponent,
} from '@poadio/ui-angular';
import type { SessionInfo, TotpEnrollment } from '@poadio/client-js';
import { AuthService } from '../../core/auth.service';
import { Poad } from '../../core/poad';
import { providerLabel, providerLogo } from '../../core/providers';

/** Options de la route (titre, accès), lues par le générateur de routes */
export const route = { title: 'Mon compte', auth: true };

@Component({
  selector: 'app-account',
  imports: [
    DatePipe,
    FormsModule,
    PoadButtonComponent,
    PoadCardComponent,
    PoadFieldComponent,
    PoadIconComponent,
    PoadInputDirective,
    PoadMessageComponent,
    PoadPasswordComponent,
    PoadSelectComponent,
    PoadTabComponent,
    PoadTabsComponent,
    PoadTagComponent,
  ],
  templateUrl: './account.html',
  styles: `
    .logo {
      width: 16px;
      height: 16px;
    }
    .qr {
      display: flex;
      gap: 16px;
      align-items: center;
      flex-wrap: wrap;
      img {
        width: 180px;
        height: 180px;
        background: #fff;
        border-radius: 8px;
        padding: 6px;
      }
    }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      li {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .grow {
        flex: 1;
        min-width: 12ch;
      }
    }
  `,
})
export default class AccountPage {
  protected readonly auth = inject(AuthService);
  protected readonly poad = inject(Poad);
  protected readonly tab = signal<unknown>('profile');
  protected readonly label = providerLabel;
  protected readonly logo = providerLogo;

  constructor() {
    // Liste des sessions chargée à l'ouverture de l'onglet
    effect(() => {
      if (this.tab() === 'session') untracked(() => void this.loadSessions());
    });
  }
  protected readonly busy = signal<string | null>(null);

  // Profil
  protected readonly name = signal(String(this.auth.user()?.user_metadata['name'] ?? ''));
  /** Langue des e-mails : vide = celle du navigateur */
  protected readonly locale = signal(String(this.auth.user()?.user_metadata['locale'] ?? ''));
  protected readonly locales = [
    { value: '', label: 'Celle du navigateur' },
    { value: 'fr', label: 'Français' },
    { value: 'en', label: 'English' },
  ];

  // Sécurité
  protected readonly newPassword = signal('');
  protected readonly nonce = signal('');
  protected readonly newEmail = signal('');
  protected readonly emailCode = signal('');
  protected readonly emailSentTo = signal<string | null>(null);

  // MFA
  protected readonly factorName = signal('');
  protected readonly enrollment = signal<TotpEnrollment | null>(null);
  protected readonly enrollCode = signal('');
  /** QR code en URL blob: (Angular refuse data:image/svg+xml dans <img src>) */
  protected readonly qrUrl = computed(() => {
    const qr = this.enrollment()?.totp.qr_code;
    if (!qr) return null;
    const raw = qr.slice(qr.indexOf(',') + 1);
    let svg = raw;
    try {
      svg = decodeURIComponent(raw);
    } catch {
      /* SVG brut, non encodé */
    }
    return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  });

  // Session
  protected readonly openSessions = signal<SessionInfo[] | null>(null);

  protected readonly factors = computed(() => this.auth.user()?.factors ?? []);
  protected readonly identities = computed(() => this.auth.user()?.identities ?? []);
  protected readonly linkable = computed(() => {
    const linked = new Set(this.identities().map((i) => i.provider));
    return this.auth.oauthProviders().filter((p) => !linked.has(p));
  });

  protected async saveProfile(): Promise<void> {
    await this.step(
      'profile',
      () => this.poad.auth.updateUser({ data: { name: this.name(), locale: this.locale() || null } }),
      'Profil enregistré'
    );
  }

  protected async changePassword(): Promise<void> {
    const ok = await this.step(
      'password',
      () => this.poad.auth.updateUser({ password: this.newPassword(), nonce: this.nonce() || undefined }),
      'Mot de passe changé'
    );
    if (ok) {
      this.newPassword.set('');
      this.nonce.set('');
    }
  }

  protected async reauthenticate(): Promise<void> {
    await this.step('reauth', () => this.poad.auth.reauthenticate(), 'Code envoyé par e-mail');
  }

  protected async changeEmail(): Promise<void> {
    const ok = await this.step(
      'email',
      () => this.poad.auth.updateUser({ email: this.newEmail() }, { redirectTo: this.auth.redirect('/account') }),
      'Confirmation envoyée à la nouvelle adresse'
    );
    if (ok) this.emailSentTo.set(this.newEmail());
  }

  protected async confirmEmail(): Promise<void> {
    const to = this.emailSentTo();
    if (!to) return;
    const ok = await this.step(
      'email',
      () => this.poad.auth.verifyOtp({ email: to, token: this.emailCode(), type: 'email_change' }),
      'Adresse changée'
    );
    if (ok) {
      this.emailSentTo.set(null);
      this.emailCode.set('');
      this.newEmail.set('');
    }
  }

  protected async enroll(): Promise<void> {
    const e = await this.step('enroll', () => this.poad.auth.mfa.enroll({ friendlyName: this.factorName() || undefined }));
    if (e) this.enrollment.set(e);
  }

  protected async confirmEnroll(): Promise<void> {
    const e = this.enrollment();
    if (!e) return;
    const ok = await this.step(
      'enroll',
      () => this.poad.auth.mfa.challengeAndVerify({ factorId: e.id, code: this.enrollCode() }),
      'Facteur activé, session en aal2'
    );
    if (ok) {
      this.enrollment.set(null);
      this.enrollCode.set('');
      this.factorName.set('');
    }
  }

  protected async cancelEnroll(): Promise<void> {
    const e = this.enrollment();
    this.enrollment.set(null);
    if (e) await this.auth.run(() => this.poad.auth.mfa.unenroll(e.id));
  }

  protected async unenroll(id: string): Promise<void> {
    await this.step(`factor-${id}`, () => this.poad.auth.mfa.unenroll(id), 'Facteur retiré');
  }

  protected async link(provider: string): Promise<void> {
    await this.step(`link-${provider}`, () => this.poad.auth.linkIdentity({ provider, redirectTo: this.auth.redirect('/account') }));
  }

  protected async unlink(id: string): Promise<void> {
    await this.step(`unlink-${id}`, () => this.poad.auth.unlinkIdentity(id), 'Identité retirée');
  }

  protected async loadSessions(): Promise<void> {
    const list = await this.step('sessions', () => this.poad.auth.listSessions());
    if (list) this.openSessions.set(list);
  }

  protected async revokeSession(s: SessionInfo): Promise<void> {
    const ok = await this.step(`revoke-${s.id}`, () => this.poad.auth.revokeSession(s.id), s.current ? 'Déconnecté' : 'Session fermée');
    if (ok && !s.current) await this.loadSessions();
  }

  /** Navigateur et système, lus grossièrement dans le user-agent */
  protected device(ua: string | null): string {
    if (!ua) return 'Inconnu';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /node|undici/i.test(ua) ? 'Node.js' : ua.split(/[ /]/)[0];
    const os = /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
    return os ? `${browser} · ${os}` : browser;
  }

  protected async reloadUser(): Promise<void> {
    await this.step('reload', () => this.poad.auth.getUser());
  }

  protected async signOut(scope: 'local' | 'others' | 'global'): Promise<void> {
    const msg = { local: 'Déconnecté', others: 'Autres sessions fermées', global: 'Toutes les sessions fermées' }[scope];
    await this.step(`signout-${scope}`, () => this.poad.auth.signOut({ scope }), msg);
  }

  private async step<T>(key: string, fn: () => Promise<import('@poadio/client-js').Result<T>>, success?: string): Promise<T | null> {
    this.busy.set(key);
    try {
      return await this.auth.run(fn, success);
    } finally {
      this.busy.set(null);
    }
  }
}
