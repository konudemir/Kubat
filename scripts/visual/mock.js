const T = require('./fixtures');
// EMPTY_TPL=1: a fresh account without workout templates.
if (process.env.EMPTY_TPL) {
  T.workout_templates = [];
  T.template_exercises = [];
}
function apply(rows, params) {
  let out = rows.slice();
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k)) continue;
    const m = /^(eq|gte|lte|gt|lt|in|is)\.(.*)$/.exec(v); if (!m) continue;
    const [, op, raw] = m; const val = raw === 'true' ? true : raw === 'false' ? false : raw;
    out = out.filter((r) => {
      const x = r[k];
      if (op === 'eq') return String(x) === String(val);
      if (op === 'gte') return String(x) >= String(val);
      if (op === 'lte') return String(x) <= String(val);
      if (op === 'gt') return String(x) > String(val);
      if (op === 'lt') return String(x) < String(val);
      if (op === 'in') return raw.replace(/[()]/g, '').split(',').includes(String(x));
      if (op === 'is') return raw === 'null' ? x === null : true;
      return true;
    });
  }
  const order = params.get('order');
  if (order) { const [col, dir] = order.split('.'); out.sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : String(a[col]) > String(b[col]) ? 1 : 0) * (dir === 'desc' ? -1 : 1)); }
  const lim = params.get('limit'); if (lim) out = out.slice(0, Number(lim));
  return out;
}
module.exports = async function mock(route) {
  const req = route.request(); const url = new URL(req.url());
  const m = /\/rest\/v1\/(\w+)/.exec(url.pathname);
  if (!m) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  // Writes are kept in memory so re-fetches after a sync still show them.
  if (req.method() === 'POST' || req.method() === 'PATCH') {
    let rows = [];
    try {
      const b = JSON.parse(req.postData() || '[]');
      rows = Array.isArray(b) ? b : [b];
    } catch {}
    const table = (T[m[1]] = T[m[1]] || []);
    for (const r of rows) {
      const i = table.findIndex((x) => x.id === r.id);
      if (i >= 0) table[i] = { ...table[i], ...r };
      else table.push(r);
    }
    return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
  }
  if (req.method() === 'DELETE') {
    const idParam = url.searchParams.get('id') || '';
    const ids = idParam.replace(/^(eq|in)\./, '').replace(/[()"]/g, '').split(',');
    if (T[m[1]]) T[m[1]] = T[m[1]].filter((x) => !ids.includes(String(x.id)));
    return route.fulfill({ status: 204, body: '' });
  }
  if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
  const rows = apply(T[m[1]] ?? [], url.searchParams);
  const range = req.headers()['range'];
  let body = rows;
  if (range) { const [a, b] = range.split('-').map(Number); body = rows.slice(a, b + 1); }
  const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(single ? body[0] ?? null : body) });
};
