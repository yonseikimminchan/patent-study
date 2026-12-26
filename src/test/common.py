# 시험 공통: 앱을 임시 폴더에 빌드해 127.0.0.1에서 엶. 준비: pip install playwright --break-system-packages, 크롬
import http.server,functools,threading,subprocess,sys,os,tempfile
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D=os.path.join(tempfile.gettempdir(),'ptl-app'); U='http://127.0.0.1:8123/patent-study/'; CH=os.environ.get('CHROME','/usr/bin/google-chrome')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','max-age=0'); super().end_headers()
    def translate_path(self,p):
        p=p.split('?')[0].split('#')[0]; return super().translate_path(p[len('/patent-study'):] or '/') if p.startswith('/patent-study') else '/nope'
class S(http.server.ThreadingHTTPServer): allow_reuse_address=True; daemon_threads=True
def serve(d=D):
    s=S(('127.0.0.1',8123),functools.partial(H,directory=d)); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
def stop(s): s.shutdown(); s.server_close()
def build(**e): print('build',subprocess.run([sys.executable,f'{R}/src/app/build.py',D],check=True,capture_output=True,text=True,env={**os.environ,**e}).stdout.strip())
READY="#app .grid, #app .sec-h, #app .studywrap"
