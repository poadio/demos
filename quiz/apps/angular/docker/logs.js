// njs (module JavaScript de nginx) : journaux du navigateur vers la sortie du
// conteneur, au format commun de poad. Même nettoyage que scripts/logs.mjs en
// développement : niveau connu, message coupé, jetons masqués, attributs
// choisis, chemin sans query string. Le navigateur ne choisit jamais le
// service : c'est le nom d'application (POAD_APP, sinon /etc/poad-app relevé au build).
var fs = require('fs');

var LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
var ATTRS = ['path', 'route', 'user_id', 'role', 'session', 'stack', 'event', 'status', 'url', 'detail', 'duration_ms'];
var APP_RE = /^[a-z][a-z0-9-]{0,62}$/;
var cached = null;

function service() {
  if (cached) return cached;
  var name = process.env.POAD_APP || '';
  if (!APP_RE.test(name)) {
    try {
      name = fs.readFileSync('/etc/poad-app', 'utf8').trim();
    } catch (e) {
      name = '';
    }
  }
  cached = APP_RE.test(name) ? name : 'web';
  return cached;
}

function mask(text) {
  return String(text)
    .replace(/eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+/g, '[jwt]')
    .replace(/\b(access_token|refresh_token|token|apikey|api_key|password|secret|code|jwt|nonce)=([^&\s"']+)/gi, '$1=[masked]')
    .replace(/\b(Bearer)\s+[A-Za-z0-9._~+\/-]+=*/g, '$1 [masked]');
}

function clip(s, n) {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

function entry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  var msg = typeof raw.msg === 'string' ? raw.msg.replace(/\s+/g, ' ').trim() : '';
  if (!msg) return null;
  var ts = typeof raw.ts === 'string' && !isNaN(Date.parse(raw.ts)) ? new Date(raw.ts).toISOString() : new Date().toISOString();
  var out = { ts: ts, level: LEVELS.indexOf(raw.level) >= 0 ? raw.level : 'info', service: service(), msg: clip(mask(msg), 2000), source: 'browser' };
  var attrs = raw.attrs && typeof raw.attrs === 'object' ? raw.attrs : {};
  for (var i = 0; i < ATTRS.length; i++) {
    var key = ATTRS[i];
    var v = attrs[key];
    if (v === undefined || v === null) continue;
    var value = typeof v === 'number' || typeof v === 'boolean' ? v : clip(mask(String(v)), key === 'stack' ? 2000 : 500);
    if (key === 'path' || key === 'route' || key === 'url') value = String(value).split(/[?#]/)[0];
    out[key] = value;
  }
  return out;
}

function ingest(r) {
  if (r.method !== 'POST') return r.return(405);
  var lines = [];
  try {
    var parsed = JSON.parse(r.requestText || '');
    var list = Array.isArray(parsed) ? parsed.slice(0, 50) : [parsed];
    for (var i = 0; i < list.length; i++) {
      var e = entry(list[i]);
      if (e) lines.push(JSON.stringify(e));
    }
  } catch (err) {
    /* corps illisible : ignoré */
  }
  r.variables.poad_lines = lines.join('\n');
  r.return(204);
}

export default { service: service, ingest: ingest };
