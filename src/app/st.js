/* ---------- store: 항목마다 고친 시각을 붙여 기기끼리 합침 ---------- */
const FBC = /*FBC*/null/*FBC*/;
const lsJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } };
const lsS = (k, v) => { try { v === undefined || v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ toast('이 기기의 저장 공간이 부족합니다.'); return false; } };
const WHOLE = id => /^[ng]-/.test(id);
const toL = (id, o) => { if (o === undefined || o === null) return {}; if (WHOLE(id)) return {_:o}; if (id !== 'prog') return {...o}; const L = {}; Object.entries(o.r || {}).forEach(([k, v]) => L['r/' + k] = v); Object.entries(o.f || {}).forEach(([k, v]) => L['f/' + k] = v); if (o.last) L.last = o.last; return L; };
const ofL = (id, L) => { const ks = Object.keys(L); if (WHOLE(id)) return L._; if (!ks.length) return undefined; if (id !== 'prog') return {...L}; const o = {r:{}, f:{}, last:L.last || null}; ks.forEach(k => { if (k[1] === '/') o[k[0]][k.slice(2)] = L[k]; }); return o; };
/* 한 항목 합치기: [시각, 값(JSON) 또는 null(지움)]. 늦게 고친 쪽을 쓰되 맞힌·틀린 횟수는 큰 값을 지킴 */
function mergeL(id, a, b){
  if (!a) return b; if (!b) return a;
  const [n, o] = a[0] > b[0] || (a[0] === b[0] && String(a[1]) >= String(b[1])) ? [a, b] : [b, a];
  if (n[1] === null || o[1] === null || n[1] === o[1]) return n;
  const x = JSON.parse(n[1]), y = JSON.parse(o[1]), kd = id.split('-')[0];
  if (kd === 'ox'){ x[0] = Math.max(x[0], y[0]); x[1] = Math.max(x[1], y[1]); }
  else if (id === 'act') x.forEach((v, i) => x[i] = Math.max(v, y[i] || 0));
  else if (id === 'exam') x.best = Math.max(x.best || 0, y.best || 0);
  else return n;
  return [n[0], JSON.stringify(x)];
}
const St = {docs:{}, clk:{}, sh:{}, dirty:{}, cur:null, hi:0, uid:null, email:'', relog:false, last:0, busy:false, err:'', seq:{}};
const GUEST = 'ptl-app', skey = u => u ? 'ptl-u-' + u : GUEST;
St.get = (id, d) => St.docs[id] ?? d;
St.save = () => lsS(skey(St.uid), {docs:St.docs, clk:St.clk, dirty:St.dirty, cur:St.cur, hi:St.hi, email:St.email, last:St.last});
St.load = uid => { const s = lsJ(skey(uid), {}); St.uid = uid || null; St.docs = s.docs || {}; St.clk = s.clk || {}; St.dirty = s.dirty || {}; St.cur = s.cur || null; St.hi = s.hi || 0; St.email = s.email || ''; St.last = s.last || 0; St.err = ''; St.sh = {}; Object.entries(St.docs).forEach(([id, o]) => { const L = toL(id, o), t = St.sh[id] = {}, c = St.clk[id] ||= {}; Object.keys(L).forEach(k => { t[k] = JSON.stringify(L[k]); c[k] ||= 1; }); }); lsS('ptl-uid', uid || null); };
St.del = id => St.put(id, undefined);
St.tick = () => St.hi = Math.max(Date.now(), St.hi + 1);
St.put = (id, obj) => {
  if (obj === undefined) delete St.docs[id]; else St.docs[id] = obj;
  const L = toL(id, obj), sh = St.sh[id] ||= {}, c = St.clk[id] ||= {}, t = St.tick(); let ch = false;
  for (const k in L){ const j = JSON.stringify(L[k]); if (sh[k] !== j){ sh[k] = j; c[k] = t; ch = true; } }
  for (const k in sh) if (!(k in L)){ delete sh[k]; c[k] = t; ch = true; }
  if (!ch) return; St.dirty[id] = 1; St.seq[id] = (St.seq[id] || 0) + 1; St.saveSoon(); pushSoon();
};
let svT = 0; St.saveSoon = () => { if (!svT) svT = setTimeout(() => { svT = 0; St.save(); }, 60); };
const flush = () => { if (svT){ clearTimeout(svT); svT = 0; St.save(); } };
St.leaves = id => { const o = {}, c = St.clk[id] || {}, s = St.sh[id] || {}; for (const k in c) o[k] = [c[k], s[k] ?? null]; return o; };
/* 다른 기기 기록 R을 이 기기에 합침. 돌려주는 값: 화면이 바뀌는지, 이 기기가 더 앞선 항목이 있는지 */
St.join = (id, R) => {
  const c = St.clk[id] ||= {}, s = St.sh[id] ||= {}; let ch = false, ahead = false;
  for (const k in R){ const m = mergeL(id, k in c ? [c[k], s[k] ?? null] : null, R[k]); St.hi = Math.max(St.hi, m[0]); if (m[0] !== R[k][0] || m[1] !== R[k][1]) ahead = true; if (m[1] !== (s[k] ?? null)){ ch = true; if (m[1] === null) delete s[k]; else s[k] = m[1]; } c[k] = m[0]; }
  for (const k in c) if (!(k in R)) ahead = true;
  if (ch){ const L = {}; for (const k in s) L[k] = JSON.parse(s[k]); const o = ofL(id, L); if (o === undefined) delete St.docs[id]; else St.docs[id] = o; }
  return [ch, ahead];
};
const unionL = (id, A, B) => { const o = {...A}; for (const k in B) o[k] = mergeL(id, o[k], B[k]); return o; };

/* ---------- 계정 ---------- */
let fb = null, fbP = null, pT = 0;
const fbLoad = () => fbP ||= import('./fb.js').then(m => { fb = m.start(FBC); fb.onUser(onUser); return fb; }).catch(e => { fbP = null; throw e; });
const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const syncT = () => !St.uid ? '이 기기에 저장' : St.relog ? '다시 로그인 필요' : St.busy ? '저장 중' : !navigator.onLine ? '오프라인, 연결되면 저장' : St.err ? '저장 대기' : Object.keys(St.dirty).length ? '곧 저장' : '계정에 저장됨';
function sync(){ const b = $('sync'); if (b) b.textContent = syncT(); const m = $('mesync'); if (m) m.textContent = syncT() + (St.last ? `, 마지막 저장 ${ago(St.last)}` : ''); }
const idle = () => !st.exam && !st.drill && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
function onUser(u){
  if (!u){ if (St.uid){ St.relog = true; sync(); bar(); if (st.view === 'me') render(); } return; }
  St.relog = false;
  if (St.uid !== u.uid){ flush(); St.load(u.uid); st.exam = st.rv = null; afterLoad(); }
  St.email = u.email; St.save(); syncNow(); bar(); if (st.view === 'me') render();
}
function afterLoad(){ sync(); render(); }
function pushSoon(){ sync(); if (!St.uid) return; clearTimeout(pT); pT = setTimeout(() => syncNow(), Math.max(2e4, 12e4 - (Date.now() - St.last))); } // 무료 사용량을 아끼려고 2분에 한 번. 화면을 벗어나면 바로 저장
async function syncNow(say){
  if (!FBC || !St.uid || St.relog || St.busy) return; if (!navigator.onLine){ sync(); if (say) toast('인터넷에 연결되면 저장합니다.'); return; }
  St.busy = true; St.err = ''; sync(); const uid = St.uid; let ch = false;
  try {
    await fbLoad(); if (!(await fb.ready()) || fb.uid() !== uid) return;
    const got = await fb.pull(uid, St.cur); if (St.uid !== uid) return;
    got.docs.forEach(d => { const [c, a] = St.join(d.id, d.l); if (c) ch = true; if (a) St.dirty[d.id] = 1; else delete St.dirty[d.id]; });
    St.cur = got.cur || St.cur; St.save();
    for (const id of Object.keys(St.dirty)){ const q = St.seq[id] || 0, M = await fb.push(uid, id, R => unionL(id, R, St.leaves(id))); if (St.uid !== uid) return; const [c] = St.join(id, M); if (c) ch = true; if ((St.seq[id] || 0) === q) delete St.dirty[id]; }
    St.last = Date.now(); St.save(); if (say) toast('저장했습니다.');
  } catch(e){ console.warn(e); St.err = String(e && e.code || e); if (say) toast('저장하지 못했습니다. 잠시 뒤 다시 시도합니다.'); }
  finally { St.busy = false; sync(); }
  if (ch && idle()) render();
}
/* 로그인 없이 쌓은 기록 */
const guestDocs = () => { const g = lsJ(GUEST, {}); return g.docs || {}; };
function takeGuest(){ const g = lsJ(GUEST, {}); Object.entries(g.docs || {}).forEach(([id, o]) => { const L = toL(id, o), c = (g.clk || {})[id] || {}, R = {}; Object.keys(L).forEach(k => R[k] = [c[k] || 1, JSON.stringify(L[k])]); St.join(id, R); St.dirty[id] = 1; }); lsS(GUEST, null); St.save(); afterLoad(); syncNow(); }
function connect(){
  if (!FBC) return sync(); sync();
  if (St.uid || lsJ('ptl-had', 0)) fbLoad().catch(() => sync());
  addEventListener('online', () => { sync(); fbLoad().then(() => syncNow()).catch(() => {}); }); addEventListener('offline', () => sync());
  document.addEventListener('visibilitychange', () => { flush(); if (document.visibilityState === 'visible') syncNow(); else if (Object.keys(St.dirty).length) syncNow(); });
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 18e4);
}
addEventListener('pagehide', flush);

