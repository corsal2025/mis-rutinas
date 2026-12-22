"""Genera animaciones WebP. Uso: python render.py [parte total]"""
import base64,io,subprocess,time,os,sys
from PIL import Image
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'out');i,n=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (0,1)
port=8030+i;srv=subprocess.Popen(['python3','-m','http.server',str(port),'--directory',HERE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  g=b.new_page();g.goto(f'http://localhost:{port}/scene_h.html');g.wait_for_function('window.ready',timeout=60000);L=g.evaluate('LIST');dt=g.evaluate('DT')
  J=[(k,None) for k in L]+[(k,m) for k in g.evaluate('TEC') for m in('ang','bien','mal')]
  for k,m in J[i::n]:
    f=os.path.join(OUT,(f'tec/{k}-{m}' if m else k)+'.webp');z=360 if m in('bien','mal') else 480
    if os.path.exists(f):continue
    N=round(L[k]/dt[k]);F=[Image.open(io.BytesIO(base64.b64decode(g.evaluate('([k,t,m])=>draw(k,t,m)',[k,j/N,m]).split(',')[1]))).convert('RGB').resize((z,z),Image.LANCZOS) for j in range(N)]
    F[0].save(f+'.tmp',format='WEBP',save_all=True,append_images=F[1:],duration=round(dt[k]*1000),loop=0,quality=66,method=4);os.rename(f+'.tmp',f);print(k,m,N,os.path.getsize(f)//1024,'KB',flush=True)
  b.close()
finally:srv.kill()
