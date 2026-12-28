import { type AuthError } from '@poadio/client-js';

const formatDelay = (s: number): string => (s < 90 ? `${s} s` : `${Math.ceil(s / 60)} min`);

const WEAK: Record<string, string> = {
  length: 'Mot de passe trop court (8 caractères au moins)',
  characters: 'Le mot de passe doit mélanger les types de caractères demandés',
  pwned: 'Ce mot de passe figure dans des fuites de données connues : choisissez-en un autre',
};

const MESSAGES: Record<string, string> = {
  captcha_failed: 'Vérification anti-robot refusée',
  invalid_credentials: 'Adresse ou mot de passe incorrect',
  email_not_confirmed: 'Adresse pas encore confirmée',
  otp_expired: 'Code invalide ou expiré',
  'weak_password': 'Mot de passe trop faible',
  user_already_exists: 'Un compte existe déjà avec cette adresse',
  email_exists: 'Un compte existe déjà avec cette adresse',
  signup_disabled: 'Les inscriptions sont fermées',
  over_request_rate_limit: 'Trop de tentatives',
  over_email_send_rate_limit: 'Attendez avant de redemander un e-mail',
  smtp_not_configured: 'Le projet ne peut pas envoyer d’e-mails (aucun serveur SMTP)',
  mfa_verification_failed: 'Code incorrect',
  mfa_verification_rejected: 'Trop de codes faux, facteur verrouillé 15 min',
  'same_password': 'Le nouveau mot de passe doit être différent',
  session_missing: 'Pas de session',
  network_error: 'Projet poad injoignable',
};

/** Message lisible pour une erreur du service auth */
export function authMessage(error: AuthError): { title: string; detail?: string } {
  if (error.code === 'weak_password') {
    const reason = error.reasons?.[0];
    return { title: (reason && WEAK[reason]) || MESSAGES['weak_password'], detail: error.message };
  }
  const wait = error.retryAfter ? `Réessayez dans ${formatDelay(error.retryAfter)}.` : undefined;
  return { title: MESSAGES[error.code] ?? error.message, detail: wait };
}
