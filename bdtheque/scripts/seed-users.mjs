// Utilisateurs de test et leur collection (exemplaires), par l'API publique :
// inscription (mailer_autoconfirm actif en local), puis écriture des
// exemplaires sous RLS, avec le jeton de chaque utilisateur.
//   node --env-file=.env.local scripts/seed-users.mjs [nombre=50] [exemplaires=200]
// Le premier compte (admin@bdtheque.test) reçoit le rôle ADMIN par SQL
// (voir README) ; les autres ont GUEST (public.app_settings.auth_strategy).
const { POAD_URL, POAD_ANON_KEY, POAD_TEST_PASSWORD } = process.env;
if (!POAD_URL || !POAD_ANON_KEY || !POAD_TEST_PASSWORD) throw new Error('POAD_URL, POAD_ANON_KEY et POAD_TEST_PASSWORD attendus (.env)');
const n = Number(process.argv[2] ?? 50);
const perUser = Number(process.argv[3] ?? 200);
const h = (token) => ({ apikey: POAD_ANON_KEY, authorization: `Bearer ${token ?? POAD_ANON_KEY}`, 'content-type': 'application/json' });

const login = async (email) => {
  let r = await fetch(`${POAD_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: h(), body: JSON.stringify({ email, password: POAD_TEST_PASSWORD }) });
  if (r.status === 400) {
    r = await fetch(`${POAD_URL}/auth/v1/signup`, { method: 'POST', headers: h(), body: JSON.stringify({ email, password: POAD_TEST_PASSWORD }) });
  }
  const body = await r.json();
  if (!r.ok || !body.access_token) throw new Error(`${email} : ${r.status} ${JSON.stringify(body).slice(0, 200)}`);
  return body.access_token;
};

const albums = Number(await (await fetch(`${POAD_URL}/rest/v1/albums/count`, { headers: h() })).json());
if (!Number.isInteger(albums) || albums < perUser) throw new Error(`catalogue vide ou trop petit : ${albums}`);
const emails = ['admin@bdtheque.test', ...Array.from({ length: n - 1 }, (_, i) => `lecteur${String(i + 1).padStart(3, '0')}@bdtheque.test`)];
let rows = 0;
for (const [i, email] of emails.entries()) {
  const token = await login(email);
  const ids = new Set();
  while (ids.size < perUser) ids.add(1 + Math.floor(Math.random() * albums));
  const etats = ['neuf', 'tres bon', 'bon', 'moyen', 'abime'];
  const values = [...ids].map((album_id) => ({ album_id, etat: etats[album_id % 5], lu: Math.random() < 0.7, note: Math.random() < 0.5 ? 1 + Math.floor(Math.random() * 5) : null }));
  const r = await fetch(`${POAD_URL}/rest/v1/exemplaires`, { method: 'PUT', headers: h(token), body: JSON.stringify({ values, onConflict: ['owner_id', 'album_id'], ignoreDuplicates: true }) });
  if (!r.ok) throw new Error(`${email} exemplaires : ${r.status} ${(await r.text()).slice(0, 200)}`);
  rows += (await r.json()).count;
  if ((i + 1) % 10 === 0) console.log(`${i + 1}/${emails.length} utilisateurs`);
}
console.log(`${emails.length} utilisateurs, ${rows} exemplaires`);
