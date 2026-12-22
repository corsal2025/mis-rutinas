import json,re,numpy as np,os,glob,base64,io
from PIL import Image,ImageFilter,ImageEnhance
from scipy.spatial import cKDTree
D='/tmp/mh/n_makehuman-data/package/public/data/';T='/tmp/mh/makehuman_t/'
V=[];VT=[];F=[];g=None
for l in open('base.obj'):
  p=l.split()
  if not p:continue
  if p[0]=='v':V.append([float(x) for x in p[1:4]])
  elif p[0]=='vt':VT.append([float(x) for x in p[1:3]])
  elif p[0]=='g':g=p[1]
  elif p[0]=='f':F.append((g,[tuple(int(a or 0)-1 for a in q.split('/')[:2]) for q in p[1:]]))
V=np.array(V);VT=np.array(VT)
def tgt(name,w):
  f=[x for x in glob.glob('/tmp/mh/**/targets/macrodetails/**/'+name+'.target',recursive=True)]
  assert f,name
  for l in open(f[0]):
    if l[0]=='#' or not l.strip():continue
    a=l.split();V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
tgt('caucasian-male-young',1)
tgt('universal-male-young-averagemuscle-averageweight',.35);tgt('universal-male-young-maxmuscle-averageweight',.65)
for n in ('male-young-maxmuscle-averageweight-idealproportions',):
  try:tgt(n,.6)
  except AssertionError as e:print('no',e)
sk=json.load(open('default.mhskel'));W=json.load(open('default_weights.mhw'))['weights']
J={k:V[np.array(v)].mean(0) for k,v in sk['joints'].items()}
names=[];
def visit(n):
  names.append(n)
  for k,b in sk['bones'].items():
    if b['parent']==n:visit(k)
[visit(k) for k,b in sk['bones'].items() if not b['parent']]
bi={n:i for i,n in enumerate(names)}
bones=[{'n':n,'p':bi.get(sk['bones'][n]['parent'],-1),'h':J[sk['bones'][n]['head']],'t':J[sk['bones'][n]['tail']]} for n in names]
B=np.zeros((len(V),len(names)))
for n,l in W.items():
  for i,w in l:B[i,bi[n]]=w
s=B.sum(1,keepdims=True);nz=s[:,0]>0;B[nz]/=s[nz]
def top4(M):
  ix=np.argsort(-M,1)[:,:4];w=np.take_along_axis(M,ix,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);return ix,w
def mesh(P,M,faces,uv):  # faces: list of polygons [(v,t)]
  key={};vs=[];ts=[];tri=[]
  for f in faces:
    q=[]
    for a in f:
      if a not in key:key[a]=len(vs);vs.append(a[0]);ts.append(uv[a[1]])
      q.append(key[a])
    for k in range(1,len(q)-1):tri.append([q[0],q[k],q[k+1]])
  ix,w=top4(M[vs]);return {'v':vs,'pos':P[vs],'uv':np.array(ts),'tri':np.array(tri),'si':ix,'sw':w}
def proxy(path):
  d=json.load(open(path));P=np.array(d['vertices']).reshape(-1,3);md=d['metadata']
  ref=np.array(d['ref_vIdxs']);w=np.array(d['weights'],float);o=np.array(d['offsets'],float)
  if ref.ndim==1:ref=np.stack([ref]*3,1);w=np.stack([w,0*w,0*w],1)
  w=w.reshape(len(ref),-1);Q=(V[ref]*w[:,:,None]).sum(1)+o;M=(B[ref]*w[:,:,None]).sum(1);M=np.maximum(M,0);M/=np.maximum(M.sum(1,keepdims=True),1e-9)
  # legacy face parser
  f=d['faces'];uv=np.array(d['uvs'][0]).reshape(-1,2);i=0;fs=[]
  while i<len(f):
    t=f[i];i+=1;q=t&1;n=4 if q else 3;vi=f[i:i+n];i+=n
    if t&2:i+=1
    ti=None
    if t&8:ti=f[i:i+n];i+=n
    if t&16:i+=1
    if t&32:i+=n
    if t&64:i+=1
    if t&128:i+=n
    fs.append([(a,b) for a,b in zip(vi,ti)])
  return Q,M,fs,uv,md
P=D+'proxies/'
suit=proxy(P+'clothes/male_casualsuit06/male_casualsuit06.json');shoe=proxy(P+'clothes/shoes06/shoes06.json')
hair=proxy(P+'hair/short02/short02.json');eye=proxy(glob.glob(P+'eyes/HighPolyEyes/*.json')[0]);brow=proxy(P+'eyebrows/eyebrow001/eyebrow001.json');lash=proxy(glob.glob(P+'eyelashes/eyelashes02/*.json')[0])
print('suit y',suit[0].min(0),suit[0].max(0),'body',V[:13380].min(0),V[:13380].max(0),suit[4].get('license'),hair[4].get('license'))
# componentes de la prenda: polera y pantalón
Q,M,fs,uv,md=suit
par=list(range(len(Q)))
def fd(a):
  while par[a]!=a:par[a]=par[par[a]];a=par[a]
  return a
for f in fs:
  for a in f[1:]:par[fd(a[0])]=fd(f[0][0])
comp={}
for i in range(len(Q)):comp.setdefault(fd(i),[]).append(i)
for c,v in sorted(comp.items(),key=lambda x:-len(x[1]))[:8]:print('comp',len(v),Q[v].min(0).round(2),Q[v].max(0).round(2),'uv',)
np.save('dbg.npy',np.array([0]))
hip=J['upperleg01.L____head'];knee=J['lowerleg01.L____head'];ank=J['foot.L____head'];sh=J['upperarm01.L____head'];el=J['lowerarm01.L____head'];wr=J['wrist.L____head']
print('hip',hip,'knee',knee,'ank',ank,'sh',sh,'el',el,'wr',wr,'f3',J['finger3-1.L____head'],J['finger3-3.L____tail'])
n=np.linalg.norm;print('thigh',n(hip-knee),'shin',n(knee-ank),'ua',n(sh-el),'fa',n(el-wr),'palm',n(wr-J['finger3-1.L____head']),'torso',sh[1]-hip[1],'floor',V[:13380,1].min(),'shoefloor',shoe[0][:,1].min())
import pickle;pickle.dump(dict(V=V,VT=VT,F=F,B=B,bones=bones,names=names,suit=suit,shoe=shoe,hair=hair,eye=eye,brow=brow,lash=lash,comp=comp,J=J),open('m.pkl','wb'))
