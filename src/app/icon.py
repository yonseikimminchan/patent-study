# 앱 아이콘: 학습실의 法 문장(버건디 바탕, 금박 글자). 준비: pip install playwright, 크롬
import base64,os
from playwright.sync_api import sync_playwright
A=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(os.path.dirname(A)); os.makedirs(f'{R}/icons',exist_ok=True)
F=base64.b64encode(open(f'{R}/fonts/serif-900.woff2','rb').read()).decode()
def html(px,k,rad): return f'''<style>@font-face{{font-family:S;font-weight:900;src:url(data:font/woff2;base64,{F})}}body{{margin:0;background:transparent}}</style><svg width="{px}" height="{px}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="120" rx="{rad}" fill="#4b0f1d"/><g transform="translate(60 60) scale({k}) translate(-60 -60)"><circle cx="60" cy="60" r="54" fill="#3a0b16" stroke="#c9a456" stroke-width="3"/><circle cx="60" cy="60" r="47" fill="none" stroke="#c9a456" stroke-width="1.2"/><text x="60" y="82" text-anchor="middle" font-size="62" font-weight="900" fill="#f2d892" font-family="S">法</text></g></svg>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    for n,px,k,rad in (('192',192,.94,24),('512',512,.94,24),('180',180,.88,0),('mask',512,.72,0)):
        g=b.new_page(viewport={'width':px,'height':px}); g.set_content(html(px,k,rad)); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=f'{R}/icons/{n}.png',omit_background=True)
    b.close()
