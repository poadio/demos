import { redirect } from 'next/navigation';

/** Une URL inconnue ramène à l'accueil (comme le starter Angular) */
export default function NotFound() {
  redirect('/');
}
