// Couvertures : une image SVG (~1 Kio) par série dans le bucket public
// « couvertures » (series/<id>.svg), envoyée par admin@bdtheque.test
// (rôle ADMIN : seules ses écritures passent la politique du bucket).
//   node --env-file=.env.local scripts/seed-storage.mjs
const { POAD_URL, POAD_ANON_KEY, POAD_TEST_PASSWORD } = process.env;
const r = await fetch(`${POAD_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: POAD_ANON_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@bdtheque.test', password: POAD_TEST_PASSWORD }) });
const { access_token: token } = await r.json();
if (!token) throw new Error(`connexion admin refusée : ${r.status}`);
const h = { apikey: POAD_ANON_KEY, authorization: `Bearer ${token}` };
// Par pages de 1000 : le service data ramène sans le dire un limit plus grand à POAD_DATA_MAX_ROWS (1000)
const series = [];
for (let offset = 0; ; offset += 1000) {
  const page = await (await fetch(`${POAD_URL}/rest/v1/series?select=["id","titre","genre"]&order=["id"]&limit=1000&offset=${offset}`, { headers: h })).json();
  series.push(...page);
  if (page.length < 1000) break;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (s) => {
  const hue = (s.id * 47) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="hsl(${hue} 60% 45%)"/>` +
    `<rect x="20" y="20" width="260" height="70" fill="#fff" opacity=".9"/><text x="150" y="62" font-family="sans-serif" font-size="18" text-anchor="middle">${esc(s.titre).slice(0, 28)}</text>` +
    `<circle cx="150" cy="230" r="80" fill="hsl(${(hue + 180) % 360} 70% 60%)"/><text x="150" y="370" font-family="sans-serif" font-size="16" fill="#fff" text-anchor="middle">${s.genre}</text></svg>`;
};
let ok = 0;
for (let i = 0; i < series.length; i += 20) {
  await Promise.all(series.slice(i, i + 20).map(async (s) => {
    const res = await fetch(`${POAD_URL}/storage/v1/object/couvertures/series/${s.id}.svg`, { method: 'PUT', headers: { ...h, 'content-type': 'image/svg+xml' }, body: svg(s) });
    if (!res.ok) throw new Error(`series/${s.id}.svg : ${res.status} ${(await res.text()).slice(0, 200)}`);
    ok++;
  }));
}
console.log(`${ok} couvertures envoyées`);
