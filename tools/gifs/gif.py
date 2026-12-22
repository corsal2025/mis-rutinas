"""Genera las animaciones 3D. Uso (en tools/gifs): npm i three@0.170.0 && pip install playwright pillow numpy && python gif.py"""
import base64,io,subprocess,time,os
from PIL import Image
import numpy as np
def snap(im):
  a=np.array(im);a[a.min(2)>243]=255;return Image.fromarray(a)
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','..','gifs','')
srv=subprocess.Popen(['python3','-m','http.server','8020','--directory',HERE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://localhost:8020/scene.html');g.wait_for_function('window.ready');L=g.evaluate('LIST');tot=0;sheet=[]
  for k,T in L.items():
    n=round(T/.06);F=[]
    for i in range(n):F.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([k,t])=>draw(k,t)',[k,i/n]).split(',')[1]))).convert('RGB').resize((320,320),Image.LANCZOS));F[-1]=snap(F[-1])
    st=Image.new('RGB',(320*4,320));[st.paste(F[i*n//4],(i*320,0)) for i in range(4)]
    a=np.array(st).reshape(-1,3);a=a[a.min(1)<250];a=np.vstack([a,np.full((len(a)//12,3),255,np.uint8)]);w=320;a=a[:len(a)//w*w].reshape(-1,w,3);pal=Image.fromarray(a).quantize(80,method=Image.Quantize.MEDIANCUT,kmeans=2);Q=[f.quantize(palette=pal,dither=Image.Dither.NONE) for f in F]
    Q[0].save(OUT+k+'.gif',save_all=True,append_images=Q[1:],duration=60,loop=0,disposal=1);z=os.path.getsize(OUT+k+'.gif');tot+=z;print(k,n,z//1024,'KB')
    im=Image.open(OUT+k+'.gif')
    for q in (.12,.45):im.seek(int(im.n_frames*q));sheet.append(im.convert('RGB').resize((230,230)))
  print('total',tot//1024);W=Image.new('RGB',(230*8,230*((len(sheet)+7)//8)),'white')
  for i,m in enumerate(sheet):W.paste(m,((i%8)*230,(i//8)*230))
  W.save(os.path.join(HERE,'muestra.png'));b.close()
finally:srv.kill()
