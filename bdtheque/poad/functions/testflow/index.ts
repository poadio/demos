// Portage de backend/api/v1/testflow.js : sys.flow.run("helloworldFlow", { name: "James Bond" }).
// Le flow a un déclencheur client ouvert à tous (comme l'API d'origine, secure: false).
import { poadFromRequest } from '@poadio/functions';

export default {
  async fetch(request: Request, env: Record<string, string>): Promise<Response> {
    const poad = poadFromRequest(request, env as never);
    const { data, error } = await poad.flows.run('helloworld-flow', { name: 'James Bond' });
    if (error) {
      console.error('flow non déclenché', { message: error.message });
      return Response.json({ message: 'Erreur serveur' }, { status: 500 });
    }
    console.log('flow déclenché', { run_id: data?.run_id });
    return Response.json({ message: 'Workflow déclenché avec succès', run_id: data?.run_id });
  },
};
