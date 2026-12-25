import base64,io,subprocess,time,os,sys
from PIL import Image
from playwright.sync_api import sync_playwright
PORT=sys.argv[1];OUT=sys.argv[2];JOBS=[a.split(':') for a in sys.argv[3:]]  # k:mode (mode '-' = animación base)
os.makedirs(OUT+'/tec',exist_ok=True)
srv=subprocess.Popen(['python3','-m','http.server',PORT,'--directory','/tmp/g3'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu','--no-zygote','--ignore-gpu-blocklist'])
  g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://localhost:'+PORT+'/scene_h.html');g.wait_for_function('window.ready',timeout=120000);L=g.evaluate('LIST');dt=g.evaluate('DT')
  for k,m in JOBS:
    m=None if m=='-' else m;f=os.path.join(OUT,(f'tec/{k}-{m}' if m else k)+'.webp');z=480 if m in('bien','mal') else 600
    N=round(L[k]/dt[k]);F=[Image.open(io.BytesIO(base64.b64decode(g.evaluate('([k,t,m])=>draw(k,t,m)',[k,j/N,m]).split(',')[1]))).convert('RGB').resize((z,z),Image.LANCZOS) for j in range(N)]
    F[0].save(f,format='WEBP',save_all=True,append_images=F[1:],duration=round(dt[k]*1000),loop=0,quality=80,method=6);print(k,m,N,os.path.getsize(f)//1024,'KB',flush=True)
  b.close()
finally:srv.kill()
