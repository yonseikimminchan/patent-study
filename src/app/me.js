/* ---------- 앱에서만 쓰는 부분 ---------- */
const go = v => { if (location.hash === '#' + v) render(); else location.hash = '#' + v; };
const sure = (b, t) => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; };

/* ---------- 오프라인 자료와 새 판 ---------- */
const BASE = new URL('./', location.href.split('#')[0]).href;
const MT = {json:'application/json', html:'text/html; charset=utf-8', js:'text/javascript', woff2:'font/woff2', png:'image/png', webp:'image/webp', webmanifest:'application/manifest+json'};
const OFF = {ok:'serviceWorker' in navigator && 'caches' in window && !!(window.crypto && crypto.subtle), act:null, next:null, srv:null, busy:false, pc:0, err:'', nscan:0};
const inst = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (st.view === 'me') render(); bar(); }); addEventListener('appinstalled', () => { ask = null; bar(); });
const mCache = () => caches.open('ptl-meta'), fCache = () => caches.open('ptl-files');
const readM = async n => { const r = await (await mCache()).match(BASE + n); return r ? r.json() : null; };
const writeM = async (n, j) => (await mCache()).put(BASE + n, new Response(JSON.stringify(j)));
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + 'MB';
const sizeG = (m, g) => m ? Object.values(m.f).filter(x => (x[2] === 's') === (g === 's')).reduce((a, x) => a + x[1], 0) : 0;
const haveK = async () => new Set((await (await fCache()).keys()).map(r => r.url));
async function offInit(){
  if (!OFF.ok) return; navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).catch(async e => { if (!(await navigator.serviceWorker.getRegistration().catch(() => null))){ OFF.ok = false; if (st.view === 'me') render(); } });
  OFF.act = await readM('__active'); OFF.next = await readM('__next'); await cntScan(); bar(); if (st.view === 'me') render();
  if (inst() || OFF.act) offRun(); else srvM().then(() => st.view === 'me' && render()).catch(() => {});
}
async function cntScan(){ const m = OFF.act; if (!m) return; const h = await haveK(); OFF.nscan = Object.entries(m.f).filter(([p, x]) => x[2] === 's' && h.has(BASE + p + '?h=' + x[0])).length; }
async function srvM(){ const r = await fetch('files.json?t=' + Date.now(), {cache:'no-store'}); if (!r.ok) throw new Error(r.status); return OFF.srv = await r.json(); }
let offT = 0; const paintO = () => { const e = $('offs'); if (e) e.innerHTML = offS(); };
async function offRun(say){
  if (!OFF.ok || OFF.busy) return; if (!navigator.onLine){ if (say) toast('인터넷에 연결한 뒤 다시 눌러 주세요.'); return; }
  OFF.busy = true; OFF.err = ''; OFF.pc = 0; paintO();
  try {
    const m = await srvM(), h = await haveK(), c = await fCache();
    const want = Object.entries(m.f).filter(([p, x]) => !h.has(BASE + p + '?h=' + x[0])).sort((a, b) => (a[1][2] === 's') - (b[1][2] === 's')), all = want.reduce((a, [, x]) => a + x[1], 0); let got = 0, i = 0, done = false;
    const textLeft = new Set(want.filter(([, x]) => x[2] !== 's').map(([p]) => p));
    const commit = async () => { if (done) return; done = true; if (!OFF.act){ await writeM('__active', m); OFF.act = m; navigator.serviceWorker.controller?.postMessage('fresh'); } else if (OFF.act.v !== m.v){ await writeM('__next', m); OFF.next = m; bar(); } };
    if (!textLeft.size) await commit();
    const one = async () => { while (i < want.length){ const [p, x] = want[i++], k = BASE + p + '?h=' + x[0], r = await fetch(k, {cache:'no-cache'}); if (!r.ok) throw new Error(p + ' ' + r.status); const b = await r.arrayBuffer(); if (await hex(b) !== x[0]) throw new Error('새 자료가 아직 퍼지는 중입니다. 몇 분 뒤 다시 받습니다'); await c.put(k, new Response(b, {headers:{'Content-Type':MT[p.split('.').pop()] || 'application/octet-stream'}})); got += x[1]; OFF.pc = Math.floor(got / all * 100); if (!offT) offT = setTimeout(() => { offT = 0; paintO(); }, 200); if (textLeft.delete(p) && !textLeft.size) await commit(); } };
    await Promise.all(Array.from({length:6}, one));
    const keep = new Set([OFF.act, OFF.next].filter(Boolean).flatMap(q => Object.entries(q.f).map(([p, x]) => BASE + p + '?h=' + x[0]))); for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (say) toast(OFF.next ? '새 내용을 받았습니다.' : want.length ? '모두 받았습니다.' : '이미 최신입니다.');
  } catch(e){ console.warn(e); OFF.err = /새 자료/.test(e.message) ? e.message + '.' : '내려받기가 끊겼습니다. 이어서 받을 수 있습니다.'; if (say) toast(OFF.err); }
  OFF.busy = false; await cntScan(); paintO(); bar();
}
addEventListener('online', () => { if (inst() || OFF.act) offRun(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (inst() || OFF.act) && Date.now() - (OFF.at || 0) > 6e5){ OFF.at = Date.now(); offRun(); } });

addEventListener('unhandledrejection', () => { if (!navigator.onLine) toast('이 자료는 아직 내려받지 않았습니다. 인터넷에 연결해 주세요.'); });

/* ---------- 위쪽 알림 줄 ---------- */
function bar(){
  const e = $('appbar'); if (!e) return; const g = St.uid && recN(guestDocs());
  const v = OFF.next ? ['새 내용이 준비됐습니다.' + (OFF.next.note ? ' ' + OFF.next.note : ''), 'data-apply', '지금 적용'] : St.relog ? ['로그인이 풀렸습니다. 기록은 이 기기에 남아 있습니다.', 'data-me', '다시 로그인'] : g ? [`로그인 없이 쌓은 기록 ${g}개가 이 기기에 있습니다.`, 'data-guest', '내 계정에 합치기'] : !inst() && !lsJ('ptl-noi', 0) ? ['홈 화면에 추가하면 인터넷 없이도 볼 수 있습니다.', 'data-me', '방법 보기'] : null;
  e.hidden = !v; e.innerHTML = v ? `<div class="wrap"><p>${esc(v[0])}</p><span><button class="btn" ${v[1]}="1">${v[2]}</button><button class="btn x" data-barx="1" aria-label="알림 닫기">닫기</button></span></div>` : '';
}

/* ---------- 계정·앱 ---------- */
const FERR = {'auth/invalid-credential':'이메일이나 비밀번호가 맞지 않습니다.', 'auth/wrong-password':'비밀번호가 맞지 않습니다.', 'auth/user-not-found':'가입하지 않은 이메일입니다.', 'auth/email-already-in-use':'이미 가입한 이메일입니다. 로그인해 주세요.', 'auth/weak-password':'비밀번호를 8자 이상으로 정해 주세요.', 'auth/invalid-email':'이메일 주소를 확인해 주세요.', 'auth/too-many-requests':'여러 번 틀려 잠시 막혔습니다. 몇 분 뒤 다시 해 주세요.', 'auth/network-request-failed':'인터넷 연결을 확인해 주세요.', 'auth/admin-restricted-operation':'지금은 새로 가입할 수 없습니다.', 'auth/operation-not-allowed':'이메일 로그인이 아직 켜져 있지 않습니다.', 'auth/password-does-not-meet-requirements':'비밀번호가 정해진 조건에 맞지 않습니다.'};
const ferr = e => { console.warn(e); return FERR[e && e.code] || (navigator.onLine ? '처리하지 못했습니다. 잠시 뒤 다시 해 주세요.' : '인터넷에 연결한 뒤 다시 해 주세요.'); };
const offS = () => { const m = OFF.act, s = m || OFF.srv; if (!OFF.ok) return '<p>이 브라우저에서는 오프라인 저장을 쓸 수 없습니다. Safari나 Chrome에서 열어 주세요.</p>';
  const ns = s ? Object.values(s.f).filter(x => x[2] === 's').length : 0;
  return `<p><b>${OFF.busy && OFF.pc < 100 && !m ? `내려받는 중 ${OFF.pc}%` : m ? '인터넷 없이 볼 수 있습니다' : '아직 내려받지 않았습니다'}</b>${m ? `<span class="mut"> ${esc(m.b)} 판</span>` : ''}</p>
  ${OFF.busy ? `<div class="pgb" role="progressbar" aria-valuenow="${OFF.pc}" aria-valuemin="0" aria-valuemax="100" aria-label="내려받기"><i style="width:${OFF.pc}%"></i></div>` : ''}${OFF.err ? `<p class="mut sm">${esc(OFF.err)}</p>` : ''}
  ${m && OFF.nscan < ns ? `<p class="mut sm">시험지 그림 ${OFF.nscan} / ${ns}장을 저장했습니다. 제59회와 제62회는 문제를 시험지 그림으로 봅니다.</p>` : m ? '<p class="mut sm">조문, 해설, 시험지 그림을 모두 저장했습니다.</p>' : '<p class="mut sm">조문과 하위법령, 해설, 시험지 그림을 한 번에 저장합니다.</p>'}
  <div class="row" style="margin-top:14px"><button class="btn ${m ? '' : 'pri'}" id="offgo" ${OFF.busy ? 'disabled' : ''}>${m ? '새 내용 확인' : `오프라인으로 저장${s ? ` (${mb(sizeG(s) + sizeG(s, 's'))})` : ''}`}</button>${OFF.next ? '<button class="btn gold" data-apply="1">새 내용 적용</button>' : ''}</div>`; };
const instV = () => inst() ? '<p><b>설치되어 있습니다.</b> 홈 화면의 아이콘으로 열면 됩니다.</p>' : ask ? '<p style="margin-bottom:12px">설치하면 주소창 없이 전체 화면으로 열립니다.</p><button class="btn pri" id="insgo">앱 설치</button>' : isIOS ? '<ol class="stp"><li>브라우저의 <b>공유 버튼</b>(네모에서 화살표가 올라가는 모양)을 누릅니다.</li><li>목록을 내려 <b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 누릅니다.</li><li>홈 화면의 아이콘으로 다시 열어 로그인합니다.</li></ol><p class="mut sm">아이폰은 브라우저와 홈 화면 앱의 저장 공간이 다릅니다. 로그인과 내려받기는 홈 화면 앱에서 해 주세요.</p>' : '<ol class="stp"><li>브라우저 메뉴(⋮)를 엽니다.</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누릅니다.</li></ol>';
const pwF = (id, l, ac, n = 6) => `<label>${l}<input class="inp" id="${id}" type="password" autocomplete="${ac}" minlength="${n}" required></label>`;
function acctV(){
  if (!FBC) return '<p><b>계정 기능을 준비하고 있습니다.</b></p><p class="mut">지금은 기록이 이 기기에만 저장됩니다. 계정이 열리면 그대로 옮길 수 있습니다.</p>';
  if (St.uid && !St.relog) return `<p><b>${esc(St.email)}</b></p><p class="mut" id="mesync"></p><div class="row" style="margin-top:14px"><button class="btn pri" id="syncgo">지금 저장</button><button class="btn" id="outgo">로그아웃</button></div>
  <details class="sb"><summary>비밀번호 바꾸기</summary><form id="pwform" class="fm">${pwF('pw0', '지금 비밀번호', 'current-password')}${pwF('pw1', '새 비밀번호 (8자 이상)', 'new-password', 8)}<button class="btn">바꾸기</button></form></details>
  <details class="sb"><summary>계정 지우기</summary><form id="delform" class="fm"><p>계정과 저장된 학습 기록을 모두 지웁니다. 같은 계정으로 쓰는 공인중개사 동차 학습실의 기록도 함께 지워집니다. 되돌릴 수 없습니다.</p>${pwF('pwd', '비밀번호', 'current-password')}<button class="btn gold" id="delgo">계정과 기록 지우기</button></form></details>`;
  const up = st.am2 === 'up' && !St.relog;
  return `${St.relog ? `<p>다시 로그인하면 이 기기의 기록이 이어서 저장됩니다.</p>` : `<div class="filters" role="group" aria-label="계정">${[['in', '로그인'], ['up', '새 계정 만들기']].map(([k, n]) => `<button data-am2="${k}" aria-pressed="${(up ? 'up' : 'in') === k}">${n}</button>`).join('')}</div>`}
  <form id="acform" class="fm"><label>이메일<input class="inp" id="acem" type="email" autocomplete="username" required value="${esc(St.email)}"></label>${pwF('acpw', up ? '비밀번호 (8자 이상)' : '비밀번호', up ? 'new-password' : 'current-password', up ? 8 : 6)}
  ${up ? '<label class="ck"><input type="checkbox" id="ac14" required><span>만 14세 이상입니다.</span></label><label class="ck"><input type="checkbox" id="acok" required><span>개인정보 안내를 읽었고, 개인정보 수집·이용과 국외 이전에 동의합니다.</span></label><p><button type="button" class="lk" data-priv="1">개인정보 안내 보기</button></p>' : ''}<p class="bad" id="acmsg" role="alert"></p>
  <div class="row"><button class="btn pri" id="acgo">${up ? '계정 만들기' : '로그인'}</button>${up ? '' : '<button type="button" class="btn" id="acrs">비밀번호를 잊었습니다</button>'}</div></form>${St.relog ? '' : '<p class="mut sm" style="margin-top:12px">공인중개사 동차 학습실에서 만든 계정으로 그대로 로그인할 수 있습니다. 누구나 무료로 가입할 수 있습니다. 가입하지 않아도 모든 자료를 볼 수 있고, 그때는 기록이 이 기기에만 남습니다.</p>'}${St.relog ? '<div class="row" style="margin-top:10px"><button class="btn" id="outgo">이 계정 쓰지 않기</button></div>' : ''}`;
}
function me(){
  app.innerHTML = `<div class="sec-h" style="margin-top:0"><h2>계정·앱</h2><p>로그인하면 어느 기기에서든 이어서 공부할 수 있습니다</p></div>
  <div class="grid g2m" style="margin-top:20px"><div class="panel"><h3>계정</h3>${acctV()}</div>
  <div class="panel"><h3>오프라인 자료</h3><div id="offs">${offS()}</div></div>
  <div class="panel"><h3>앱 설치</h3>${instV()}</div>
  <div class="panel"><h3>기록 옮기기</h3><p style="margin-bottom:10px">Claude 아티팩트의 <b>내 노트 → 기록 옮기기</b>에서 복사한 코드를 붙여 넣으세요. 지금 기록에 합쳐집니다.</p><textarea class="inp" id="recin" rows="3" aria-label="기록 코드 붙여넣기" placeholder="PTL1:로 시작하는 코드"></textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="recget">기록 합치기</button><button class="btn" id="recout">이 앱의 기록 코드 복사</button></div><textarea class="inp" id="rectx" rows="3" readonly hidden aria-label="기록 코드" style="margin-top:12px;font-size:13px"></textarea></div></div>
  <details class="sb" id="pv" style="margin-top:22px"><summary>개인정보 안내</summary><div class="pv"><p>시행일 2026. 12. 26.</p>
  <h4>무엇을 왜 저장하나요</h4><ul><li>이메일, 비밀번호: 로그인과 비밀번호 재설정</li><li>OX와 모의고사 결과, 회독 표시, 즐겨찾기, 메모, 기출 오답 기록: 기기 사이에서 기록 이어 쓰기</li><li>접속 IP와 브라우저 정보: Google이 로그인 보안을 위해 자동으로 기록</li></ul>
  <h4>다른 앱과 계정을 함께 쓰나요</h4><p>같은 운영자가 만든 공인중개사 동차 학습실과 계정 하나를 함께 씁니다. 학습 기록은 앱마다 따로 저장합니다. 한쪽에서 계정을 지우면 두 앱의 기록이 모두 지워집니다.</p>
  <h4>언제까지 보관하나요</h4><p>계정을 지울 때까지 보관합니다. ‘계정 지우기’를 누르면 바로 지워지고, Google의 백업에서는 180일 안에 지워집니다. 접속 IP 기록은 몇 주 동안 남습니다.</p>
  <h4>누가 처리하나요</h4><p>저장과 로그인은 Google의 Firebase에 맡깁니다. 로그인 정보(이메일, 비밀번호, 접속 IP, 브라우저 정보)는 가입하고 로그인할 때 인터넷으로 <b>미국</b>에 있는 Google 서버에 보내져 위 기간 동안 보관됩니다. 그 밖의 곳에는 주지 않습니다.</p><p>비밀번호는 암호화된 형태로만 저장되어 운영자도 알 수 없습니다. 메모와 학습 기록은 다른 이용자가 볼 수 없습니다.</p>
  <h4>동의하지 않으면</h4><p>동의하지 않아도 됩니다. 가입하지 않고 이 기기에서만 쓸 수 있습니다.</p>
  <h4>내 권리</h4><p>‘기록 코드 복사’로 내 기록을 받아 보고, 앱에서 고치거나 지울 수 있습니다. 만 14세 미만은 가입할 수 없습니다. 메모에는 주민등록번호 같은 민감한 정보를 적지 마세요.</p>
  <h4>운영자와 문의</h4><p>운영자: MECHANISM</p><p>개인정보를 포함한 모든 문의: <a href="mailto:mcksignature@gmail.com">mcksignature@gmail.com</a></p></div></details>`;
  sync();
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.me) return go('me'); if (b.id === 'sync') return go('me');
  if (d.apply){ flush(); return location.reload(); }
  if (d.barx){ const e = $('appbar'); e.hidden = true; if (!OFF.next && !St.relog) lsS('ptl-noi', 1); return; }
  if (d.guest) return takeGuest(); if (d.priv){ const e = $('pv'); e.open = true; return e.scrollIntoView({block:'start', behavior:'smooth'}); }
  if (d.am2){ const em = $('acem')?.value; st.am2 = d.am2; me(); if (em) $('acem').value = em; return; }
  if (b.id === 'offgo') return offRun(1);
  if (b.id === 'insgo' && ask){ ask.prompt(); await ask.userChoice; ask = null; return render(); }
  if (b.id === 'syncgo') return syncNow(1);
  if (b.id === 'acrs'){ const e = $('acem').value.trim(); if (!e) return $('acmsg').textContent = '이메일을 먼저 적어 주세요.'; try { await fbLoad(); await fb.reset(e); $('acmsg').textContent = '가입한 이메일이면 비밀번호를 바꾸는 메일이 갑니다. 스팸함도 확인해 주세요.'; } catch(x){ $('acmsg').textContent = ferr(x); } return; }
  if (b.id === 'outgo'){ if (!St.relog) await syncNow(); if (Object.keys(St.dirty).length && !sure(b, '저장 안 된 기록이 있습니다. 그래도 로그아웃')) return; const u = St.uid; St.uid = null; St.relog = false; try { if (fb) await fb.signOut(); } catch(e){} clearTimeout(svT); svT = 0; lsS(skey(u), null); st.exam = st.rv = null; St.load(null); afterLoad(); return bar(); }
  if (b.id === 'recget'){ const t = $('recin').value.trim(); try { if (!t.startsWith('PTL1:')) throw 0; const u = Uint8Array.from(atob(t.slice(5).replace(/\s/g, '')), c => c.charCodeAt(0)), o = JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); let n = 0; Object.entries(o.d || {}).forEach(([id, x]) => { if (!/^(prog|exam|act|ox|[ng]-[\w.~:@+-]+)$/.test(id)) return; const L = toL(id, x), R = {}; Object.keys(L).forEach(k => R[k] = [1, JSON.stringify(L[k])]); St.join(id, R); St.dirty[id] = 1; }); n = recN(o.d || {}); St.save(); syncNow(); me(); toast(`기록 ${n}개를 합쳤습니다.`); } catch(e){ toast('코드가 맞지 않습니다. 처음부터 끝까지 복사했는지 확인해 주세요.'); } return; }
});
app.addEventListener('submit', async ev => {
  const f = ev.target; if (!/^(acform|pwform|delform)$/.test(f.id)) return; ev.preventDefault(); const b = f.querySelector('button:not([type=button])'), T = b.textContent; b.disabled = true;
  try {
    if (f.id === 'acform'){ const e = $('acem').value.trim(), p = $('acpw').value, up = st.am2 === 'up' && !St.relog; $('acmsg').textContent = ''; if (St.relog && e.toLowerCase() !== St.email.toLowerCase()){ $('acmsg').textContent = '다른 계정으로 들어가려면 먼저 ‘이 계정 쓰지 않기’를 눌러 주세요.'; return; } await fbLoad(); await (up ? fb.signUp(e, p) : fb.signIn(e, p)); lsS('ptl-had', 1); st.am2 = 'in'; if (up) setTimeout(() => { if (St.uid && recN(guestDocs())) takeGuest(); bar(); }, 400); toast(up ? '계정을 만들었습니다.' : '로그인했습니다.'); }
    if (f.id === 'pwform'){ await fbLoad(); await fb.changePw($('pw0').value, $('pw1').value); f.reset(); toast('비밀번호를 바꿨습니다.'); }
    if (f.id === 'delform'){ if (!sure(b, '정말 모두 지우기')) return; await fbLoad(); const u = St.uid; St.busy = true; await fb.remove($('pwd').value); St.busy = false; St.uid = null; St.relog = false; clearTimeout(svT); svT = 0; lsS(skey(u), null); St.load(null); afterLoad(); toast('계정과 기록을 지웠습니다.'); }
  } catch(e){ St.busy = false; const m = f.id === 'acform' ? $('acmsg') : null; m ? m.textContent = ferr(e) : toast(ferr(e)); if (b.dataset.sure){ delete b.dataset.sure; b.textContent = '계정과 기록 지우기'; } }
  finally { b.disabled = false; }
});

