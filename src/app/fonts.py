# 화면과 자료에 나오는 글자만 담은 글꼴을 fonts/에 만듦. 글(조문·해설·화면 문구)이 바뀌면 build.py보다 먼저 실행
# 준비: pip install fonttools brotli --break-system-packages ; npm i --prefix /tmp/fnt @expo-google-fonts/noto-serif-kr @expo-google-fonts/ibm-plex-sans-kr
import glob,os,sys
from fontTools import subset
from fontTools.ttLib import TTFont
A=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(os.path.dirname(A)); E=(sys.argv[1] if len(sys.argv)>1 else '/tmp/fnt')+'/node_modules/@expo-google-fonts/'
T=''.join(open(p,encoding='utf8').read() for p in [f'{R}/src/index.html',*glob.glob(f'{A}/*.js'),f'{A}/note.txt',*glob.glob(f'{R}/data/*.json')])
use=set(T)|set(map(chr,range(0x20,0x7f)))|set('·…‘’“”–—→←↑↓☆★①②③④⑤⑥⑦⑧⑨⑩○◇ㆍ「」『』％×÷≤≥℃□■✓')
ks=set(''.join(bytes([a,b]).decode('euc-kr') for a in range(0xB0,0xC9) for b in range(0xA1,0xFF))) # 메모 입력용 한글 2,350자
os.makedirs(f'{R}/fonts',exist_ok=True)
for pk,d,n,o,cs in (('noto-serif-kr','500Medium','NotoSerifKR_500Medium','serif-500',use),('noto-serif-kr','700Bold','NotoSerifKR_700Bold','serif-700',use),('noto-serif-kr','900Black','NotoSerifKR_900Black','serif-900',use),('ibm-plex-sans-kr','400Regular','IBMPlexSansKR_400Regular','sans-400',use|ks),('ibm-plex-sans-kr','500Medium','IBMPlexSansKR_500Medium','sans-500',use),('ibm-plex-sans-kr','700Bold','IBMPlexSansKR_700Bold','sans-700',use)):
    f=TTFont(f'{E}{pk}/{d}/{n}.ttf'); op=subset.Options(); op.layout_features=['*']; op.flavor='woff2'
    z=subset.Subsetter(op); z.populate(unicodes=[ord(c) for c in cs if c>=' ']); z.subset(f)
    if 'plex' in pk: # OFL: 고친 글꼴에는 'Plex' 이름을 쓰지 않음
        for r in f['name'].names:
            if r.nameID in(1,3,4,6,16): r.string={1:'Study Sans KR',3:'Study Sans KR '+o,4:'Study Sans KR '+o,6:'StudySansKR-'+o,16:'Study Sans KR'}[r.nameID]
    f.flavor='woff2'; f.save(f'{R}/fonts/{o}.woff2'); print(o,os.path.getsize(f'{R}/fonts/{o}.woff2')//1024,'KB')
open(f'{R}/fonts/OFL.txt','w').write('\n\n'.join(open(f'{E}{p}/LICENSE_FONT').read() for p in ('noto-serif-kr','ibm-plex-sans-kr')))
