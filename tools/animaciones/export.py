import pickle,json,numpy as np,base64,io
from PIL import Image,ImageEnhance,ImageFilter
from scipy.spatial import cKDTree
m=pickle.load(open('m.pkl','rb'));V,VT,F,B=m['V'],m['VT'],m['F'],m['B'];D='/tmp/mh/n_makehuman-data/package/public/data/';P=D+'proxies/'
SC=.0955;Q,M,fs,uv,md=m['suit'];sh=m['shoe'];y0=sh[0][:,1].min()
fix=lambda X:(X-np.array([0,y0,0]))*SC
comps=sorted(m['comp'].values(),key=lambda v:-len(v));shirt=set(comps[0]);pants=set(comps[1])
def verts(P_,M_,faces,uvs):
  key={};a=[];tri=[]
  for f in faces:
    q=[]
    for v,t in f:
      if (v,t) not in key:key[(v,t)]=len(a);a.append((v,t))
      q.append(key[(v,t)])
    for k in range(1,len(q)-1):tri.append((q[0],q[k],q[k+1]))
  vi=[x[0] for x in a];return P_[vi].copy(),M_[vi].copy(),uvs[[x[1] for x in a]].copy(),tri,np.array(vi)
def clip(P_,M_,U,tri,h):
  P_=list(P_);M_=list(M_);U=list(U);out=[];ed={}
  def cut(a,b):
    k=(min(a,b),max(a,b))
    if k not in ed:
      t=(h-P_[a][1])/(P_[b][1]-P_[a][1]);ed[k]=len(P_);P_.append(P_[a]+(P_[b]-P_[a])*t);M_.append(M_[a]*(1-t)+M_[b]*t);U.append(U[a]+(U[b]-U[a])*t)
    return ed[k]
  for t in tri:
    r=[]
    for i in range(3):
      a,b=t[i],t[(i+1)%3];ia,ib=P_[a][1]>=h,P_[b][1]>=h
      if ia:r.append(a)
      if ia!=ib:r.append(cut(a,b))
    for k in range(1,len(r)-1):out.append((r[0],r[k],r[k+1]))
  return np.array(P_),np.array(M_),np.array(U),out
def norms(P_,tri,grp=None):
  t=np.array(tri);n=np.cross(P_[t[:,1]]-P_[t[:,0]],P_[t[:,2]]-P_[t[:,0]]);r=np.round(P_,3);_,inv=np.unique(r,axis=0,return_inverse=True);inv=inv.reshape(-1);N=np.zeros((inv.max()+1,3))
  for i in range(3):np.add.at(N,inv[t[:,i]],n)
  N=N[inv];return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def pack(P_,M_,U,tri,N=None):
  tri=np.array(tri);used=np.unique(tri);mp=-np.ones(len(P_),int);mp[used]=np.arange(len(used));P_,M_,U=P_[used],M_[used],U[used];N=N[used] if N is not None else norms(P_,mp[tri]);tri=mp[tri]
  ix=np.argsort(-M_,1)[:,:4];w=np.take_along_axis(M_,ix,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9)
  r=lambda a,d:np.round(a,d).reshape(-1).tolist()
  return dict(pos=r(fix(P_),5),nor=r(N,4),uv=r(U,5),tri=tri.reshape(-1).tolist(),si=ix.reshape(-1).tolist(),sw=r(w,4))
out={}
# polera
Ps,Ms,Us,Ts,_=verts(Q,M,[f for f in fs if f[0][0] in shirt],uv);Ps,Ms,Us,Ts=clip(Ps,Ms,Us,Ts,1.72);Ns=norms(Ps,Ts);Ps=Ps+Ns*.05;out['shirt']=pack(Ps,Ms,Us,Ts,Ns)
# short deportivo a partir de la malla del cuerpo
bi={b['n']:i for i,b in enumerate(m['bones'])}
FB=[f for g,f in F if g=='body'];H=-2.35;Pp,Mp,Up,Tp,_=verts(V,B,[f for f in FB if all(-3.4<V[a][1]<2.75 and abs(V[a][0])<2.7 for a,_ in f)],VT)
def lap(P_,tri,n,w):
  _,inv=np.unique(np.round(P_,3),axis=0,return_inverse=True);inv=inv.reshape(-1);K=inv.max()+1;C=np.zeros((K,3));C[inv]=P_;e=np.array([(inv[t[i]],inv[t[(i+1)%3]]) for t in tri for i in range(3)]);e=np.vstack([e,e[:,::-1]]);dg=np.bincount(e[:,0],minlength=K)[:,None]
  for _ in range(n):
    A_=np.zeros((K,3));np.add.at(A_,e[:,0],C[e[:,1]]);C=C*(1-w)+w*A_/np.maximum(dg,1)
  return C[inv]
n0=norms(Pp,Tp);Pp=lap(Pp,Tp,14,.6)+n0*.2
Pp,Mp,Up,Tp=clip(Pp,Mp,Up,Tp,H);Pp2,Mp2,Up2,Tp2=clip(Pp*[1,-1,1],Mp,Up,[t[::-1] for t in Tp],-2.12);Pp,Mp,Up,Tp=Pp2*[1,-1,1],Mp2,Up2,[t[::-1] for t in Tp2]
k=np.clip((1.0-Pp[:,1])/3.3,0,1)[:,None];cx=np.sign(Pp[:,0:1])*(1.1+np.clip((1.15-Pp[:,1:2])/4.26,0,1)*.42);ctr=np.hstack([cx,Pp[:,1:2],0*cx+.1]);rad=(Pp-ctr)*[1,0,1];rad/=np.maximum(np.linalg.norm(rad,axis=1,keepdims=True),1e-6);inn=np.where(np.sign(Pp[:,0:1])*rad[:,0:1]<-.2,.3,1.)
Pp=Pp+rad*k*.26*inn;Np=norms(Pp,Tp)
for sd in 'LR':
  for a in('lowerleg01.','lowerleg02.'):Mp[:,bi['upperleg02.'+sd]]+=Mp[:,bi[a+sd]];Mp[:,bi[a+sd]]=0
out['short']=pack(Pp,Mp,Up,Tp,Np)
for n in('shoe','hair','eye','brow','lash'):
  X=m[n];a=verts(X[0],X[1],X[2],X[3]);out[n]=pack(*a[:4])
# cuerpo sin lo cubierto
Fb=[f for g,f in F if g=='body'];bv=np.array(sorted({a for f in Fb for a,_ in f}))
def border(P_,tri):
  r=np.round(P_,3);_,inv=np.unique(r,axis=0,return_inverse=True);inv=inv.reshape(-1);c={}
  for t in tri:
    for i in range(3):
      a,b=inv[t[i]],inv[t[(i+1)%3]];c[(min(a,b),max(a,b))]=c.get((min(a,b),max(a,b)),0)+1
  s={v for e,n in c.items() if n==1 for v in e};first={v:i for i,v in reversed(list(enumerate(inv)))};return P_[[first[v] for v in s]]
bs=border(Ps,Ts);bs=bs[bs[:,1]>2.2];bp=border(Pp,Tp);bp=bp[bp[:,1]<-1.5];op=cKDTree(np.vstack([bs,bp]))
cl=cKDTree(np.vstack([Ps,Pp]));dc,_=cl.query(V);do,_=op.query(V);st=sh[0][:,1].max();print('borde',len(bs),len(bp),'zapato alto',st)
hid=((dc<.62)&(do>np.where(V[:,1]>2.5,.75,.42))&(V[:,1]>H)&(V[:,1]<6.9)&(np.abs(V[:,0])<3.4)&~((V[:,1]<2)&(np.abs(V[:,0])>2.6)))|(V[:,1]<st-.35)
Fb=[f for f in Fb if not all(hid[a] for a,_ in f)];Pb,Mb,Ub,Tb,vi=verts(V,B,Fb,VT);full=norms(V[bv],[tuple(np.searchsorted(bv,x)) for g,f in F if g=='body' for x in [(f[0][0],f[1][0],f[2][0]),(f[0][0],f[2][0],f[3][0])][:len(f)-2]]);NV=np.zeros_like(V);NV[bv]=full;out['body']=pack(Pb,Mb,Ub,Tb,NV[vi])
out['bones']=[dict(n=b['n'],p=b['p'],h=fix(b['h']).round(5).tolist(),t=fix(b['t']).round(5).tolist()) for b in m['bones']]
def img(im,q=None):
  b=io.BytesIO();im.save(b,'PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
I=lambda p:Image.open(D+p)
S='proxies/clothes/male_casualsuit06/textures/male_casualsuit06_'
ao=I(S+'ao.png').convert('L');df=I(S+'diffuse.png').convert('RGB')
def tint(c,k=.45):
  a=np.asarray(ao.resize((1024,1024),3),float)/255;a=1-(1-a)*k;return Image.fromarray((a[:,:,None]*np.array(c)).clip(0,255).astype(np.uint8))
def cloth(c,k):
  rg=np.random.default_rng(3);a=np.asarray(ao.resize((1024,1024),3),float)/255;a=np.clip(1-(1-a)*k,0,1)
  L=np.asarray(df.resize((1024,1024),3).convert('L').filter(ImageFilter.GaussianBlur(2)),float);L=np.clip(L/np.percentile(L,85),.6,1.08);L=L*.5+.5
  n=rg.normal(0,1,(1024,1024));from_=__import__('scipy.ndimage',fromlist=['x']);n=from_.gaussian_filter(n,(1.6,.5));n/=n.std();f=1+n*.055
  return Image.fromarray(((a*L*f)[:,:,None]*np.array(c)).clip(0,255).astype(np.uint8))
out['tex']=dict(skin=img(I('skins/young_caucasian_male/textures/young_lightskinned_male_diffuse2.png').convert('RGB').resize((2048,2048),3)),shirt=img(cloth((38,74,172),.95)),short=img(tint((38,42,52),.35)),nrm=img(I(S+'normal.png').convert('RGB')),hair=img(I('proxies/hair/short02/textures/short02_diffuse.png').convert('RGBA')))
s=np.asarray(I('proxies/clothes/shoes05/textures/shoes05_diffuse.png').convert('RGBA'),float).copy() if 0 else np.asarray(I('proxies/clothes/shoes02/textures/shoes02_diffuse.png').convert('RGBA'),float).copy()
g=s[:,:,:3].mean(2,keepdims=True);s[:,:,:3]=(g-g.mean())*.55+205;out['tex']['shoe']=img(Image.fromarray(s.clip(0,255).astype(np.uint8)).convert('RGB').filter(ImageFilter.GaussianBlur(.6)))
import glob
def first(p):return sorted(glob.glob(D+p))
print(first('proxies/eyes/HighPolyEyes/**/*'),first('proxies/eyes/HighPolyEyes/*/*'),first('proxies/eyebrows/eyebrow001/*/*'),first('proxies/eyelashes/eyelashes02/*/*'),first('eyes/*'))
for n,p in(('eye','proxies/eyes/HighPolyEyes/*/*'),('brow','proxies/eyebrows/eyebrow001/*/*'),('lash','proxies/eyelashes/eyelashes02/*/*')):
  f=[x for x in first(p) if x.endswith('.png')]
  if f:out['tex'][n]=img(Image.open(([x for x in f if 'brown' in x]or f)[0]).convert('RGBA'))
json.dump(out,open('/tmp/g3/human.json','w'));print({k:(len(v['pos'])//3,len(v['tri'])//3) for k,v in out.items() if isinstance(v,dict) and 'pos' in v},list(out['tex']))
