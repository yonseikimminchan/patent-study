# 화면 폭 360/820/1280: 넘침, 빈 값, 기록 코드 옮기기, 통계
import os
from playwright.sync_api import sync_playwright
from common import *
build(); sv=serve()
OV="[...document.querySelectorAll('main *,#appbar *,footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&!e.closest('.tblwrap')}).slice(0,3).map(e=>e.tagName+'.'+e.className)"
SEED="""()=>{const t=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),act={},ox={};[12,40,0,25,33,80,15,0,22,41,60,18,35,27].forEach((n,i)=>{if(n)act[(t-13+i)+'|aa']=[n,Math.floor(n*.7),Math.floor(n/2),Math.floor(n/3),i%4]});['civil-2~0','civil-2~1','patent-29~0'].forEach((k,i)=>ox[k]=[1,i,i<2?1:0]);localStorage.setItem('ptl-app',JSON.stringify({docs:{act,ox,prog:{r:{'patent:29':2,'civil:2':1},f:{'patent:29':1},last:{lid:'patent',unit:1,t:'제2장 특허요건'}},exam:{m1:{best:62.5,last:58,date:'12/20',wrong:[]}},'n-patent-29':{t:'메모 시험',law:'patent',k:'29',label:'특허법 제29조',ts:1},'g-abc':{r:58,s:1,n:3,law:'patent',k:'52',t:'분할출원',ts:1}}}))}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--no-sandbox'])
    for w,h,sch in ((360,780,'light'),(820,1180,'dark'),(1280,860,'light')):
        c=b.new_context(viewport={'width':w,'height':h},color_scheme=sch,permissions=['clipboard-read','clipboard-write']); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto(U); g.evaluate(SEED); g.reload(); g.wait_for_selector('.lawcard'); bad=[]
        for v in 'home study drill exam past notes me'.split():
            g.evaluate(f"location.hash='{v}'"); g.wait_for_timeout(700); o=g.evaluate(OV); x=g.evaluate('document.documentElement.scrollWidth-innerWidth'); t=g.inner_text('main')
            if o or x>0 or 'undefined' in t or 'NaN' in t: bad.append((v,o,x))
            if v in('home','notes','me'): g.screenshot(path=f'/tmp/p_{v}_{w}.png',full_page=(v=='me'))
        print(w,'bad',bad,'err',er[:3])
        if w==1280:
            g.click('#recout'); g.wait_for_timeout(300); code=g.input_value('#rectx'); print('code',len(code),code[:10]); q=b.new_context(viewport={'width':390,'height':800}).new_page(); q.goto(U+'#me'); q.wait_for_selector('#recin'); q.fill('#recin',code); q.click('#recget'); q.wait_for_timeout(500); print('imported:',q.eval_on_selector_all('.toast','e=>e.map(x=>x.innerText)'),q.evaluate("Object.keys(JSON.parse(localStorage.getItem('ptl-app')).docs)")); q.fill('#recin','PTL1:zz'); q.click('#recget'); q.wait_for_timeout(300); print(q.eval_on_selector_all('.toast','e=>e.map(x=>x.innerText)')[-1])
            q.evaluate("location.hash='study'"); q.wait_for_selector('[data-read]'); q.click('[data-read] >> nth=0'); q.evaluate("location.hash='drill'"); q.wait_for_selector('#drillgo'); q.click('#drillgo'); q.wait_for_selector('[data-dans=O]'); q.click('[data-dans=O]'); q.wait_for_selector('#dnext'); q.evaluate("location.hash='exam'"); q.wait_for_selector('[data-start=m1]'); q.check('input[name=md-m1][value=study]'); q.click('[data-start=m1]'); q.wait_for_selector('.opt'); q.click('[data-opt="0"]'); q.wait_for_selector('.oe'); q.evaluate("location.hash='notes'"); q.wait_for_selector('.bars'); q.click('.bars button:last-child'); print('today:',q.inner_text('#daysay'))
    # 아티팩트용 원본도 그대로 열리는지
    g=b.new_page(viewport={'width':390,'height':844}); er=[]; g.on('pageerror',lambda e:er.append(str(e))); stop(sv); import shutil,tempfile; T=tempfile.mkdtemp(); shutil.copy(f'{R}/src/index.html',T); os.symlink(f'{R}/data',T+'/data'); sv=serve(T); g.goto(U,wait_until='domcontentloaded'); g.wait_for_selector('.lawcard',timeout=20000); g.evaluate("location.hash='notes'"); g.wait_for_selector('#recout'); print('artifact source ok',g.inner_text('#sync'),er); b.close()
stop(sv)
