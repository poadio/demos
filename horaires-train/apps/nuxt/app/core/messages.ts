import type { AuthError } from '@poadio/client-js';
import type { MessageKey, Translate } from '~/i18n';

const formatDelay = (s: number): string => (s < 90 ? `${s} s` : `${Math.ceil(s / 60)} min`);

/** Message lisible pour une erreur du service auth, dans la langue de l'application */
export function authMessage(error: AuthError, t: Translate): { title: string; detail?: string } {
  const known = (key: string): string | null => {
    const text = t(key as MessageKey);
    return text === key ? null : text;
  };
  if (error.code === 'weak_password') {
    const reason = error.reasons?.[0];
    return { title: (reason && known(`auth.weak.${reason}`)) || t('auth.err.weak_password'), detail: error.message };
  }
  const wait = error.retryAfter ? t('auth.retry', { delay: formatDelay(error.retryAfter) }) : undefined;
  return { title: known(`auth.err.${error.code}`) ?? error.message, detail: wait };
}
