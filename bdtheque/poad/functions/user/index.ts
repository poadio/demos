// Portage de GET /api/user (shared/modules/auth.js) : la fiche public.users
// de l'appelant et ses rôles (public.profil), lus sous RLS.
import { caller, poadFromRequest } from '@poadio/functions';

export default {
  async fetch(request: Request, env: Record<string, string>): Promise<Response> {
    const me = caller(request);
    if (!me || me.role !== 'authenticated') return Response.json({ error: 'AUTH_ERROR' }, { status: 401 });
    const poad = poadFromRequest(request, env as never);
    const { data, error } = await poad.from('users').findOne({
      where: { orion_id: me.id },
      include: { profil: { include: { role: true } } },
    });
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!data) return Response.json({ err: 'NOT FOUND' }, { status: 403 });
    const roles = (data.profil ?? []).map((p: { role?: { name: string } }) => p.role?.name).filter(Boolean);
    return Response.json({ email: data.email, orion_id: data.orion_id, roles, info: data.info ?? {}, sub: me.id });
  },
};
