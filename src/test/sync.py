# 계정: 가입, 두 기기 합치기, 로그아웃, 비밀번호, 탈퇴(두 앱 기록 모두). 인증은 Firebase 에뮬레이터, 저장은 fakefs.js(가짜 Firestore)
# 준비: npm i --prefix $FBT firebase-tools, $FBT/firebase.json = {"emulators":{"auth":{"port":9099,"host":"127.0.0.1"},"ui":{"enabled":false},"singleProjectMode":false}}, 자바 필요 없음
import subprocess,time,json,urllib.request,urllib.error,os,signal
from playwright.sync_api import sync_playwright
from common import *
FBT=os.environ.get('FBT','/home/claude/fbt'); build(EMU='1'); sv=serve(); N=subprocess.DEVNULL; HERE=os.path.dirname(os.path.abspath(__file__))
P=[subprocess.Popen(['node',HERE+'/fakefs.js'],stdout=N,stderr=N,start_new_session=True),subprocess.Popen(['npx','firebase','emulators:start','--only','auth','--project','demo-rea'],cwd=FBT,stdout=open('/tmp/au.log','w'),stderr=subprocess.STDOUT,start_new_session=True)]
def wait(u):
    for _ in range(80):
        try: urllib.request.urlopen(u,timeout=2); return
        except urllib.error.HTTPError: return
        except Exception: time.sleep(.5)
    raise SystemExit('no '+u)
stat=lambda: json.load(urllib.request.urlopen('http://127.0.0.1:8080/__stat'))
try:
    wait('http://127.0.0.1:9099/'); wait('http://127.0.0.1:8080/__stat'); T='test-pass-1'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=CH,args=['--no-sandbox']); errs=[]
        def dev(n):
            c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+' PE '+str(e))); g.on('console',lambda m:errs.append(n+' '+m.text[:200]) if m.type in('error','warning') and 'ERR_' not in m.text else None); g.goto(U); g.wait_for_selector('.lawcard'); return c,g
        def store(g): g.wait_for_timeout(200); return g.evaluate("(()=>{const u=JSON.parse(localStorage.getItem('ptl-uid'));return JSON.parse(localStorage.getItem(u?'ptl-u-'+u:'ptl-app')||'{}')})()")
        def read(g,n,k=1): # 특허법 첫 단원의 n번째 조문을 k번 회독
            g.evaluate("location.hash='study'"); g.wait_for_selector('[data-read]')
            for _ in range(k): g.click(f'[data-read] >> nth={n}'); g.wait_for_timeout(60)
        def me(g): g.evaluate("location.hash='me'"); g.wait_for_selector('.g2m')
        def syn(g): me(g); g.wait_for_selector('#syncgo'); g.click('#syncgo'); g.wait_for_function("document.querySelector('#mesync').innerText.startsWith('계정에 저장됨')",timeout=15000)
        def up(g,m): me(g); g.click('[data-am2=up]'); g.fill('#acem',m); g.fill('#acpw',T); g.check('#acok'); g.check('#ac14'); g.click('#acgo'); g.wait_for_selector('#syncgo',timeout=15000)
        cA,A=dev('A'); read(A,0); print('guest',store(A)['docs']['prog']['r']); up(A,'a@example.com'); A.wait_for_timeout(1500); print('signup',A.inner_text('#mesync'),'|',store(A)['docs']['prog']['r'],'| guest left',A.evaluate("localStorage.getItem('ptl-app')")); syn(A); A.screenshot(path='/tmp/p_acct.png',full_page=True)
        cB,B=dev('B'); me(B); B.fill('#acem','a@example.com'); B.fill('#acpw','wrong-one'); B.click('#acgo'); B.wait_for_function("document.querySelector('#acmsg').innerText"); print('wrong pw:',B.inner_text('#acmsg')); B.fill('#acpw',T); B.click('#acgo'); B.wait_for_selector('#syncgo',timeout=15000); B.wait_for_timeout(1500); print('B got',store(B)['docs']['prog']['r'])
        for g in (A,B): me(g); g.click('#offgo'); g.wait_for_function("document.querySelector('#offs').innerText.includes('모두 저장했습니다')",timeout=60000)
        for c in (cA,cB): c.set_offline(True)
        read(A,1); read(A,2,2); read(B,2); read(B,3)
        B.evaluate("location.hash='past'"); B.wait_for_selector('#gform'); B.select_option('#g-r','58'); B.fill('#g-n','3'); B.fill('#g-t','분할출원 시기'); B.click('#gform button[type=submit]'); B.wait_for_selector('[data-gdel]')
        cA.set_offline(False); A.wait_for_timeout(600); syn(A); cB.set_offline(False); B.wait_for_timeout(600); syn(B); syn(A); a,z=store(A)['docs'],store(B)['docs']; print('A',a['prog']['r'],[k for k in a if k[0]=='g']); print('B',z['prog']['r']); print('두 기기 같음:',all(a.get(k)==z.get(k) for k in set(a)|set(z)))
        A.evaluate("location.hash='past'"); A.wait_for_selector('[data-gdel]'); A.click('[data-gdel]'); A.click('[data-gdel]'); A.wait_for_timeout(300); syn(A); syn(B); print('지운 기록 전파:',[k for k in store(B)['docs'] if k[0]=='g'])
        cC,C=dev('C'); up(C,'c@example.com'); syn(C); print('다른 계정:',list(store(C)['docs']))
        A.reload(); A.wait_for_selector('.g2m'); A.wait_for_selector('#syncgo'); print('새로고침 뒤 로그인 유지',A.inner_text('#sync')); B.click('#outgo'); B.wait_for_selector('#acform'); print('로그아웃 뒤 남은 키',B.evaluate("Object.keys(localStorage)"))
        A.evaluate("document.querySelectorAll('.g2m details').forEach(d=>d.open=true)"); A.fill('#pw0',T); A.fill('#pw1','test-pass-2'); A.click('#pwform button'); A.wait_for_timeout(1200); print('비번:',A.eval_on_selector_all('.toast','e=>e.map(x=>x.innerText)'))
        # 공인중개사 쪽 기록이 있는 계정이면 함께 지워지는지
        uid=A.evaluate("JSON.parse(localStorage.getItem('ptl-uid'))"); tok=json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x',json.dumps({'email':'a@example.com','password':'test-pass-2','returnSecureToken':True}).encode(),{'Content-Type':'application/json'})))['idToken']
        name=f'projects/demo-rea/databases/(default)/documents/users/{uid}/s/prog'; urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8080/v1/projects/demo-rea/databases/(default)/documents:commit',json.dumps({'writes':[{'update':{'name':name,'fields':{'j':{'stringValue':'{}'}}}}]}).encode(),{'Authorization':'Bearer '+tok})); own=lambda:[n.split('/users/')[1].split('/',1)[1] for n in stat()['n'] if uid in n]; print('지우기 전',own())
        A.fill('#pwd','test-pass-2'); A.click('#delgo'); A.wait_for_timeout(200); A.click('#delgo'); A.wait_for_selector('#acform',timeout=10000); print('지운 뒤',own(),'| calls',stat()['calls']); print('errors',errs[:10]); b.close()
finally:
    for x in P:
        try: os.killpg(x.pid,signal.SIGTERM)
        except Exception: pass
    stop(sv)
