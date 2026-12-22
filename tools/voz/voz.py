"""Genera voz/voz.mp3 y voz/voz.json con Kokoro (Apache 2.0). Necesita kokoro-v1.0.onnx y voices-v1.0.bin en esta carpeta."""
import json,re,sys,os,unicodedata,subprocess,numpy as np,soundfile as sf,librosa
from kokoro_onnx import Kokoro
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin');SR=24000
key=lambda n:re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFD',n.lower()) if not unicodedata.combining(c))).strip()
SAY=[('kettlebell','ketelbel'),('goblet','góblet'),('swing','suíng'),('skipping','eskíping'),('russian twist','ráshan tuíst'),('twist','tuíst'),('thruster','tráster'),('hip thrust','jip trast'),('step up','estép ap'),('power clean','páuer clin'),('dead bug','ded bag'),('pallof press','pálof pres'),('press','pres'),('halo','jálo'),(' a/c',''),('(','. '),(')',''),('sentadilla en banco. a/c','sentadilla en banco')]
def esp(t):
  t=t.lower()
  for a,b in SAY:t=t.replace(a,b)
  return t[0].upper()+t[1:].rstrip('. ')+'.'
P={}
for t in ['Cambio','Pausa larga','Descansa','Sigue','Diez segundos','Prepárate','Mitad','uno','dos','tres','¡Comienza!','¡Nuevo récord!','¡Nuevos récords!','¡Hola! Esta es mi voz.']:P[key(t)]=('es',t if t[-1] in '.!' else t+'.')
N=json.load(open('names.json'))+['Movilidad: '+x for x in('tobillo','cadera','hombros','lumbar','escápulas')]
for n in N:P[key(n)]=('es',esp(n.replace(':','')))
E=['','one','two','three','four','five','six','seven','eight','nine','ten'];U=['','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez']
P['sigue']=('es','Siguiente.');P['slam con balon']=('es','Slam, con balón.')
for i in range(1,11):P[f'round {i} fight']=('ar',f'Round {E[i]}!|Fight!');P[f'ronda {i} pelea']=('ar_es',f'¡Ronda {U[i]}!|¡Pelea!')
P['final round fight']=('ar','Final round!|Fight!');P['ronda final pelea']=('ar_es','¡Ronda final!|¡Pelea!');P['are you ready']=('ar','Are you ready?')
def trim(a):return librosa.effects.trim(a,top_db=38,frame_length=512,hop_length=128)[0]
def norm(a,g=1.0):
  a=a/np.abs(a).max();a=np.tanh(a*1.9*g);return a/np.abs(a).max()*.94
def arcade(parts,v,lang,st):
  o=[]
  for p in parts:
    a=trim(k.create(p,voice=v,speed=.92,lang=lang)[0]);a=librosa.effects.pitch_shift(a,sr=SR,n_steps=st);o+=[a,np.zeros(int(SR*.16))]
  a=np.concatenate(o);a=norm(a,1.5);w=np.concatenate([a,np.zeros(int(SR*.45))]);r=np.zeros_like(w)
  for d,g in((.031,.30),(.053,.24),(.089,.19),(.137,.14),(.211,.10),(.317,.06)):n=int(d*SR);r[n:]+=w[:-n]*g
  w=w+r;return w/np.abs(w).max()*.95
S=[];J={};t=.05;S.append(np.zeros(int(SR*.05)))
os.makedirs('out',exist_ok=True)
# variantes elegidas con un reconocedor de voz: las palabras sueltas tan cortas pueden salir deformadas
CT={n:trim(k.create(t,voice='em_alex',speed=v,lang='es-419')[0]) for n,t,v in(('tres','Tres...',.9),('dos','dos',1.1),('uno','uno,',1.1))}
for q,(m,x) in P.items():
  if q in CT:x=None
  if q in CT:a=norm(librosa.effects.pitch_shift(CT[q],sr=SR,n_steps=-1.2))
  elif m=='es':a=norm(librosa.effects.pitch_shift(trim(k.create(x,voice='em_alex',speed=1.06,lang='es-419')[0]),sr=SR,n_steps=-1.2))
  elif m=='ar':a=arcade(x.split('|'),'am_onyx','en-us',-2.5)
  else:a=arcade(x.split('|'),'em_alex','es-419',-4)
  f=int(SR*.008);a=a.copy();a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f)
  J[q]=[round(t,3),round(len(a)/SR,3)];sf.write(f'out/{q}.wav',a,SR);S+=[a,np.zeros(int(SR*.12))];t+=(len(a)+int(SR*.12))/SR
sf.write('all.wav',np.concatenate(S),SR);subprocess.run('ffmpeg -y -loglevel error -i all.wav -ac 1 -b:a 56k voz.mp3',shell=True,check=True);json.dump(J,open('voz.json','w'))
print(len(J),'frases',round(t),'s',os.path.getsize('voz.mp3')//1024,'KB');print({q:J[q][1] for q in list(J)[:14]+['round 2 fight','final round fight','ronda 2 pelea','rotacion de disco para hombros parado']})
