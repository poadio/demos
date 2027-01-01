import { AccueilPage } from './pages/accueil';
import { AnimerPage } from './pages/animer';
import { JouerPage } from './pages/jouer';

/** Ce que reçoit une page */
export interface PageContext {
  /** Paramètres du motif : /jouer/:code → params.code */
  params: Record<string, string>;
  /** Appelée quand on quitte la page (désabonnements, minuteries) */
  onCleanup(fn: () => void): void;
}

/** Une page : une fonction qui rend son DOM (src/pages) */
export type Page = (ctx: PageContext) => Node;

/** Les trois écrans, dans l'ordre : le premier motif qui correspond l'emporte */
export const ROUTES: { path: string; page: Page }[] = [
  { path: '/animer/:code', page: AnimerPage },
  { path: '/jouer/:code', page: JouerPage },
  { path: '*', page: AccueilPage },
];
