# src/index.html(클로드 아티팩트와 같은 원본) + src/app + data → 저장소 맨 위의 앱
# 쓰기: python3 src/app/build.py [출력폴더]   (출력폴더를 주면 시험용으로 따로 만듦, EMU=1이면 시험용 계정 서버)
import re,os,json,shutil,hashlib,glob,sys,datetime
A=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(os.path.dirname(A)); O=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else R
rd=lambda f:open(f'{A}/{f}',encoding='utf8').read()
s=open(f'{R}/src/index.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a)); s=s.replace(a,b)
cfg=json.loads(rd('firebase.json'))
if os.environ.get('EMU'): cfg={'apiKey':'x','projectId':'demo-rea','appId':'x','emu':'127.0.0.1'}
st=re.sub(r'/\*FBC\*/.*?/\*FBC\*/',lambda m:json.dumps(cfg),rd('st.js'))
a=s.index('/* ---------- store:'); b=s.index('/* ---------- data ---------- */'); s=s[:a]+st+'\n'+s[b:]
a=s.index('/* ---------- boot ---------- */'); s=s[:a]+rd('me.js')+'\n'+s[a:]
r("  St.docs = St.lsGet(); await runLoad();\n  route();\n  connect();","  St.load(lsJ('ptl-uid', null)); await runLoad();\n  route(); connect(); bar(); offInit();")
r("past, notes};","past, notes, me};")
r("const NOTE_TAIL = moveV;","const NOTE_TAIL = () => '';")
r("const RUNK = () => 'ptl-run';","const RUNK = () => 'ptl-run' + (St.uid || '');")
r('data-v="notes">내 노트</a>','data-v="notes">내 노트</a>\n  <a href="#me" data-v="me">계정·앱</a>')
r('<span class="sync" id="sync">저장소 연결 중…</span>','<button class="sync" id="sync" type="button">이 기기에 저장</button>')
r('</div></nav>','</div></nav>\n<div id="appbar" class="appbar" hidden></div>')
s,n=re.subn(r'<meta name="claude:search"[^>]*>\n','<meta name="description" content="변리사 1차 시험을 준비하는 학습 앱. 산업재산권법과 민법개론의 조문, 출제 포인트, OX, 모의고사, 제59~63회 기출 해설을 오프라인에서도 볼 수 있습니다.">\n',s); assert n==1
s=re.sub(r'<link rel="preconnect"[^>]*>\n','',s)
s=s.replace('"IBM Plex Sans KR"','"Study Sans KR"')
F=[('Noto Serif KR',500,'serif-500'),('Noto Serif KR',700,'serif-700'),('Noto Serif KR',900,'serif-900'),('Study Sans KR',400,'sans-400'),('Study Sans KR',500,'sans-500'),('Study Sans KR',700,'sans-700')]
face=''.join(f'@font-face{{font-family:"{n}";font-weight:{w};font-style:normal;font-display:swap;src:url(fonts/{f}.woff2) format("woff2")}}\n' for n,w,f in F)
s,n=re.subn(r'<link href="https://fonts.googleapis[^>]*>\n','<link rel="manifest" href="app.webmanifest">\n<link rel="icon" href="icons/192.png" type="image/png">\n<link rel="apple-touch-icon" href="icons/180.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="변리사 학습실">\n<meta name="theme-color" content="#4b0f1d">\n',s); assert n==1
i=s.index('<style>'); s=s[:i]+'<style>\n'+face+'</style>\n'+s[i:]
i=s.index('</style>\n<footer>'); s=s[:i]+rd('app.css')+s[i:]
# 상태바 띠(iPhone·iPad 홈 화면 앱에서만 보인다. app.css의 #sb)
r('</head>','<script>if(navigator.standalone)document.documentElement.classList.add("ios")</script>\n</head>')
r('<body>\n','<body>\n<div id="sb" aria-hidden="true"></div><script>(()=>{const r=document.documentElement;if(!r.classList.contains("ios"))return;let b=document.getElementById("sb"),c=getComputedStyle(b).backgroundColor;const f=()=>{const n=getComputedStyle(b).backgroundColor;if(n!==c){c=n;const x=b.cloneNode();b.replaceWith(x);b=x}};new MutationObserver(f).observe(r,{attributes:true});matchMedia("(prefers-color-scheme:dark)").addEventListener("change",()=>setTimeout(f,60))})()</script>\n')
assert 'fonts.googleapis' not in s and 'fonts.gstatic' not in s
os.makedirs(O,exist_ok=True); open(f'{O}/index.html','w',encoding='utf8').write(s)
if O!=R:
    for d in ('data','fonts','icons'): shutil.rmtree(f'{O}/{d}',ignore_errors=True); shutil.copytree(f'{R}/{d}',f'{O}/{d}')
    shutil.copy(f'{R}/fb.js',f'{O}/fb.js')
shutil.copy(f'{A}/sw.js',f'{O}/sw.js')
json.dump({"id":"./","name":"변리사 1차 法 학습실","short_name":"변리사 학습실","lang":"ko","start_url":"./","scope":"./","display":"standalone","background_color":"#3a0b16","theme_color":"#4b0f1d","icons":[{"src":"icons/192.png","sizes":"192x192","type":"image/png"},{"src":"icons/512.png","sizes":"512x512","type":"image/png"},{"src":"icons/mask.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(f'{O}/app.webmanifest','w'),ensure_ascii=False,indent=1)
open(f'{O}/.nojekyll','w').close()
L=['index.html','app.webmanifest','fb.js']+[os.path.relpath(p,O) for d in ('icons/*.png','fonts/*.woff2','data/**/*') for p in glob.glob(f'{O}/{d}',recursive=True) if os.path.isfile(p)]
f={}
for q in sorted(L):
    b=open(f'{O}/{q}','rb').read(); f[q]=[hashlib.sha256(b).hexdigest()[:16],len(b),'s' if q.startswith('data/gimg/') else 't']
v=hashlib.sha256(json.dumps(f,sort_keys=True).encode()).hexdigest()[:10]; t=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
json.dump({'v':v,'b':f'{t.year}. {t.month}. {t.day}.','note':rd('note.txt').strip(),'f':f},open(f'{O}/files.json','w'),ensure_ascii=False,separators=(',',':'))
print(v,len(f),'files',sum(x[1] for x in f.values() if x[2]=='t')//1024,'KB text',sum(x[1] for x in f.values() if x[2]=='s')//1024,'KB images')
