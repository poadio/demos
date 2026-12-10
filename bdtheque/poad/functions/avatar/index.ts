// Portage de GET /api/avatar. L'original utilisait @multiavatar/multiavatar ;
// ici une identicône 5x5 tirée du SHA-256 de l'adresse, sans dépendance.
import { caller } from '@poadio/functions';

export default {
  async fetch(request: Request): Promise<Response> {
    const me = caller(request);
    if (!me?.email) return Response.json({ error: 'AUTH_ERROR' }, { status: 401 });
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(me.email)));
    const color = `hsl(${(hash[0]! * 360) / 256} 55% 50%)`;
    let cells = '';
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 3; x++)
        if (hash[1 + y * 3 + x]! & 1) {
          cells += `<rect x="${x * 10 + 5}" y="${y * 10 + 5}" width="10" height="10"/>`;
          if (x < 2) cells += `<rect x="${(4 - x) * 10 + 5}" y="${y * 10 + 5}" width="10" height="10"/>`;
        }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#f2f2f2"/><g fill="${color}">${cells}</g></svg>`;
    return new Response(svg, { headers: { 'content-type': 'image/svg+xml' } });
  },
};
