import type { Guard } from './core/guards';
import type { MessageKey } from './i18n';
import { AccountPage } from './pages/account';
import { SupportPage } from './pages/app';
import { MfaPage, ResetPage, SetupPage } from './pages/auth-screens';
import { LoginPage } from './pages/login';
import { NotFoundPage } from './pages/not-found';

/** Ce que reçoit une page */
export interface PageContext {
  /** Paramètres du motif : /app/notes/:id → params.id */
  params: Record<string, string>;
  /** Appelée quand on quitte la page (désabonnements, minuteries) */
  onCleanup(fn: () => void): void;
}

/** Une page : une fonction qui rend son DOM (src/pages) */
export type Page = (ctx: PageContext) => Node;

export interface Route {
  /** Motif d'adresse : « :nom » prend un segment, « * » le reste */
  path: string;
  page: Page;
  /** Titre de l'onglet et de l'en-tête du canevas */
  title?: MessageKey;
  /** 'shell' : dans le cadre (rail, barre, canevas) ; sinon page seule */
  layout?: 'shell';
  /** Accès : voir src/core/guards.ts */
  guard?: Guard;
}

/**
 * Routes de l'application, dans l'ordre : la première qui correspond l'emporte.
 * Ajouter une page : un fichier dans src/pages, une ligne ici, une entrée de
 * menu dans src/app.meta.ts.
 */
export const ROUTES: Route[] = [
  { path: '/', page: SupportPage, title: 'title.tickets', layout: 'shell', guard: 'signedIn' },
  { path: '/setup', page: SetupPage, title: 'title.setup' },
  { path: '/login', page: LoginPage, title: 'title.login', guard: 'signedOut' },
  { path: '/mfa', page: MfaPage, title: 'title.mfa', guard: { signedIn: true, mfa: false } },
  { path: '/reset', page: ResetPage, title: 'title.reset', guard: { signedIn: true, mfa: false } },
  { path: '/app', page: SupportPage, title: 'title.tickets', layout: 'shell', guard: 'signedIn' },
  { path: '/app/tickets/:id', page: SupportPage, title: 'title.tickets', layout: 'shell', guard: 'signedIn' },
  { path: '/app/account', page: AccountPage, title: 'title.account', layout: 'shell', guard: 'signedIn' },
  { path: '*', page: NotFoundPage },
];
