# 오프라인 저장, 인터넷 없이 열기, 새 판 받기
import shutil,time,os
from playwright.sync_api import sync_playwright
from common import *
shutil.rmtree('/tmp/ptl-prof',ignore_errors=True); build(); sv=serve(); errs=[]
def pe(g): g.on('pageerror',lambda e:errs.append(str(e)))
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/ptl-prof',executable_path=CH,args=['--no-sandbox'],viewport={'width':390,'height':844},has_touch=True); g=c.new_page(); pe(g)
    g.goto(U); g.wait_for_selector('.lawcard'); g.wait_for_timeout(800); print('bar:',g.inner_text('#appbar').replace('\n',' | '))
    g.click('[data-me]'); g.wait_for_selector('#offgo'); g.wait_for_timeout(600); g.screenshot(path='/tmp/p_me390.png',full_page=True); t=time.time(); g.click('#offgo'); g.wait_for_function("document.querySelector('#offs').innerText.includes('모두 저장했습니다')",timeout=90000); print('saved',round(time.time()-t,1),'s |',g.inner_text('#offs').replace('\n',' | '))
    g.evaluate("location.hash='past'"); g.wait_for_selector('[data-start=g61]'); g.check('input[name=md-g61][value=exam]'); g.click('[data-start=g61]'); g.wait_for_selector('.opt'); g.click('[data-opt="2"]'); g.wait_for_timeout(200)
    stop(sv); c.set_offline(True); g.close(); print('--- 인터넷 끊고 다시 열기'); g=c.new_page(); pe(g); g.goto(U); g.wait_for_selector('.lawcard'); print('fonts',g.evaluate("(async()=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.status=='loaded').length})()"),'| resume:',g.inner_text('.gcta >> nth=0').replace('\n',' | '))
    g.click('.gcta a[href="#exam"]'); g.wait_for_selector('.opt.sel'); print('exam resumed, picked',g.inner_text('.opt.sel span >> nth=0'),g.inner_text('#clock')); g.click('#exquit'); g.click('#exquit'); g.wait_for_selector('.gset')
    for v,k in (('study','.art'),('drill','#drillform'),('exam','.exset'),('notes','.bars')): g.evaluate(f"location.hash='{v}'"); g.wait_for_selector(k)
    g.evaluate("location.hash='study'"); g.wait_for_selector('.lawtabs')
    for l in ('patent','tm','design','extra','civil'): g.click(f'[data-lid={l}]'); g.wait_for_selector('.art')
    g.click('[data-lid=patent]'); g.wait_for_selector('[data-sub]'); g.click('[data-sub] >> nth=0'); g.wait_for_selector('.subbox details'); print('sub-law ok')
    g.evaluate("location.hash='past'"); g.wait_for_selector('[data-pv="59|ip"]'); g.click('[data-pv="59|ip"]'); g.wait_for_selector('.qimg img'); g.wait_for_function("(()=>{const i=document.querySelector('.qimg img');return i.complete&&i.naturalWidth>100})()",timeout=8000); print('scan image offline ok')
    print('--- 새 판'); sp=f'{R}/src/index.html'; src=open(sp,encoding='utf8').read(); np=f'{R}/src/app/note.txt'; nt=open(np,encoding='utf8').read()
    try: open(sp,'w',encoding='utf8').write(src.replace('<h2>내 노트</h2>','<h2>내 노트 새판</h2>')); open(np,'w',encoding='utf8').write('시험용 안내'); build()
    finally: open(sp,'w',encoding='utf8').write(src); open(np,'w',encoding='utf8').write(nt)
    sv=serve(); rq=[]; g.on('request',lambda r:rq.append(r.url)); c.set_offline(False); g.wait_for_function("document.querySelector('#appbar').innerText.includes('새 내용')",timeout=30000); print('bar:',g.inner_text('#appbar').replace('\n',' | ')); print('받은 파일:',[r.split('/')[-1][:24] for r in rq if '?h=' in r])
    g.click('[data-apply]'); g.wait_for_timeout(1500); g.evaluate("location.hash='notes'"); g.wait_for_selector('.bars'); print('applied:','새판' in g.inner_text('main')); print('errors',errs[:5]); c.close()
stop(sv)
