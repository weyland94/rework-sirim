/* Rework Sirim - Worker API. Static page is served from /public; /api/* is handled here.
 * Access: one shared PIN (secret ACCESS_PIN) sent as header X-Pin. */
const J = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const BRANDS = ['TORENZOIL', 'POWER UP', 'HI POWER'];

function safeEqual(a, b) {
  a = String(a || ''); b = String(b || '');
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
const txt = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function clean(body) {
  if (!body || typeof body !== 'object') return null;
  let qty = body.qty;
  if (qty === '' || qty == null) qty = null;
  else { qty = Number(qty); if (!Number.isFinite(qty) || qty < 0 || qty > 1e9) return { error: 'Qty must be a number.' }; }
  const brand = txt(body.brand, 40);
  if (brand && !BRANDS.includes(brand)) return { error: 'Unknown brand.' };
  const r = { brand: brand || BRANDS[0], code: txt(body.code, 40), descr: txt(body.desc, 200), qty, batch: txt(body.batch, 60), action: txt(body.action, 200), note: txt(body.note, 300), by: txt(body.by, 40) };
  if (!r.code && !r.descr && r.qty == null) return { error: 'Fill in at least a code, description or qty.' };
  return r;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!env.ACCESS_PIN) return J({ error: 'Server is not configured (ACCESS_PIN missing).' }, 500);
    if (!safeEqual(request.headers.get('x-pin'), env.ACCESS_PIN)) return J({ error: 'Wrong PIN.' }, 401);
    const db = env.DB, path = url.pathname.replace(/\/+$/, ''), m = request.method;
    if (!db) return J({ error: 'Database binding "DB" is missing on this Worker. Check wrangler.toml and Settings > Bindings.' }, 500);
    const now = () => new Date().toISOString();
    try {
      const bump = db.prepare("UPDATE meta SET v = v + 1 WHERE k = 'version'");
      if (path === '/api/ping') {
        await db.prepare("SELECT 1 FROM meta LIMIT 1").first();
        return J({ ok: true });
      }
      if (path === '/api/version' && m === 'GET') {
        const r = await db.prepare("SELECT v FROM meta WHERE k = 'version'").first();
        return J({ version: r ? r.v : 0 });
      }
      if (path === '/api/rows' && m === 'GET') {
        const [rows, ver] = await db.batch([
          db.prepare('SELECT id, brand, code, descr AS "desc", qty, batch, action, note, updated_by AS "by", updated_at AS at FROM rows ORDER BY id'),
          db.prepare("SELECT v FROM meta WHERE k = 'version'"),
        ]);
        return J({ version: ver.results[0] ? ver.results[0].v : 0, rows: rows.results });
      }
      if (path === '/api/rows' && m === 'POST') {
        const r = clean(await request.json().catch(() => null));
        if (!r || r.error) return J({ error: (r && r.error) || 'Bad request.' }, 400);
        const res = await db.batch([
          db.prepare('INSERT INTO rows (brand, code, descr, qty, batch, action, note, updated_by, updated_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(r.brand, r.code, r.descr, r.qty, r.batch, r.action, r.note, r.by, now()),
          bump,
        ]);
        return J({ ok: true, id: res[0].meta.last_row_id });
      }
      const mm = path.match(/^\/api\/rows\/(\d+)$/);
      if (mm && m === 'PUT') {
        const r = clean(await request.json().catch(() => null));
        if (!r || r.error) return J({ error: (r && r.error) || 'Bad request.' }, 400);
        const res = await db.batch([
          db.prepare('UPDATE rows SET brand=?, code=?, descr=?, qty=?, batch=?, action=?, note=?, updated_by=?, updated_at=? WHERE id=?').bind(r.brand, r.code, r.descr, r.qty, r.batch, r.action, r.note, r.by, now(), Number(mm[1])),
          bump,
        ]);
        return J({ ok: true, changed: res[0].meta.changes });
      }
      if (mm && m === 'DELETE') {
        const res = await db.batch([db.prepare('DELETE FROM rows WHERE id = ?').bind(Number(mm[1])), bump]);
        return J({ ok: true, changed: res[0].meta.changes });
      }
      return J({ error: 'Not found.' }, 404);
    } catch (e) {
      return J({ error: 'Server error: ' + (e && e.message || e) }, 500);
    }
  },
};
