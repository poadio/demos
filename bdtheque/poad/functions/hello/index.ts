// Portage de backend/api/v1/hello.js : API ouverte, sans jeton.
// Le cadriciel répondait 405 quand person manque ; on garde le même code
// pour ne pas changer le contrat des clients existants.
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') return Response.json({ error: 'METHOD NOT ALLOWED' }, { status: 405 });
    const person = new URL(request.url).searchParams.get('person');
    if (!person) return Response.json({ error: 'MISSING PERSON' }, { status: 405 });
    return Response.json({ msg: `Hello ${person}` });
  },
};
