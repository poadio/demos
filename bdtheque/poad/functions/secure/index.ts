// Portage de backend/api/v1/secure.js (secure: true, middleware auth ORION).
// verify_jwt vérifie la signature ; la clé anon est un jeton valide, donc on
// exige en plus un vrai utilisateur (rôle authenticated).
import { caller } from '@poadio/functions';

export default {
  async fetch(request: Request): Promise<Response> {
    const me = caller(request);
    if (!me || me.role !== 'authenticated') return Response.json({ error: 'AUTH_ERROR' }, { status: 401 });
    const person = new URL(request.url).searchParams.get('person');
    if (!person) return Response.json({ error: 'MISSING PERSON' }, { status: 405 });
    return Response.json({ msg: `Hello ${person}` });
  },
};
