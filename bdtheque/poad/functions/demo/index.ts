// Portage du job BullMQ backend/jobs/demo.js. Une étape « function » d'un flow
// appelle cette fonction en POST avec ses params (clé service_role).
// job.log -> console.log (puits de logs, function=demo) ; job.updateProgress n'a pas d'équivalent.
import { caller } from '@poadio/functions';

export default {
  async fetch(request: Request): Promise<Response> {
    if (caller(request)?.role !== 'service_role') return Response.json({ error: 'réservé aux flows' }, { status: 403 });
    const data = await request.json().catch(() => ({}));
    console.log('LOG : ' + JSON.stringify(data));
    // L'étape du flow envoie { message: input.name } (World par défaut)
    const who = typeof data?.message === 'string' && data.message.trim() ? data.message.trim() : 'world';
    return Response.json({ status: 'success', message: `hello ${who}` });
  },
};
