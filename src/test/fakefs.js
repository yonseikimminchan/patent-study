// 시험용 가짜 Firestore REST (lite가 쓰는 batchGet, commit, runQuery만). 규칙: 토큰의 uid == 경로의 uid
const http = require('http'); const D = new Map(); let clock = Date.now() * 1000, calls = {};
const ts = () => { clock = Math.max(clock + 1, Date.now() * 1000); return new Date(clock / 1000).toISOString().replace(/\.(\d{3})Z$/, (_, m) => '.' + m + String(clock % 1000).padStart(3, '0') + 'Z'); };
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, val = v => v && (v.timestampValue !== undefined ? v.timestampValue.replace(/\.(\d+)Z$/, (_, d) => '.' + d.padEnd(9, '0') + 'Z').replace(/:(\d\d)Z$/, ':$1.000000000Z') : v.stringValue);
http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
  const H = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'*', 'Content-Type':'application/json'};
  if (q.method === 'OPTIONS'){ r.writeHead(204, H); return r.end(); } if (q.url === '/__stat'){ r.writeHead(200, H); return r.end(JSON.stringify({calls, n:[...D.keys()]})); }
  const m = q.url.split('?')[0].split(':').pop(), o = JSON.parse(b || '{}'), tk = (q.headers.authorization || '').replace(/^Bearer /, ''); let uid = null; try { uid = JSON.parse(Buffer.from(tk.split('.')[1], 'base64url')).user_id; } catch(e){} calls[m] = (calls[m] || 0) + 1;
  const ok = p => { const u = (p.match(/documents\/users\/([^/]+)/) || [])[1]; return uid && u === uid; }, out = (c, j) => { r.writeHead(c, H); r.end(JSON.stringify(j)); }, deny = () => out(403, {error:{code:403, status:'PERMISSION_DENIED', message:'denied'}});
  if (m === 'batchGet'){ if (!o.documents.every(ok)) return deny(); const t = ts(); return out(200, o.documents.map(n => D.has(n) ? {found:D.get(n), readTime:t} : {missing:n, readTime:t})); }
  if (m === 'commit'){ const W = o.writes || []; if (!W.every(w => ok(w.update ? w.update.name : w.delete || w.verify))) return deny();
    for (const w of W){ const n = w.update ? w.update.name : w.delete || w.verify, c = D.get(n), p = w.currentDocument || {}; if ((p.exists === false && c) || (p.exists === true && !c) || (p.updateTime && (!c || val({timestampValue:c.updateTime}) !== val({timestampValue:p.updateTime})))) return out(409, {error:{code:409, status:'ABORTED', message:'conflict'}}); }
    const t = ts(); W.forEach(w => { if (w.delete) return D.delete(w.delete); if (!w.update) return; const f = {...w.update.fields}; (w.updateTransforms || []).forEach(x => f[x.fieldPath] = {timestampValue:t}); D.set(w.update.name, {name:w.update.name, fields:f, createTime:t, updateTime:t}); }); return out(200, {commitTime:t, writeResults:W.map(() => ({updateTime:t}))}); }
  if (m === 'runQuery'){ const par = decodeURIComponent(q.url.split('/v1/')[1].split(':runQuery')[0]); if (!ok(par + '/')) return deny(); const s = o.structuredQuery, pre = par + '/' + s.from[0].collectionId + '/'; let L = [...D.values()].filter(d => d.name.startsWith(pre));
    const w = s.where && s.where.fieldFilter; if (w) L = L.filter(d => cmp(val(d.fields[w.field.fieldPath]), val(w.value)) > 0); L.sort((a, b) => cmp(val(a.fields.t), val(b.fields.t))); const l = s.limit && (s.limit.value ?? s.limit); if (l) L = L.slice(0, l); const t = ts(); return out(200, L.length ? L.map(d => ({document:d, readTime:t})) : [{readTime:t}]); }
  out(404, {error:{code:404, status:'NOT_FOUND', message:q.url}});
}); }).listen(8080, '127.0.0.1');
