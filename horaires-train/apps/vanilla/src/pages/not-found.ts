import { navigate } from '../core/router';
import type { Page } from '../routes';

/** Une URL inconnue ramène à l'accueil (comme les starters Angular et Next.js) */
export const NotFoundPage: Page = () => {
  queueMicrotask(() => navigate('/', true));
  return document.createComment('not found');
};
