import * as T from 'three';
import {RoomEnvironment} from './node_modules/three/examples/jsm/environments/RoomEnvironment.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),A=a=>V(a[0],a[1],a[2]),D=Math.PI/180,PI=Math.PI;
const lerp=(a,b,s)=>a+(b-a)*s,L3=(a,b,s)=>a.map((v,i)=>lerp(v,b[i],s));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const wave=t=>(1-Math.cos(2*PI*t))/2;                       // 0-1-0
const hold=(t,u=.35,h=.1)=>t<u?ease(t/u):t<u+h?1:t<2*u+h?ease(1-(t-u-h)/u):0; // sube, sostiene, baja, espera
const S=360,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(3);R.setSize(S,S);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;const ENV=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;document.body.appendChild(R.domElement);
const C={skin:'#d9a07a',shirt:'#2f56e0',short:'#232936',shoe:'#f3f4f6',sole:'#e8743b',hair:'#33241c',iron:'#2b2f36',steel:'#a9b0ba',acc:'#f0a020',ball:'#e8743b',floor:'#e9ecf1',bench:'#4a5261'};
const M=(c,r=.75,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={};for(const k in C)mats[k]=M(C[k],{iron:.42,steel:.28,ball:.62,bench:.55,acc:.5}[k]||.8,{iron:.55,steel:.95}[k]||0);
const vc=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
let G;const add=(g,m,p)=>{const o=new T.Mesh(g,m);if(p)o.position.copy(p);o.castShadow=o.receiveShadow=true;G.add(o);return o};
const col=c=>new T.Color(c);
/* tubo con anillos elípticos: [centro, ejeX, ejeZ, rx, rz, color] */
function tube(rings,N=22){const pos=[],cl=[],ix=[];let n=0;
  const put=(r)=>{for(let i=0;i<=N;i++){const a=i/N*2*PI,p=r[0].clone().addScaledVector(r[1],Math.cos(a)*r[3]).addScaledVector(r[2],Math.sin(a)*r[4]);pos.push(p.x,p.y,p.z);const c=col(r[5]);cl.push(c.r,c.g,c.b)}return n++};
  for(let k=0;k<rings.length-1;k++){const a=rings[k],b=rings[k+1];const i0=put(a),i1=put([b[0],b[1],b[2],b[3],b[4],a[5]]);
    for(let i=0;i<N;i++){const p=i0*(N+1)+i,q=i1*(N+1)+i;ix.push(p,q,p+1,p+1,q,q+1)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cl,3));g.setIndex(ix);
  // normales suaves entre anillos: calcular por posición
  g.computeVertexNormals();const nn=g.attributes.normal,m=new Map(),key=i=>pos.slice(i*3,i*3+3).map(v=>v.toFixed(4)).join();
  for(let i=0;i<nn.count;i++){const k=key(i),v=V(nn.getX(i),nn.getY(i),nn.getZ(i));m.has(k)?m.get(k).add(v):m.set(k,v)}
  for(let i=0;i<nn.count;i++){const v=m.get(key(i)).clone().normalize();nn.setXYZ(i,v.x,v.y,v.z)}
  const o=add(g,vcd);return o}
const vcd=vc.clone();vcd.side=T.DoubleSide;
function limb(a,b,prof){const d=b.clone().sub(a).normalize();let x=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0);x=x.sub(d.clone().multiplyScalar(x.dot(d))).normalize();const z=x.clone().cross(d);
  tube(prof.map(([t,r,c])=>[a.clone().lerp(b,t),x,z,r,r,c]),16)}
const sph=(p,r,m)=>add(new T.SphereGeometry(r,20,16),m,p);
function ik(a,t,l1,l2,pole){const d=t.clone().sub(a);let L=Math.min(d.length(),(l1+l2)*.9995);L=Math.max(L,Math.abs(l1-l2)+.02);d.normalize();const e=a.clone().addScaledVector(d,L);
  const h=(l1*l1-l2*l2+L*L)/(2*L),r=Math.sqrt(Math.max(0,l1*l1-h*h));const p=pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
  return[a.clone().addScaledVector(d,h).addScaledVector(p,r),e]}
const rotE=e=>new T.Quaternion().setFromEuler(new T.Euler(e[0]*D,e[1]*D,e[2]*D,'YXZ'));
/* atleta: malla anatómica con esqueleto; body(p) recibe las mismas poses que el maniquí */
const HU=await(await fetch('human.json')).json();
const TL=new T.TextureLoader(),tex=async(k,srgb=true)=>{const t=await TL.loadAsync(HU.tex[k]);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t};
const nrm=await tex('nrm',false);
const HM={body:new T.MeshPhysicalMaterial({map:await tex('skin'),bumpMap:await tex('skin',false),bumpScale:1.6,clearcoat:.12,clearcoatRoughness:.45,roughness:.5,sheen:.25,sheenColor:new T.Color('#ff9a7a'),envMapIntensity:.7}),
 shirt:new T.MeshStandardMaterial({map:await tex('shirt'),normalMap:nrm,normalScale:new T.Vector2(2.6,2.6),roughness:.82,envMapIntensity:.6,side:T.DoubleSide}),
 short:new T.MeshPhysicalMaterial({color:'#20242d',sheen:.6,sheenRoughness:.5,sheenColor:new T.Color('#5a6478'),roughness:.88,envMapIntensity:.6,side:T.DoubleSide}),
 shoe:new T.MeshStandardMaterial({map:await tex('shoe'),roughness:.6,envMapIntensity:.7}),
 hair:new T.MeshStandardMaterial({map:await tex('hair'),color:'#8a7a70',roughness:.7,alphaTest:.35,side:T.DoubleSide,envMapIntensity:.5}),
 eye:new T.MeshStandardMaterial({map:await tex('eye'),roughness:.25,transparent:true}),
 brow:new T.MeshStandardMaterial({map:await tex('brow'),transparent:true,roughness:.9,alphaTest:.05}),lash:new T.MeshStandardMaterial({map:await tex('lash'),transparent:true,alphaTest:.05})};
const BN=HU.bones,BI={};BN.forEach((b,i)=>{BI[b.n]=i;b.H=A(b.h);b.E=A(b.t)});
const HG={};for(const k in HM){const s=HU[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(s.nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(s.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(s.sw,4));g.setIndex(s.tri);g.userData.keep=1;HG[k]=g}
const bones=BN.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),skel=new T.Skeleton(bones,BN.map(()=>new T.Matrix4()));
const HMesh=Object.keys(HM).map(k=>{const m=new T.SkinnedMesh(HG[k],HM[k]);m.bind(skel,new T.Matrix4());m.frustumCulled=false;m.castShadow=k!=='lash'&&k!=='brow'&&k!=='eye';m.receiveShadow=true;return m});
/* base ortonormal a partir de dirección y polo */
function fr(y,z){y=y.clone().normalize();z=z.clone().addScaledVector(y,-z.dot(y)).normalize();const x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
const Qm=(a,b)=>a.clone().multiply(b.clone().invert());const h=n=>BN[BI[n]].H,e2=n=>BN[BI[n]].E;
const RS={};for(const[s,k]of[['L','l'],['R','r']]){const sh=h('upperarm01.'+s),el=h('lowerarm01.'+s),wr=h('wrist.'+s),hp=h('upperleg01.'+s),kn=h('lowerleg01.'+s),an=h('foot.'+s);
  const pol=(a,m,b)=>{const d=b.clone().sub(a).normalize(),v=m.clone().sub(a);return v.addScaledVector(d,-v.dot(d)).normalize()};
  const ap=pol(sh,el,wr),lp=pol(hp,kn,an);const F=h('finger3-1.'+s).clone().sub(wr).normalize(),K=h('finger5-1.'+s).clone().sub(h('finger2-1.'+s));K.addScaledVector(F,-K.dot(F)).normalize();const N=F.clone().cross(K).normalize();if(e2('finger1-3.'+s).clone().sub(wr).dot(N)<0)N.negate();
  const fd=e2('foot.'+s).clone().sub(an);fd.y=0;
  RS[k]={s,sh,el,wr,hp,kn,an,ua:fr(el.clone().sub(sh),ap),fa:fr(wr.clone().sub(el),ap),th:fr(kn.clone().sub(hp),lp),sn:fr(an.clone().sub(kn),lp),l1:sh.distanceTo(el),l2:el.distanceTo(wr),t1:hp.distanceTo(kn),t2:kn.distanceTo(an),F,K,N,hand:fr(F,K),foot:fr(fd,V(0,1,0)),cv:h('clavicle.'+s)}}
const SM=RS.l.sh.clone().add(RS.r.sh).multiplyScalar(.5),HMid=RS.l.hp.clone().add(RS.r.hp).multiplyScalar(.5);
const mk=(q,from,to)=>new T.Matrix4().makeTranslation(to.x,to.y,to.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-from.x,-from.y,-from.z));
let HAND={};
let MUT=null,LJ=null;
function body(p){
  if(MUT)p=MUT(Object.assign({},p));
  /* de pie, las rodillas quedan extendidas */{const r=p.pel[1]-Math.min(p.lf[1],p.rf[1])+.075,a=(p.pr||[0])[0];if(Math.abs(a)<30&&r<1.02){const w=ease((r-.85)/.07)*(1-clamp((Math.abs(a)-8)/22));p=Object.assign({},p,{pel:[p.pel[0],p.pel[1]+.02*w,p.pel[2]]})}}
  const ax=(q,v)=>v.clone().applyQuaternion(q),pel=A(p.pel),q0=rotE(p.pr||[0,0,0]),q1=rotE(p.cr||p.pr||[0,0,0]);
  const c0=pel.clone().add(ax(q0,V(0,.23,0))),ch=p.ch?A(p.ch):c0.clone().add(ax(q1,V(0,.25,0)));
  const lo=pel.clone().add(ax(q0,V(0,-.03,0))),hi=ch.clone().add(ax(q1,V(0,-.045,0)));
  const midp=lo.clone().add(ax(q0,V(0,.17,0))).lerp(hi.clone().add(ax(q1,V(0,-.17,0))),.5);
  const bez=t=>t<=0?lo.clone().add(ax(q0,V(0,t*(SM.y-HMid.y),0))):t>=1?hi.clone().add(ax(q1,V(0,(t-1)*(SM.y-HMid.y),0))):lo.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(midp,2*t*(1-t)).addScaledVector(hi,t*t);
  const M={},set=(n,q,from,to)=>{M[BI[n]]=mk(q,from,to)};
  const sp=(n,qt)=>{const r=h(n),t=(r.y-HMid.y)/(SM.y-HMid.y),ct=V(0,r.y,HMid.z+(SM.z-HMid.z)*t),q=q0.clone().slerp(q1,qt);set(n,q,ct,bez(t))};
  set('root',q0,HMid,lo);sp('spine05',0);sp('spine04',.25);sp('spine03',.55);sp('spine02',.85);sp('spine01',1);
  for(const s of'LR')set('pelvis.'+s,q0,HMid,lo);
  const qh=p.hr?rotE(p.hr):q1,top=M[BI.spine01];let a=h('neck01').clone().applyMatrix4(top),pr='neck01';
  for(const[n,t]of[['neck01',.25],['neck02',.5],['neck03',.75],['head',1]]){if(n!=='neck01')a=h(n).clone().applyMatrix4(M[BI[pr]]);set(n,q1.clone().slerp(qh,t),h(n),a);pr=n}
  const out={ch,q1};
  for(const[sg,k]of[[1,'l'],[-1,'r']]){const R=RS[k],s=R.s,H=Object.assign({},HAND.f?HAND.f(p,k,sg):HAND,p[k+'H']||{});
    /* hombro: la escápula acompaña al brazo */
    const tgt=A(p[k+'h']);let S0=SM.clone().set(R.sh.x,SM.y,SM.z).sub(SM),so=p.sh||[0,0,0];const sh0=hi.clone().add(ax(q1,V(S0.x+sg*so[0],so[1],so[2])));const dl=ax(q1.clone().invert(),tgt.clone().sub(sh0)).normalize();
    const el=clamp((dl.y+.25)/1.25),pr1=clamp(dl.z)*clamp(1-Math.abs(dl.y));const sh=sh0.clone().add(ax(q1,V(-sg*.03*el,.055*el,.025*pr1-.012*el)));
    const ep=A(p[k+'e']||p.e||[sg*.35,-.3,-1]);if(!p[k+'e']&&p.e)ep.x*=sg;
    let wr,F=null,Nn=null;const palm=.074;
    if(H.floor){F=V(sg*.12,0,1).normalize();if(H.F)F=A(H.F).normalize();Nn=V(0,-1,0);wr=tgt.clone().addScaledVector(F,-palm);wr.y+=.012}
    else{const[e1]=ik(sh,tgt,R.l1,R.l2+palm,ep);const d=tgt.clone().sub(e1).normalize();wr=e1.clone().addScaledVector(d,R.l2)}
    let[elb,w]=ik(sh,wr,R.l1,R.l2,ep);const ln=w.clone().sub(sh).normalize();let po=elb.clone().sub(sh);po.addScaledVector(ln,-po.dot(ln));if(po.length()<.012)po=ep.clone();else po.normalize();
    const du=elb.clone().sub(sh),df=w.clone().sub(elb),qu=Qm(fr(du,po),R.ua),qf=Qm(fr(df,po),R.fa);
    let qhd=qf.clone();
    if(H.g||Nn||H.n){const d=(F||df).clone().normalize();let KK;
      if(Nn||H.n){const n0=Nn||A(typeof H.n==='function'?H.n(tgt):H.n);const f=(F||df.clone()).normalize();const n1=n0.clone().addScaledVector(f,-n0.dot(f)).normalize();KK=n1.clone().cross(f).normalize();const chk=R.F.clone().cross(R.K).dot(R.N)>0?1:-1;/* N = ±F×K */const c=f.clone().cross(KK).multiplyScalar(chk);if(c.dot(n1)<0)KK.negate()}
      else{KK=A(H.g).normalize();const ref=ax(qf,R.K);let s1=KK.dot(ref)>=0?1:-1;if(H.flip)s1=-s1;KK.multiplyScalar(s1)}
      const K2=KK;const f2=d.clone().addScaledVector(K2,-d.dot(K2)).normalize();qhd=Qm(fr(f2,K2),R.hand)}
    const cq=q1.clone();const c0p=R.cv.clone().applyMatrix4(top);const cd=ax(cq,R.sh.clone().sub(R.cv)),cn=sh.clone().sub(c0p);cq.premultiply(new T.Quaternion().setFromUnitVectors(cd.normalize(),cn.clone().normalize()));
    set('clavicle.'+s,cq.clone().slerp(q1,.35),R.cv,c0p);
    const s01=h('shoulder01.'+s);const p01=sh.clone().add(ax(cq,s01.clone().sub(R.sh)));set('shoulder01.'+s,cq,R.sh,sh);
    const rd=ax(cq,R.el.clone().sub(R.sh)).normalize(),qmin=cq.clone().premultiply(new T.Quaternion().setFromUnitVectors(rd,du.clone().normalize()));
    set('upperarm01.'+s,qmin.clone().slerp(qu,.45),R.sh,sh);const u2=h('upperarm02.'+s),f=u2.distanceTo(R.sh)/R.l1;set('upperarm02.'+s,qmin.clone().slerp(qu,.9),u2,sh.clone().lerp(elb,f));
    /* giro del antebrazo hacia la mano */
    const dn=df.clone().normalize(),kh=ax(qhd,R.K),kf=ax(qf,R.K);const pj=v=>v.clone().addScaledVector(dn,-v.dot(dn)).normalize();const a1=pj(kf),b1=pj(kh);let tw=Math.atan2(a1.clone().cross(b1).dot(dn),a1.dot(b1));const tq=t=>new T.Quaternion().setFromAxisAngle(dn,tw*t).multiply(qf);
    set('lowerarm01.'+s,tq(.3),R.el,elb);const l2=h('lowerarm02.'+s);set('lowerarm02.'+s,tq(.8),l2,elb.clone().lerp(w,l2.distanceTo(R.el)/R.l2));
    set('wrist.'+s,qhd,R.wr,w);const WM=M[BI['wrist.'+s]];
    const sgn=(()=>{const t=R.F.clone().applyAxisAngle(R.K,.3);return t.dot(R.N)>0?1:-1})();const cur=H.floor?[4,6,4]:H.g?[62,78,48]:H.n?[16,20,14]:[16,28,20];
    for(let i=2;i<=5;i++){let Mx=WM.clone();const kk=H.g?1:.85+.1*i;for(let j=1;j<=3;j++){const n=`finger${i}-${j}.${s}`,o=h(n);Mx=Mx.clone().multiply(mk(new T.Quaternion().setFromAxisAngle(R.K,sgn*cur[j-1]*kk*D),o,o));M[BI[n]]=Mx}}
    {let Mx=WM.clone();const tc=H.g?[18,28,34]:[2,8,8];const tA=R.F.clone().multiplyScalar(.75).add(R.N.clone().multiplyScalar(.0)).normalize();const t0=h('finger1-1.'+s),tdir=e2('finger1-3.'+s).clone().sub(t0).normalize();const axis=tdir.clone().cross(R.K.clone().multiplyScalar(1).add(R.N.clone().multiplyScalar(.9))).normalize();for(let j=1;j<=3;j++){const n=`finger1-${j}.${s}`,o=h(n);Mx=Mx.clone().multiply(mk(new T.Quaternion().setFromAxisAngle(axis,tc[j-1]*D),o,o));M[BI[n]]=Mx}}
    /* pierna */
    const hp=lo.clone().add(ax(q0,V(R.hp.x-HMid.x,0,0))),fd=A(p[k+'d']||[sg*.18,0,1]).normalize(),kp=A(p[k+'k']||[sg*.12,0,1]);let an=A(p[k+'f']);
    let up=p[k+'u']?A(p[k+'u']).normalize():null;if(!up){const[kn0]=ik(hp,an,R.t1,R.t2,kp);up=kn0.sub(an).normalize()}up.addScaledVector(fd,-up.dot(fd)).normalize();an=an.addScaledVector(up,.012);
    const[kn,af]=ik(hp,an,R.t1,R.t2,kp);const l3=af.clone().sub(hp).normalize();let kv=kn.clone().sub(hp);kv.addScaledVector(l3,-kv.dot(l3));if(kv.length()<.01)kv=kp.clone();else kv.normalize();
    const qt=Qm(fr(kn.clone().sub(hp),kv),R.th),qs=Qm(fr(af.clone().sub(kn),kv),R.sn),qft=Qm(fr(fd,up),R.foot);
    const td=ax(q0,R.kn.clone().sub(R.hp)).normalize(),qtm=q0.clone().premultiply(new T.Quaternion().setFromUnitVectors(td,kn.clone().sub(hp).normalize()));
    set('upperleg01.'+s,qtm.clone().slerp(qt,.5),R.hp,hp);const g2=h('upperleg02.'+s);set('upperleg02.'+s,qt,g2,hp.clone().lerp(kn,g2.distanceTo(R.hp)/R.t1));
    set('lowerleg01.'+s,qs,R.kn,kn);const g3=h('lowerleg02.'+s);set('lowerleg02.'+s,qs,g3,kn.clone().lerp(af,g3.distanceTo(R.kn)/R.t2));set('foot.'+s,qft,R.an,af);
    out[k]=w;out[k+'hp']=hp;out[k+'an']=af;out[k+'el']=elb;out[k+'sh']=sh;out[k+'kn']=kn}
  BN.forEach((b,i)=>{const m=M[i]||(b.p>=0?M[b.p]:new T.Matrix4());M[i]=m;bones[i].matrixWorld.copy(m)});
  skel.update();HMesh.forEach(m=>G.add(m));out.sp=[0,.2,.4,.6,.8,1,1.12].map(bez);LJ=out;return out}

/* implementos */
const orient=(o,from,to)=>o.quaternion.setFromUnitVectors(from,to.clone().normalize());
function kb(grip,dir){const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(.098,26,20),mats.iron);b.position.y=-.185;const h=new T.Mesh(new T.TorusGeometry(.062,.0155,12,28),mats.steel);h.position.y=-.055;h.scale.set(1.05,.95,1);const r=new T.Mesh(new T.TorusGeometry(.0985,.007,8,30),mats.acc);r.position.y=-.185;r.rotation.x=PI/2;g.add(b,h,r);g.children.forEach(c=>{c.castShadow=c.receiveShadow=true});g.position.copy(grip);orient(g,V(0,-1,0),dir);G.add(g)}
function plate(c,n,r=.17,spin=0){const g=new T.Group();const s=new T.Shape();s.absarc(0,0,r,0,2*PI);const h=new T.Path();h.absarc(0,0,.026,0,2*PI);s.holes.push(h);const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.028,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:40}),mats.iron);m.position.z=-.014;
  const rg=new T.Mesh(new T.TorusGeometry(r*.74,.007,8,40),mats.steel);rg.position.z=.021;const rb=rg.clone();rb.position.z=-.021;const mk=new T.Mesh(new T.BoxGeometry(.03,r*.4,.045),mats.acc);mk.position.y=r*.5;g.add(m,rg,rb,mk);g.children.forEach(x=>{x.castShadow=true});
  const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n.clone().normalize());g.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),spin));g.position.copy(c);G.add(g)}
function db(c,ax){const g=new T.Group();const b=new T.Mesh(new T.CylinderGeometry(.015,.015,.2,12),mats.steel);g.add(b);for(const s of[1,-1]){const w=new T.Mesh(new T.CylinderGeometry(.056,.056,.075,6),mats.iron);w.position.y=s*.1;const e=new T.Mesh(new T.CylinderGeometry(.03,.03,.012,16),mats.acc);e.position.y=s*.142;g.add(w,e)}g.children.forEach(x=>{x.castShadow=true});g.position.copy(c);orient(g,V(0,1,0),ax);G.add(g)}
function ball(c,r,roll=0){const g=new T.Group();g.add(new T.Mesh(new T.SphereGeometry(r,30,22),mats.ball));for(const e of[[0,0,0],[PI/2,0,0]]){const t=new T.Mesh(new T.TorusGeometry(r,.006,8,44),mats.iron);t.rotation.set(...e);g.add(t)}g.children.forEach(x=>{x.castShadow=true});g.rotation.z=roll;g.position.copy(c);G.add(g)}
const mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
const AN=.075;
const stand=(o={})=>Object.assign({pel:[0,.92,0],lf:[.13,AN,-.03],rf:[-.13,AN,-.03],lh:[.27,.86,.04],rh:[-.27,.86,.04],e:[.3,0,-1]},o);
const pit=a=>[0,Math.cos(a*D),Math.sin(a*D)];
/* plancha alta: hombros sobre las manos */
const PK={pel:[0,.405,.017],pr:[70,0,0],lh:[.21,.045,.47],rh:[-.21,.045,.47],lf:[.1,.13,-.8],rf:[-.1,.13,-.8],ld:[0,-1,.25],rd:[0,-1,.25],lk:[0,-1,.2],rk:[0,-1,.2],e:[.6,.1,-1],hr:[48,0,0]};
const X={
 volante:{T:2.6,cam:[28,8,2.55,[0,1.12,.12]],f(t){const a=Math.sin(2*PI*t)*88*D,c=V(0,1.32,.535),r=.175;const h=s=>[c.x+s*Math.cos(a)*r,c.y+s*Math.sin(a)*r,c.z-.03];const b=body(stand({lh:h(1),rh:h(-1),e:[.7,-1,0]}));plate(c,V(0,0,1),.17,a)}},
 halo:{T:3,cam:[24,16,2.55,[0,1.18,0]],f(t){const a=2*PI*t,c=V(Math.sin(a)*.25,1.6+.03*Math.cos(a),.03+Math.cos(a)*.27),n=V(Math.sin(a),0,Math.cos(a)),x=V(Math.cos(a),0,-Math.sin(a));
   const w=Math.cos(a);const k=.11;const lx=c.clone().add(V(k*1,0,0)),rx=c.clone().add(V(-k,0,0));body(stand({lh:lx.toArray(),rh:rx.toArray(),e:[1,.25,.35]}));plate(c,V(0,0,1).lerp(n,.35),.13)}},
 kbpm:{T:2.8,cam:[58,7,3.1,[0,.82,0]],f(t){const s=hold(t,.38,.08),a=lerp(0,56,s),pel=[0,lerp(.925,.6,s),lerp(0,-.24,s)],ch=[0,pel[1]+.48*Math.cos(a*D),pel[2]+.48*Math.sin(a*D)];const hy=ch[1]-lerp(.56,.565,s),hz=lerp(.12,.1,s);
   body({pel,pr:[a,0,0],hr:[a*.45,0,0],lh:[.04,hy+.02,hz],rh:[-.04,hy+.02,hz],lf:[.21,AN,-.03],rf:[-.21,AN,-.03],lk:[.45,0,1],rk:[-.45,0,1],ld:[.35,0,1],rd:[-.35,0,1],e:[.3,0,-1]});kb(V(0,hy-.01,hz),V(0,-1,0))}},
 swing:{T:1.9,cam:[62,6,3.3,[0,.9,.08]],f(t){const s=ease(wave(t)),a=lerp(66,0,s),pel=[0,lerp(.77,.925,s),lerp(-.24,.02,s)],ch=[0,pel[1]+.44*Math.cos(a*D),pel[2]+.44*Math.sin(a*D)],w=lerp(-32,92,Math.pow(wave(t),1.15))*D,l=.53;const h=[0,ch[1]-l*Math.cos(w),ch[2]+l*Math.sin(w)];
   body({pel,pr:[a,0,0],hr:[a*.45,0,0],lh:[.04,h[1],h[2]],rh:[-.04,h[1],h[2]],lf:[.25,AN,-.03],rf:[-.25,AN,-.03],lk:[.4,0,1],rk:[-.4,0,1],ld:[.35,0,1],rd:[-.35,0,1],e:[.4,-1,0]});kb(V(0,h[1],h[2]),V(0,-Math.cos(w),Math.sin(w)))}},
 planchabalon:{T:2.8,cam:[34,20,2.75,[0,.3,-.02]],f(t){const x=Math.cos(2*PI*t)*.27,z=.66,r=.105;const nr=s=>ease(clamp((s*x+.06)/.2));const H=s=>{const k=nr(s),b=[s*.21,.045,.47],u=[x+s*.1,.16,z-.03];const q=L3(b,u,k);q[1]+=Math.sin(k*PI)*.05;return q};
   const sg=x/.27;body({...PK,pel:[-.02*sg,.405,.017],pr:[70,0,0],cr:[70,0,-3*sg],lh:H(1),rh:H(-1)});ball(V(x,r,z),r,-x/r)}},
 planchapeso:{T:3.2,cam:[34,20,2.75,[0,.3,-.02]],f(t){/* la mano contraria arrastra la mancuerna por debajo */const half=t<.5,u=(half?t:t-.5)*2,d=half?1:-1,k=ease(clamp(u/.25))-ease(clamp((u-.8)/.2)),m=ease(clamp((u-.28)/.5));const x=d*lerp(.3,-.3,m),z=.27;
   const hold=[x,.1,z];const w=-d;const H=s=>s===w?(q=>{q[1]+=Math.sin(k*PI)*.05;return q})(L3([s*.21,.045,.47],hold,k)):[s*.21,.045,.47];body({...PK,cr:[70,0,-5*d*k],lh:H(1),rh:H(-1)});db(V(x,.057,z),V(0,0,1))}},
 planchatalones:{T:2.4,cam:[64,14,3.15,[0,.36,-.04]],f(t){const F=(s,u)=>{const k=ease(wave(clamp(u*2)*1)),th=V(0,-.336,-.942),hp=V(s*.088,.405-.01,.017),kn=hp.clone().addScaledVector(th,.43),q=new T.Quaternion().setFromAxisAngle(V(1,0,0),k*128*D);const kk=ease(clamp(k*4));
     const a=kn.clone().add(th.clone().applyQuaternion(q).multiplyScalar(.415)),base=V(s*.1,.13,-.8);const f=base.lerp(a,kk);const fd=V(0,-1,.25).applyQuaternion(q);return[f.toArray(),fd.toArray()]};
   const l=F(1,t<.5?t:0),r=F(-1,t>=.5?t-.5:0);body({...PK,lf:l[0],ld:l[1],rf:r[0],rd:r[1]})}},
 planchaext:{T:4.4,cam:[60,14,3.45,[0,.4,.14]],f(t){const u=i=>{const x=t*4-i;return x>0&&x<1?ease(wave(x)):0};const a1=u(0),p1=u(1),a2=u(2),p2=u(3);const h=(s,k)=>{const q=L3([s*.21,.045,.47],[s*.2,.72,1.02],k);return q},f=(s,k)=>L3([s*.1,.13,-.8],[s*.1,.4,-.8],k),d=k=>[0,-1,.25-.9*k];
   body({...PK,rh:h(-1,a1),lh:h(1,a2),lf:f(1,p1),rf:f(-1,p2),ld:d(p1),rd:d(p2)})}},
 twistpie:{T:2.6,cam:[26,10,3.2,[0,.86,.05]],f(t){const y=Math.sin(2*PI*t)*58,q=rotE([6,y,0]),pq=[4,y*.22,0];const pel=[0,.88,-.02];const ch=V(0,.88+.47,.02);const c=ch.clone().add(V(0,-.17,.42).applyQuaternion(q)),x=V(1,0,0).applyQuaternion(q);
   body({pel,pr:pq,cr:[6,y,0],hr:[2,y,0],lh:c.clone().addScaledVector(x,.05).toArray(),rh:c.clone().addScaledVector(x,-.05).toArray(),lf:[.19,AN,-.03],rf:[-.19,AN,-.03],lk:[.3,0,1],rk:[-.3,0,1],ld:[.25,0,1],rd:[-.25,0,1],e:[.6,-1,0]});db(c.clone().add(V(0,0,.03).applyQuaternion(q)),x)}},
 kbrot:{T:2.6,cam:[26,14,2.9,[0,.85,0]],f(t){const a=2*PI*t,x=Math.sin(a),z=Math.cos(a),X=.33*Math.abs(x)+.03,Z=z*.27+.02,y=.84;const fz=z>0?.02:0;body(stand({pel:[-.025*x,.92,0],lh:[X,y,Z],rh:[-X,y,Z],lf:[.17,AN,-.03],rf:[-.17,AN,-.03],e:[1,.2,-.6]}));kb(V(x>=0?X:-X,y-.02,Z),V(.25*x,-1,.2*z))}},
 estocada:{T:4,cam:[14,8,3.2,[0,.75,0]],f(t){const d=t<.5?1:-1,s=hold((t%.5)*2,.36,.1),x=d*.33*s,a=30*s;const pel=[x,lerp(.83,.56,s),-.16*s];const ch=V(x,pel[1]+.46*Math.cos(a*D),pel[2]+.46*Math.sin(a*D)),c=ch.clone().add(V(0,-.12,.2));
   body({pel,pr:[a,0,0],hr:[a*.3,0,0],lh:[c.x+.06,c.y,c.z],rh:[c.x-.06,c.y,c.z],lf:[.46,AN,-.03],rf:[-.46,AN,-.03],lk:[.55,0,1],rk:[-.55,0,1],ld:[.25,0,1],rd:[-.25,0,1],e:[.7,-1,.1]});db(c.clone().add(V(0,-.02,.03)),V(0,1,0))}},
 hipthrust:{T:2.8,cam:[70,9,3.3,[0,.42,.02]],f(t){const s=hold(t,.36,.14),sh=V(0,.47,-.42),py=lerp(.2,.46,s),dy=sh.y-py,dz=Math.sqrt(.47*.47-dy*dy),pel=[0,py,sh.z+dz];const a=Math.atan2(-dz,dy)/D;
   const b=add(new T.BoxGeometry(1,.11,.36),mats.bench,V(0,.34,-.55));for(const x of[-.4,.4])add(new T.BoxGeometry(.06,.29,.28),mats.iron,V(x,.145,-.55));
   const up=[0,.55,.8];const lf=[.1,lerp(.55,.6,s),pel[2]+lerp(.72,.8,s)];body({pel,pr:[a,0,0],hr:[a+lerp(62,40,s),0,0],lh:[.24,pel[1]+.1,pel[2]-.02],rh:[-.24,pel[1]+.1,pel[2]-.02],rf:[-.11,AN,.48],rd:[-.05,0,1],rk:[0,1,.4],lf,ld:[0,1,.25],lk:[0,1,0],e:[1,0,-.3]})}},
 torax:{T:3.4,cam:[70,10,2.8,[0,.3,.05]],f(t){const s=hold(t,.38,.1);const pel=[0,.13,.18],pa=lerp(-66,-74,s),ch=[0,lerp(.33,.27,s),lerp(-.25,-.27,s)],ca=lerp(-48,-104,s);const q=rotE([ca,0,0]);const hd=A(ch).add(V(0,.2,-.03).applyQuaternion(q));
   const r=add(new T.CylinderGeometry(.078,.078,.62,30),mats.ball,V(0,.078,-.17));r.rotation.z=PI/2;for(const x of[-.3,.3]){const e=add(new T.CylinderGeometry(.05,.05,.03,24),mats.iron,V(x,.078,-.17));e.rotation.z=PI/2}
   body({pel,pr:[pa,0,0],cr:[ca,0,0],ch,hr:[ca+12,0,0],lh:hd.clone().add(V(.08,0,0)).toArray(),rh:hd.clone().add(V(-.08,0,0)).toArray(),lf:[.14,AN,.62],rf:[-.14,AN,.62],lk:[.1,1,0],rk:[-.1,1,0],ld:[0,0,1],rd:[0,0,1],le:lerp3(V(1,.5,.3),V(1,.1,-.5),s),re:lerp3(V(-1,.5,.3),V(-1,.1,-.5),s)})}},
 mobtobillo:{T:2.2,cam:[38,8,1.75,[0,.42,.1]],f(t){const a=2*PI*t;body(stand({pel:[-.06,.92,-.02],rf:[-.1,AN,-.03],lf:[.15,.36,.36],lk:[.1,.3,1],ld:[Math.cos(a)*.55+.1,Math.sin(a)*.55-.15,1],lh:[.23,.98,.05],rh:[-.23,.98,.05],e:[1,0,-.6]}))}},
 mobcadera:{T:2.6,cam:[24,8,3,[0,.88,0]],f(t){const a=2*PI*t,x=Math.sin(a)*.12,z=Math.cos(a)*.12;const pel=[x,.875,z],ch=[-x*.15,1.345,-z*.1];const u=A(ch).sub(A(pel));const pr=[Math.atan2(u.z,u.y)/D,0,-Math.atan2(u.x,u.y)/D];body({pel,pr,cr:[0,0,0],ch,lh:[x+.19,.93,z+.03],rh:[x-.19,.93,z+.03],e:[1,0,-.5],lf:[.2,AN,-.03],rf:[-.2,AN,-.03]})}},
 mobhombros:{T:2,cam:[26,8,2.75,[0,1.08,0]],f(t){const a=-2*PI*t,y=Math.sin(a)*.13,z=Math.cos(a)*.13;body(stand({lh:[.7,1.34+y,z],rh:[-.7,1.34+y,z],e:[.1,-1,-.3]}))}},
 moblumbar:{T:3.2,cam:[72,8,2.55,[0,.36,-.02]],f(t){const s=Math.sin(2*PI*t);const pel=[0,.49,-.2],ch=[0,.545,.25];const k=34*s;body({pel,pr:[84+k,0,0],cr:[84-k,0,0],ch,hr:[62-38*s*-1*-1,0,0],lh:[.17,.045,.27],rh:[-.17,.045,.27],e:[.2,0,-1],lf:[.1,.075,-.6],rf:[-.1,.075,-.6],lk:[0,-1,.3],rk:[0,-1,.3],ld:[0,-.1,-1],rd:[0,-.1,-1],lu:[0,-1,0],ru:[0,-1,0]})}},
 mobescapulas:{T:2.6,cam:[30,14,2.75,[0,1.08,.1]],f(t){const s=ease(wave(t)),w=lerp(8,98,s)*D,z=lerp(.045,-.045,s),sx=.19;const h=k=>[k*(sx+Math.sin(w)*.53),1.32,z+Math.cos(w)*.53];body(stand({sh:[lerp(.01,-.01,s),0,z],lh:h(1),rh:h(-1),e:[.4,-1,-.2]}))}},
 correr:{T:1,cam:[62,7,3.1,[0,.92,.02]],f(t){const F=u=>{const k=Math.max(0,Math.sin(2*PI*u));return[lerp(AN,.46,k),lerp(-.02,.02,k),k]};const l=F(t),r=F(t+.5),b=Math.abs(Math.sin(2*PI*t))*.03;const sw=Math.sin(2*PI*t);const hl=[.23,1.12-sw*.1+.03,.18-sw*.24+.0],hr=[-.23,1.12+sw*.1+.03,.18+sw*.24];
   body({pel:[0,.9+b,0],pr:[6,sw*7,0],cr:[7,-sw*8,0],hr:[3,0,0],lf:[.1,l[0],l[1]-.06],rf:[-.1,r[0],r[1]-.06],ld:[0,-.75*l[2],1],rd:[0,-.75*r[2],1],lh:hl,rh:hr,e:[.25,-.35,-1]})}},
};
/* ---- implementos de gimnasio ---- */
const box=(w,h,d,c,m=mats.bench,rx=0)=>{const o=add(new T.BoxGeometry(w,h,d),m,A(c));o.rotation.x=rx;return o};
const rod=(a,b,r=.02,m=mats.iron)=>{a=Array.isArray(a)?A(a):a;b=Array.isArray(b)?A(b):b;const o=add(new T.CylinderGeometry(r,r,a.distanceTo(b),14),m,mid(a,b));orient(o,V(0,1,0),b.clone().sub(a));return o};
const disc=(c,r,w,m=mats.iron)=>{const o=add(new T.CylinderGeometry(r,r,w,40),m,A(c));o.rotation.z=PI/2;return o};
function bar(c,r=.19){c=A(c);rod(c.clone().add(V(-.72,0,0)),c.clone().add(V(.72,0,0)),.014,mats.steel);for(const s of[1,-1]){disc([c.x+s*.58,c.y,c.z],r,.045);disc([c.x+s*.612,c.y,c.z],r*.55,.02,mats.acc);disc([c.x+s*.545,c.y,c.z],r*.72,.03,mats.bench)}}
const up=(pel,a,l=.48)=>[pel[0],pel[1]+l*Math.cos(a*D),pel[2]+l*Math.sin(a*D)];
const feet=(w,o=.3)=>({lf:[w,AN,-.03],rf:[-w,AN,-.03],lk:[.35,0,1],rk:[-.35,0,1],ld:[o,0,1],rd:[-o,0,1]});
/* interpola entre poses clave: [[t,{...}],...] cíclico */
function key(K,t){let i=K.length-1;for(let j=0;j<K.length;j++)if(t>=K[j][0])i=j;const a=K[i],b=K[(i+1)%K.length],t1=b[0]>a[0]?b[0]:1,s=ease((t-a[0])/(t1-a[0]||1)),o={};for(const k in a[1])o[k]=Array.isArray(a[1][k])?L3(a[1][k],b[1][k],s):typeof a[1][k]==='number'?lerp(a[1][k],b[1][k],s):a[1][k];return o}
const squat=(s,o={})=>{const a=lerp(o.a0||3,o.a1||40,s),pel=[0,lerp(.925,o.y||.5,s),lerp(0,o.z||-.27,s)];return{a,pel,ch:up(pel,a),q:rotE([a,0,0]),p:{pel,pr:[a,0,0],hr:[a*.35,0,0],...feet(o.w||.2)}}};
Object.assign(X,{
 sentadilla:{T:3,cam:[48,8,3.6,[0,.85,-.05]],f(t){const q=squat(hold(t,.4,.06)),c=A(q.ch).add(V(0,.0,-.125).applyQuaternion(q.q));body({...q.p,lh:[.34,c.y-.01,c.z],rh:[-.34,c.y-.01,c.z],e:[.5,-1,-.5]});bar(c.toArray())}},
 sentaire:{T:2.6,cam:[48,8,3.2,[0,.82,0]],f(t){const s=hold(t,.4,.06),q=squat(s,{y:.44,a1:34});const y=q.ch[1]-.05,k=lerp(.12,1,s);body({...q.p,lh:[lerp(.25,.13,s),lerp(.9,y,s),lerp(.06,q.ch[2]+.52,s)],rh:[-lerp(.25,.13,s),lerp(.9,y,s),lerp(.06,q.ch[2]+.52,s)],e:[.4,-.6,-.6]})}},
 goblet:{T:2.8,cam:[44,8,3.2,[0,.82,0]],f(t){const q=squat(hold(t,.4,.08),{y:.45,a1:22,z:-.2,w:.22}),c=A(q.ch).add(V(0,-.1,.2).applyQuaternion(q.q));body({...q.p,lh:[.07,c.y,c.z],rh:[-.07,c.y,c.z],e:[.5,-1,.1]});kb(c.clone().add(V(0,.02,.02)),V(0,-1,.05))}},
 sentbanco:{T:3,cam:[60,8,3.2,[0,.8,-.1]],f(t){const s=hold(t,.36,.14),q=squat(s,{y:.555,a1:28,z:-.4,w:.19});box(.5,.07,.36,[0,.4,-.46]);for(const x of[-.2,.2])for(const z of[-.6,-.32])rod([x,0,z],[x,.38,z],.018);const y=q.ch[1]-.06;body({...q.p,lh:[.12,lerp(1.2,y,s),q.ch[2]+.5],rh:[-.12,lerp(1.2,y,s),q.ch[2]+.5],e:[.4,-1,0]})}},
 jumpsquat:{T:1.9,cam:[50,7,3.5,[0,.98,0]],f(t){const s=t<.6?wave(clamp(t/.6)):0,j=t>.55?Math.sin(clamp((t-.55)/.42)*PI)*.3:0,q=squat(s,{y:.52,a1:36}),k=j/.3;const w=lerp(.86,q.ch[1]-.35,s);const pel=[0,q.pel[1]+j,q.pel[2]];body({...q.p,pel,lf:[.17,AN+j*.93,-.03],rf:[-.17,AN+j*.93,-.03],ld:[.2,-1.3*k,1],rd:[-.2,-1.3*k,1],lh:[.28,lerp(w,1.1+j,k),lerp(lerp(.05,.3,s),-.22,k)],rh:[-.28,lerp(w,1.1+j,k),lerp(lerp(.05,.3,s),-.22,k)],e:[.4,-.1,-1]})}},
 thruster:{T:3.2,cam:[38,8,3.7,[0,1,0]],f(t){const s=t<.55?wave(t/.55):0,k=t>.42?hold(clamp((t-.42)/.58),.42,.1):0,q=squat(s,{y:.48,a1:20,z:-.18});const y=lerp(q.ch[1]-.0,q.ch[1]+.5,k),z=q.ch[2]+lerp(.13,.0,k);for(const m of[1,-1])db(V(m*.22,y+.01,z),V(1,0,.4*m));body({...q.p,lh:[.22,y,z],rh:[-.22,y,z],e:[.5,-1,.3]})}},
 militar:{T:2.8,cam:[34,7,3.7,[0,1.05,0]],f(t){const k=hold(t,.38,.1),y=lerp(1.37,1.93,k),z=lerp(.17,.0,k)+Math.sin(k*PI)*.04;body(stand({lh:[.25,y,z],rh:[-.25,y,z],e:[.35,-1,.1],...feet(.16)}));bar([0,y,z+.01],.15)}},
 pesomuerto:{T:3.2,cam:[52,8,3.5,[0,.78,0]],f(t){const s=hold(t,.4,.06),a=lerp(0,64,s),pel=[0,lerp(.925,.6,s),lerp(0,-.29,s)],y=lerp(.86,.235,s),z=lerp(.125,.13,s);body({pel,pr:[a,0,0],hr:[a*.45,0,0],...feet(.14,.15),lk:[.1,0,1],rk:[-.1,0,1],lh:[.27,y,z],rh:[-.27,y,z],e:[.3,0,-1]});bar([0,y-.015,z],.21)}},
 rdl:{T:3.2,cam:[60,8,3.5,[0,.85,0]],f(t){const s=hold(t,.4,.06),a=lerp(0,74,s),pel=[0,lerp(.925,.86,s),lerp(0,-.24,s)],c=up(pel,a),y=lerp(.86,c[1]-.56,s),z=lerp(.125,.11,s);body({pel,pr:[a,0,0],hr:[a*.55,0,0],...feet(.13,.12),lh:[.24,y,z],rh:[-.24,y,z],e:[.3,0,-1]});bar([0,y-.015,z],.17)}},
 remobarra:{T:2.4,cam:[56,8,3.4,[0,.8,.02]],f(t){const k=hold(t,.38,.08),a=60,pel=[0,.8,-.24],c=up(pel,a),y=lerp(c[1]-.56,c[1]-.23,k),z=lerp(.17,.02,k);body({pel,pr:[a,0,0],hr:[38,0,0],...feet(.15,.15),lh:[.27,y,z],rh:[-.27,y,z],e:[.45,.5,-1]});bar([0,y-.01,z],.17)}},
 powerclean:{T:3.6,cam:[50,8,3.7,[0,.88,0]],f(t){const P=key([[0,{pel:[0,.6,-.29],a:62,b:[.235,.13],e:[.3,0,-1],h:0}],[.2,{pel:[0,.78,-.2],a:46,b:[.6,.12],e:[.3,0,-1],h:0}],[.31,{pel:[0,.97,.02],a:-4,b:[1.02,.1],e:[1,.6,-.3],h:.05}],[.42,{pel:[0,.76,-.12],a:8,b:[1.21,.13],e:[.2,-.5,1],h:0}],[.56,{pel:[0,.925,0],a:0,b:[1.4,.14],e:[.2,-.5,1],h:0}],[.7,{pel:[0,.925,0],a:0,b:[1.4,.14],e:[.2,-.5,1],h:0}],[.84,{pel:[0,.9,-.03],a:14,b:[.84,.14],e:[.4,0,-1],h:0}]],t);const y=P.b[0],z=P.b[1];const F=feet(.17,.2);F.lf[1]+=P.h;F.rf[1]+=P.h;F.ld[1]=F.rd[1]=-P.h*9;body({pel:P.pel,pr:[P.a,0,0],hr:[P.a*.45,0,0],...F,lh:[.26,y,z],rh:[-.26,y,z],e:P.e});bar([0,y,z+.02],.21)}},
 remounil:{T:2.4,cam:[-48,14,3.2,[0,.62,-.05]],f(t){const k=hold(t,.38,.08);box(.3,.09,1.15,[.14,.4,-.05]);for(const z of[-.5,.4])box(.24,.36,.05,[.14,.18,z],mats.iron);body({pel:[0,.86,-.27],pr:[84,0,0],cr:[84,0,4*k],hr:[64,0,0],lh:[.2,.47,.22],rh:[-.23,lerp(.4,.76,k),lerp(.22,0,k)],le:[.5,0,-1],re:[-.35,.6,-1],lf:[.12,.51,-.62],lk:[0,-1,.35],ld:[0,-.1,-1],lu:[0,-1,0],rf:[-.17,AN,-.3],rk:[-.1,0,1]});db(V(-.23,lerp(.385,.745,k),lerp(.22,0,k)),V(0,0,1))}},
 pressinc:{T:2.8,cam:[56,10,3.2,[0,.72,-.08]],f(t){const k=hold(t,.38,.1),a=-46,pel=[0,.55,.06],c=up(pel,a);const n=V(0,Math.sin(-a*D),Math.cos(a*D)),bc=A(up(pel,a,.33)).addScaledVector(V(0,-Math.sin(46*D),-Math.cos(46*D)),.165);box(.3,.82,.07,bc.toArray(),mats.bench,-46*D);box(.32,.07,.34,[0,.4,.12]);rod([0,.38,.1],[0,.03,.1],.03);rod([0,.62,-.42],[0,.03,-.5],.03);box(.5,.04,.06,[0,.02,-.5],mats.iron);box(.5,.04,.06,[0,.02,.12],mats.iron);
   const h=m=>[m*lerp(.33,.17,k),lerp(c[1]+.08,c[1]+.5,k),lerp(c[2]+.17,c[2]+.12,k)];body({pel,pr:[a,0,0],hr:[a+8,0,0],lh:h(1),rh:h(-1),e:[1,-.8,.1],lf:[.24,AN,.45],rf:[-.24,AN,.45],lk:[.3,.6,1],rk:[-.3,.6,1]});for(const m of[1,-1])db(A(h(m)),V(1,0,0))}},
 banca:{T:2.8,cam:[50,14,3.3,[0,.62,-.1]],f(t){const k=hold(t,.4,.06),pel=[0,.575,.1],ch=[0,.585,-.38];box(.3,.09,1.15,[0,.4,-.2]);for(const z of[-.66,.25])box(.4,.36,.05,[0,.18,z],mats.iron);for(const x of[-.44,.44]){rod([x,0,-.66],[x,1.02,-.66],.022);rod([x,1.0,-.66],[x,1.04,-.6],.02,mats.acc)}
   const y=lerp(1.12,.76,k),z=lerp(-.38,-.25,k);body({pel,pr:[-90,0,0],ch,cr:[-88,0,0],hr:[-86,0,0],lh:[.3,y,z],rh:[-.3,y,z],e:[1,-.7,.35],lf:[.27,AN,.42],rf:[-.27,AN,.42],lk:[.2,1,.6],rk:[-.2,1,.6]});bar([0,y+.02,z],.18)}},
 jalon:{T:2.6,cam:[-52,8,3.7,[0,.95,.15]],f(t){const k=hold(t,.38,.1),a=lerp(-2,-12,k),pel=[0,.58,-.05],c=up(pel,a),y=lerp(1.53,1.1,k),z=lerp(.12,.16,k);box(.34,.07,.34,[0,.43,-.05]);rod([0,.4,-.05],[0,.03,-.05],.035);box(.09,1.95,.09,[0,.975,.72],mats.iron);box(.07,.07,.68,[0,1.93,.42],mats.iron);box(.5,.04,.9,[0,.02,.3],mats.iron);for(let i=0;i<7;i++)box(.24,.05,.1,[0,.2+i*.06+(i>2?0:0),.62],i%2?mats.bench:mats.steel);rod([-.2,.74,.3],[.2,.74,.3],.055,mats.ball);rod([0,.74,.3],[0,.74,.68],.02);
   rod([0,1.9,.14],[0,y+.05,z],.006,mats.steel);rod([-.3,y+.03,z],[.3,y+.03,z],.014,mats.steel);for(const s of[1,-1])rod([s*.3,y+.03,z],[s*.5,y-.05,z],.017,mats.steel);body({pel,pr:[a,0,0],hr:[a-6,0,0],lh:[.38,y-.02,z],rh:[-.38,y-.02,z],e:[.7,-1,-.25],lf:[.15,AN,.33],rf:[-.15,AN,.33]})}},
 remopolea:{T:2.6,cam:[-58,10,3.3,[0,.6,.22]],f(t){const k=hold(t,.38,.1),a=lerp(16,-7,k),pel=[0,.44,-.28],c=up(pel,a),y=lerp(.74,.66,k),z=lerp(c[2]+.5,c[2]+.17,k);box(.32,.08,.95,[0,.29,-.05]);for(const q of[-.42,.3])box(.26,.25,.05,[0,.125,q],mats.iron);box(.09,1.35,.09,[0,.675,.98],mats.iron);for(let i=0;i<8;i++)box(.24,.05,.1,[0,.5+i*.06,.9],i%2?mats.bench:mats.steel);box(.5,.3,.03,[0,.34,.6],mats.iron,-.25);rod([0,.42,.9],[0,y,z+.08],.006,mats.steel);for(const s of[1,-1])rod([0,y,z+.08],[s*.06,y,z],.012,mats.steel);
   body({pel,pr:[a,0,0],hr:[a*.3,0,0],lh:[.055,y,z-.02],rh:[-.055,y,z-.02],e:[.35,-.5,-1],lf:[.13,.36,.48],rf:[-.13,.36,.48],lk:[.1,1,0],rk:[-.1,1,0],ld:[.1,1,.25],rd:[-.1,1,.25],lu:[0,-.2,1],ru:[0,-.2,1]})}},
 pallof:{T:2.8,cam:[-22,10,3.4,[.2,.95,.1]],f(t){const k=hold(t,.36,.16),z=lerp(.2,.56,k),y=1.22;box(.1,1.75,.1,[.95,.875,.1],mats.iron);box(.34,.04,.5,[.95,.02,.1],mats.iron);disc([.88,y,.1],.05,.03,mats.acc);rod([.88,y,.12],[.03,y,z],.006,mats.steel);body(stand({pel:[0,.88,-.04],pr:[4,0,0],...feet(.2,.2),lh:[.035,y,z],rh:[-.035,y,z],e:[.6,-1,-.2]}));rod([-.05,y,z+.03],[.05,y,z+.03],.018,mats.steel)}},
 russian:{T:2.2,cam:[34,16,2.6,[0,.36,.1]],f(t){const y=Math.sin(2*PI*t)*52,pel=[0,.13,-.12],a=-36,q=rotE([-26,y,0]),c=up(pel,a),h=A(c).add(V(0,-.2,.33).applyQuaternion(q)),x=V(1,0,0).applyQuaternion(q);body({pel,pr:[a,0,0],cr:[a+6,y*.75,0],hr:[-12,y*.6,0],lh:h.clone().addScaledVector(x,.1).toArray(),rh:h.clone().addScaledVector(x,-.1).toArray(),e:[.8,-.8,-.2],lf:[.08,.3,.62],rf:[-.08,.3,.62],lk:[.1,1,0],rk:[-.1,1,0],ld:[0,.55,1],rd:[0,.55,1]});ball(h,.1)}},
 russiankb:{T:2.2,cam:[34,16,2.6,[0,.36,.1]],f(t){const y=Math.sin(2*PI*t)*52,pel=[0,.13,-.12],a=-36,q=rotE([-26,y,0]),c=up(pel,a),h=A(c).add(V(0,-.2,.33).applyQuaternion(q)),x=V(1,0,0).applyQuaternion(q);body({pel,pr:[a,0,0],cr:[a+6,y*.75,0],hr:[-12,y*.6,0],lh:h.clone().addScaledVector(x,.1).toArray(),rh:h.clone().addScaledVector(x,-.1).toArray(),e:[.8,-.8,-.2],lf:[.08,.3,.62],rf:[-.08,.3,.62],lk:[.1,1,0],rk:[-.1,1,0],ld:[0,.55,1],rd:[0,.55,1]});kb(h.clone().add(V(0,.04,0)),V(0,-1,.25))}},
 deadbug:{T:4,cam:[64,16,3.35,[0,.32,.08]],f(t){const u=t<.5?hold(t*2,.38,.1):0,v=t>=.5?hold(t*2-1,.38,.1):0;const H=(s,k)=>[s*.2,lerp(.68,.2,k),lerp(-.36,-.9,k)],F=(s,k)=>[s*.1,lerp(.52,.17,k),lerp(.56,.96,k)];body({pel:[0,.115,.12],pr:[-90,0,0],ch:[0,.12,-.36],cr:[-90,0,0],hr:[-80,0,0],lh:H(1,u),rh:H(-1,v),e:[1,0,.2],rf:F(-1,u),lf:F(1,v),lk:[.05,1,0],rk:[-.05,1,0],ld:[0,.9,.5],rd:[0,.9,.5]})}},
 escaladores:{T:1.1,cam:[62,14,3.05,[0,.36,-.05]],f(t){const F=(s,u)=>{const k=ease(wave(((u%1)+1)%1));return[[s*.1,lerp(.13,.2,k)+Math.sin(k*PI)*.05,lerp(-.8,-.12,k)],[0,-1,lerp(.25,-.35,k)],[s*.05,lerp(-1,-.35,k),lerp(.2,1,k)]]};const l=F(1,t),r=F(-1,t+.5);body({...PK,pel:[0,.43,.01],lf:l[0],ld:l[1],lk:l[2],rf:r[0],rd:r[1],rk:r[2]})}},
 plancha:{T:3,cam:[64,13,3.05,[0,.28,-.05]],f(t){const b=Math.sin(2*PI*t)*.006;body({pel:[0,.272+b,-.034],pr:[80.5,0,0],hr:[62,0,0],lh:[.13,.045,.66],rh:[-.13,.045,.66],e:[.25,-1,-.35],lf:[.1,.13,-.86],rf:[-.1,.13,-.86],ld:[0,-1,.25],rd:[0,-1,.25],lk:[0,-1,.1],rk:[0,-1,.1]})}},
 bici:{T:1.1,cam:[62,8,3.6,[0,.82,.05]],f(t){const c=V(0,.33,.06),r=.15,a=2*PI*t;const P=s=>{const w=a+(s>0?0:PI);return V(s*.13,c.y+Math.cos(w)*r,c.z+Math.sin(w)*r)};const l=P(1),q=P(-1);disc([0,.36,.52],.23,.05);disc([0,.36,.52],.14,.06,mats.acc);disc([0,.33,.06],.075,.05,mats.steel);rod([0,.33,.06],[0,.9,-.21],.032,mats.bench);rod([0,.33,.06],[0,.38,.52],.03,mats.bench);rod([0,.36,.5],[0,1.03,.4],.03,mats.bench);rod([0,.5,-.02],[0,.72,.44],.03,mats.bench);box(.2,.06,.26,[0,.93,-.23],mats.iron);rod([-.22,1.06,.42],[.22,1.06,.42],.018);box(.5,.04,.07,[0,.02,-.35],mats.iron);box(.5,.04,.07,[0,.02,.72],mats.iron);rod([0,.03,-.35],[0,.33,.06],.03,mats.bench);rod([0,.03,.72],[0,.36,.52],.03,mats.bench);
   for(const[s,p]of[[1,l],[-1,q]]){rod([s*.06,c.y,c.z],[s*.06,p.y,p.z],.014,mats.steel);box(.1,.022,.1,[p.x,p.y,p.z+.03],mats.iron)}
   const f=p=>[p.x,p.y+.085,p.z-.03];body({pel:[0,1.0,-.22],pr:[30,0,0],hr:[12,0,0],lh:[.19,1.09,.4],rh:[-.19,1.09,.4],e:[.4,-1,-.3],lf:f(l),rf:f(q),ld:[.05,-.12,1],rd:[-.05,-.12,1],lk:[.05,.3,1],rk:[-.05,.3,1]})}},
 eliptica:{T:1.7,cam:[60,8,3.9,[0,.98,.05]],f(t){const a=2*PI*t,F=s=>{const w=a+(s>0?0:PI);return[s*.12,.27+Math.cos(w)*.085,Math.sin(w)*.23]};const l=F(1),r=F(-1);const hz=s=>{const w=a+(s>0?0:PI);return .4-Math.sin(w)*.15};box(.5,.05,1.5,[0,.03,0],mats.iron);disc([0,.34,-.62],.25,.06);disc([0,.34,-.62],.13,.075,mats.acc);box(.09,1.15,.09,[0,.6,.66],mats.bench,-.08);box(.28,.18,.05,[0,1.27,.62],mats.iron,-.4);rod([-.27,.95,.62],[.27,.95,.62],.02);
   for(const[s,f]of[[1,l],[-1,r]]){box(.13,.035,.34,[f[0],f[1]-.02,f[2]+.03],mats.iron);rod([s*.12,f[1]-.04,f[2]-.1],[s*.12,.34+(f[1]-.27)*1.2,-.62],.018,mats.steel);const z=hz(s);const h=V(s*.27,1.3,z),pv=V(s*.27,.95,.62);rod(h.clone().add(V(0,.05,-.02)),pv,.017,mats.steel);rod(pv,V(s*.2,.32,.62-(z-.4)*1.3),.017,mats.steel);rod(V(s*.2,.32,.62-(z-.4)*1.3),V(s*.13,f[1]-.03,f[2]+.18),.017,mats.steel)}
   body({pel:[0,1.1+Math.cos(2*a)*.012,-.02],pr:[5,0,0],hr:[2,0,0],lh:[.27,1.3,hz(1)],rh:[-.27,1.3,hz(-1)],e:[.4,-1,-.6],lf:[l[0],l[1]+.078,l[2]-.03],rf:[r[0],r[1]+.078,r[2]-.03]})}},
 cuerda:{T:.72,cam:[34,7,3.6,[0,.95,0]],f(t){const a=2*PI*t,j=Math.max(0,Math.cos(a))*.1,y=.98+j*.6,w=a;const c=V(0,y,.06);const pts=[];for(let i=0;i<=28;i++){const u=i/28,x=lerp(.4,-.4,u),m=Math.pow(Math.sin(u*PI),.55)*.97;pts.push(V(x*(1+.0*m),c.y-Math.cos(w)*m,c.z-Math.sin(w)*m))}add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,.009,8),mats.ball);body(stand({pel:[0,.905+j,0],lf:[.08,AN+j,-.03],rf:[-.08,AN+j,-.03],ld:[.1,-j*6,1],rd:[-.1,-j*6,1],lh:[.36,y,.06],rh:[-.36,y,.06],e:[.3,-.2,-1]}))}},
 estocadatras:{T:4,cam:[58,8,3.3,[0,.82,-.1]],f(t){const d=t<.5?1:-1,s=hold((t%.5)*2,.38,.08);const st=clamp(s*1.6),pel=[0,lerp(.92,.57,ease(clamp(s*1.15-.1))),lerp(0,-.24,s)];const back=[-d*.1,AN+Math.sin(st*PI)*.1+.055*st,lerp(-.03,-.72,ease(st))],fr=[d*.1,AN,-.03+.05];const bd=[0,-1.1*st,1],bk=[0,-st,lerp(1,.35,st)];const c=up(pel,6);const o=d>0?{lf:fr,rf:back,rd:bd,rk:bk,ld:[0,0,1],lk:[.05,0,1]}:{rf:fr,lf:back,ld:bd,lk:bk,rd:[0,0,1],rk:[-.05,0,1]};body({pel,pr:[6,0,0],hr:[2,0,0],lh:[.27,c[1]-.56,c[2]+.03],rh:[-.27,c[1]-.56,c[2]+.03],e:[.3,0,-1],...o});for(const m of[1,-1])db(V(m*.27,c[1]-.585,c[2]+.03),V(0,0,1))}},
 zancada:{T:4,cam:[58,8,3.4,[0,.82,.15]],f(t){const d=t<.5?1:-1,s=hold((t%.5)*2,.38,.08);const st=ease(clamp(s*1.6)),pel=[0,lerp(.92,.53,ease(clamp(s*1.15-.1))),lerp(0,.3,s)];const fr=[d*.1,AN+Math.sin(st*PI)*.12,lerp(-.03,.62,st)],back=[-d*.1,AN+.06*st,lerp(-.03,-.12,st)];const bd=[0,-1.1*st,1],bk=[0,-st,lerp(1,.35,st)];const c=up(pel,4);const o=d>0?{lf:fr,rf:back,rd:bd,rk:bk,ld:[0,0,1],lk:[.05,0,1]}:{rf:fr,lf:back,ld:bd,lk:bk,rd:[0,0,1],rk:[-.05,0,1]};body({pel,pr:[4,0,0],hr:[2,0,0],lh:[.27,c[1]-.56,c[2]+.03],rh:[-.27,c[1]-.56,c[2]+.03],e:[.3,0,-1],...o});for(const m of[1,-1])db(V(m*.27,c[1]-.585,c[2]+.03),V(0,0,1))}},
 granjero:{T:1.3,cam:[44,8,3.2,[0,.84,0]],f(t){const F=(s,u)=>{u=((u%1)+1)%1;const g=u<.55,k=g?u/.55:(u-.55)/.45;return g?[[s*.1,AN,lerp(.24,-.28,k)],[0,-.15*k,1]]:[[s*.1,AN+Math.sin(k*PI)*.12,lerp(-.28,.24,ease(k))],[0,lerp(-.7,.25,k),1]]};const l=F(1,t),r=F(-1,t+.5),b=Math.abs(Math.sin(2*PI*t))*.02,w=Math.sin(2*PI*t);body({pel:[0,.875+b,0],pr:[3,w*5,0],cr:[3,-w*3,0],hr:[0,0,0],lf:l[0],ld:l[1],rf:r[0],rd:r[1],lk:[0,0,1],rk:[0,0,1],lh:[.29,.79+b,.03-w*.03],rh:[-.29,.79+b,.03+w*.03],e:[.3,0,-1]});for(const m of[1,-1])db(V(m*.29,.765+b,.03-m*w*.03),V(0,0,1))}},
 skipping:{T:.8,cam:[58,7,3.2,[0,.94,.03]],f(t){const F=u=>Math.max(0,Math.sin(2*PI*u));const l=F(t),r=F(t+.5),w=Math.sin(2*PI*t),b=Math.abs(w)*.04;const P=(s,k)=>[s*.1,lerp(AN,.56,k),lerp(-.05,.2,k)];body({pel:[0,.905+b,0],pr:[2,w*6,0],cr:[2,-w*8,0],hr:[0,0,0],lf:P(1,l),rf:P(-1,r),ld:[0,-.45*l,1],rd:[0,-.45*r,1],lh:[.24,1.13-w*.14,.14-w*.26],rh:[-.24,1.13+w*.14,.14+w*.26],e:[.25,-.4,-1]})}},
 slam:{T:2.4,cam:[50,8,3.7,[0,.98,.08]],f(t){const P=key([[0,{pel:[0,.58,-.26],a:52,h:[.15,.34],e:[.5,.1,-.6]}],[.1,{pel:[0,.58,-.26],a:52,h:[.15,.34],e:[.5,.1,-.6]}],[.42,{pel:[0,.94,.0],a:-7,h:[1.88,.0],e:[.6,.2,.7]}],[.5,{pel:[0,.94,.0],a:-9,h:[1.86,-.05],e:[.6,.2,.7]}],[.64,{pel:[0,.66,-.24],a:50,h:[.55,.36],e:[.5,.1,-.6]}],[.8,{pel:[0,.6,-.26],a:52,h:[.4,.34],e:[.5,.1,-.6]}]],t);
   const y=P.h[0],z=P.h[1];let by=y,bz=z;if(t>.61){const u=clamp((t-.61)/.07);by=lerp(.62,.115,u*u);bz=.36;if(t>.68)by=.115+Math.abs(Math.sin(clamp((t-.68)/.14)*PI))*.07}if(t<.1)by=.14;body({pel:P.pel,pr:[P.a,0,0],hr:[P.a*.5,0,0],...feet(.2,.25),lh:[.11,y+.02,z],rh:[-.11,y+.02,z],e:P.e});ball(V(0,by,bz),.115,0)}},
 bulgara:{T:3,cam:[62,8,3.5,[0,.9,-.12]],f(t){const s=hold(t,.4,.08);box(.36,.4,.34,[-.1,.2,-.74]);box(.38,.05,.36,[-.1,.425,-.74],mats.iron);const pel=[0,lerp(.86,.5,s),lerp(-.08,-.19,s)],a=lerp(3,6,s),c=up(pel,a);body({pel,pr:[a,0,0],hr:[a*.4,0,0],lf:[.1,AN,.26],ld:[.08,0,1],lk:[.05,0,1],rf:[-.1,.5,-.66],rd:[0,-.9,-.7],rk:[0,-1,lerp(.6,.2,s)],lh:[.25,c[1]-.5,c[2]+.06],rh:[-.25,c[1]-.5,c[2]+.06],e:[.3,0,-1]})}},
 lanzafront:{T:2.4,cam:[62,8,4.3,[0,.95,.62]],f(t){box(1.3,1.9,.06,[0,.95,1.72],mats.bench);const P=key([[0,{pel:[0,.86,-.04],a:8,h:[1.2,.2],e:[.6,-.6,-.6]}],[.18,{pel:[0,.8,-.08],a:14,h:[1.14,.16],e:[.6,-.6,-.6]}],[.32,{pel:[0,.9,.04],a:-2,h:[1.3,.58],e:[.6,0,-.4]}],[.5,{pel:[0,.88,.0],a:4,h:[1.28,.5],e:[.6,0,-.4]}],[.78,{pel:[0,.86,-.02],a:6,h:[1.25,.4],e:[.6,-.6,-.6]}]],t);const y=P.h[0],z=P.h[1];let b=V(0,y+.02,z+.1);if(t>.3&&t<.8){const u=(t-.3)/.5;b=u<.5?V(0,lerp(y,1.45,u*2),lerp(z+.1,1.6,u*2)):V(0,lerp(1.45,1.27,(u-.5)*2),lerp(1.6,.52,(u-.5)*2))}else if(t>=.8)b=V(0,lerp(1.27,1.22,(t-.8)/.2),lerp(.52,.3,(t-.8)/.2));const near=t<.3||t>.78;body({pel:P.pel,pr:[P.a,0,0],hr:[P.a*.4,0,0],lf:[.14,AN,.05],rf:[-.14,AN,-.12],ld:[.15,0,1],rd:[-.15,0,1],lk:[.2,0,1],rk:[-.2,0,1],lh:[.1,near?b.y:y,(near?b.z:z)-.05],rh:[-.1,near?b.y:y,(near?b.z:z)-.05],e:P.e});ball(b,.12)}},
 halosent:{T:3.2,cam:[30,12,3.3,[0,1.05,0]],f(t){const s=wave(t),q=squat(s,{y:.56,a1:24,z:-.2});const dy=q.ch[1]-1.399,dz=q.ch[2]-.024;const a=2*PI*t,c=V(Math.sin(a)*.25,1.6+.03*Math.cos(a)+dy,.03+Math.cos(a)*.27+dz),n=V(Math.sin(a),0,Math.cos(a));const k=.11;body({...q.p,lh:c.clone().add(V(k,0,0)).toArray(),rh:c.clone().add(V(-k,0,0)).toArray(),e:[1,.25,.35]});plate(c,V(0,0,1).lerp(n,.35),.13)}},
 burpee:{T:3.6,cam:[64,10,3.6,[0,.62,-.2]],f(t){const ST={pel:[0,.92,0],a:2,hr:0,l:[.27,.86,.06],f:[.13,AN,-.03],d:[.1,0,1],k:[.25,0,1],e:[.3,0,-1]},SQ={pel:[0,.52,-.2],a:58,hr:44,l:[.2,.045,.42],f:[.13,AN,-.03],d:[.1,0,1],k:[.35,0,1],e:[.6,.1,-1]},PL={pel:[0,.405,.017],a:70,hr:48,l:[.2,.045,.42],f:[.1,.13,-.8],d:[0,-1,.25],k:[0,-1,.2],e:[.6,.1,-1]},JU={pel:[0,1.04,0],a:0,hr:-4,l:[.25,1.95,.06],f:[.13,AN+.14,-.03],d:[.1,-1.3,1],k:[.2,0,1],e:[.35,-1,.1]};const P=key([[0,ST],[.16,SQ],[.3,PL],[.5,PL],[.64,SQ],[.8,JU],[.9,ST]],t);body({pel:P.pel,pr:[P.a,0,0],hr:[P.hr,0,0],lh:P.l,rh:[-P.l[0],P.l[1],P.l[2]],lf:P.f,rf:[-P.f[0],P.f[1],P.f[2]],ld:P.d,rd:[-P.d[0],P.d[1],P.d[2]],lk:P.k,rk:[-P.k[0],P.k[1],P.k[2]],e:P.e})}},
 colgado:{T:3,cam:[40,4,4.3,[0,1.32,0]],f(t){for(const x of[-.62,.62])rod([x,0,0],[x,2.46,0],.03,mats.iron);rod([-.66,2.4,0],[.66,2.4,0],.019,mats.steel);const s=hold(t,.35,.2),y=2.375,pel=[0,lerp(1.18,1.24,s),.02];body({pel,pr:[lerp(-2,-5,s),0,0],hr:[0,0,0],lh:[.26,y,0],rh:[-.26,y,0],e:[.35,-1,.1],lf:[.11,lerp(.33,.39,s),.06],rf:[-.11,lerp(.33,.39,s),.06],ld:[.05,-1,.35],rd:[-.05,-1,.35],lk:[.05,0,1],rk:[-.05,0,1]})}},
 desplat:{T:5,cam:[6,10,4.6,[0,.78,0]],f(t){const d=t<.5?1:-1,u=(t%.5)*2,mv=clamp(u/.72),tc=u>.72?wave(clamp((u-.72)/.28)):0,x0=-d*.6,i=Math.min(3,Math.floor(mv*4)),ph=mv*4-i;const st=i+ease(clamp(ph*2)),tr=i+ease(clamp(ph*2-1));const lead=x0+d*(.3*(mv>=1?4:st))+d*.17,trail=x0+d*(.3*(mv>=1?4:tr))-d*.17;const lx=d>0?lead:trail,rx=d>0?trail:lead,cx=(lx+rx)/2;const ly=AN+(mv<1&&ph<.5&&d>0||mv<1&&ph>=.5&&d<0?.05*Math.sin(clamp(ph*2%1)*PI):0),ry=AN+(mv<1&&ph<.5&&d<0||mv<1&&ph>=.5&&d>0?.05*Math.sin(clamp(ph*2%1)*PI):0);const a=lerp(12,62,tc),pel=[cx,lerp(.82,.5,tc)-.02*Math.sin(ph*PI*2)*(mv<1?1:0),lerp(-.06,-.28,tc)],c=up(pel,a);const hy=lerp(c[1]-.4,.07,tc),hz=lerp(.32,.42,tc);body({pel,pr:[a,0,0],hr:[a*.4,0,0],lf:[lx,ly,-.03],rf:[rx,ry,-.03],ld:[.3,0,1],rd:[-.3,0,1],lk:[.4,0,1],rk:[-.4,0,1],lh:[cx+.2,hy,hz],rh:[cx-.2,hy,hz],e:[.5,-.3,-1]})}},
 stepup:{T:3.4,cam:[60,8,4.15,[0,1.03,.2]],f(t){box(.56,.34,.4,[0,.17,.42]);box(.52,.012,.36,[0,.346,.42],mats.iron);const B=.352+AN;const g=[0,.92,-.12],K=[[0,{pel:g,a:2,l:[.1,AN,-.15],r:[-.1,AN,-.15]}],[.12,{pel:[0,.92,-.08],a:8,l:[.1,.62,.12],r:[-.1,AN,-.15]}],[.2,{pel:[0,.92,-.02],a:14,l:[.1,B,.35],r:[-.1,AN,-.15]}],[.36,{pel:[0,1.2,.3],a:10,l:[.1,B,.35],r:[-.1,.46,.02]}],[.46,{pel:[0,1.272,.36],a:2,l:[.1,B,.35],r:[-.1,B,.35]}],[.56,{pel:[0,1.272,.36],a:2,l:[.1,B,.35],r:[-.1,B,.35]}],[.7,{pel:[0,1.1,.2],a:12,l:[.1,B,.35],r:[-.1,.4,-.06]}],[.8,{pel:[0,.92,-.03],a:10,l:[.1,B,.35],r:[-.1,AN,-.15]}],[.9,{pel:[0,.92,-.08],a:6,l:[.1,.58,.1],r:[-.1,AN,-.15]}]];const P=key(K,t),c=up(P.pel,P.a);body({pel:P.pel,pr:[P.a,0,0],hr:[0,0,0],lf:P.l,rf:P.r,ld:[0,0,1],rd:[0,0,1],lh:[.27,c[1]-.56,c[2]+.02],rh:[-.27,c[1]-.56,c[2]+.02],e:[.3,0,-1]});for(const m of[1,-1])db(V(m*.27,c[1]-.585,c[2]+.02),V(0,0,1))}},
 turco:{T:8,dt:.08,cam:[44,14,4.5,[0,.93,.02]],f(t){const A0={pel:[0,.115,0],pr:[-90,0,0],ch:[0,.12,-.48],cr:[-90,0,0],hr:[-80,0,0],rh:[-.2,.66,-.45],lh:[.55,.045,-.2],rf:[-.17,AN,.4],lf:[.2,.08,.84],rk:[-.1,1,0],lk:[.1,1,0],rd:[0,0,1],ld:[.1,.8,.5],le:[.3,-.3,-1],re:[-.5,-.2,1]};
   const A1={...A0,pr:[-50,0,0],ch:[.06,.45,-.33],cr:[-36,0,-14],hr:[-40,0,0],rh:[-.12,.99,-.36],lh:[.42,.045,-.5],le:[.6,0,-1]};
   const A2={...A0,pel:[.04,.44,-.06],pr:[8,0,-28],ch:[.27,.83,-.06],cr:[8,0,-50],hr:[0,0,-20],rh:[.02,1.46,-.04],lh:[.5,.045,-.16],le:[1,0,-.6],lf:[.14,.1,-.46],ld:[0,-1,.2],lk:[.05,-1,.5]};
   const A3={...A2,pel:[0,.53,0],pr:[0,0,0],ch:[0,1.01,.0],cr:[0,0,0],hr:[-14,0,0],rh:[-.18,1.53,.0],lh:[.42,.78,.02],le:[.3,0,-1]};
   const A4={...A3,pel:[0,.925,.24],ch:[0,1.405,.24],rh:[-.18,1.92,.24],lh:[.36,.95,.26],lf:[.15,AN,.22],rf:[-.17,AN,.22],ld:[.1,0,1],rd:[-.1,0,1],lk:[.1,0,1],rk:[-.1,0,1]};
   const K=[[0,A0],[.05,A0],[.15,A1],[.28,A2],[.37,A3],[.47,A4],[.55,A4],[.65,A3],[.74,A2],[.87,A1],[.96,A0]];const P=key(K,t);body(P);kb(A(P.rh).add(V(0,.05,0)),V(-.35,-.72,-.6))}},
});
function lerp3(a,b,s){return a.clone().lerp(b,s).toArray()}

const X1={g:[1,0,0]},Y1={g:[0,1,0]},Z1={g:[0,0,1]},FL={floor:1},toMid=y=>({f:(p,k,s)=>({n:[-s,y||0,0]})});
const HANDS={sentadilla:X1,militar:X1,pesomuerto:X1,rdl:X1,remobarra:X1,powerclean:X1,banca:X1,jalon:X1,kbpm:X1,swing:X1,goblet:Y1,thruster:{f:(p,k,s)=>({g:[1,0,.4*s]})},pressinc:X1,remounil:{f:(p,k)=>k==='l'?{floor:1}:{g:[0,0,1]}},estocadatras:Z1,zancada:Z1,granjero:Z1,stepup:Z1,kbrot:X1,volante:{f:(p,k,s)=>{const d=A(p.lh).sub(A(p.rh)).normalize();return{g:[-d.y,d.x,0]}}},halo:Y1,
 planchabalon:FL,planchapeso:{f:(p,k)=>p[k+'h'][1]>.052?{g:[0,0,1]}:{floor:1}},planchatalones:FL,planchaext:FL,escaladores:FL,plancha:FL,moblumbar:FL,twistpie:{f:p=>{const d=A(p.lh).sub(A(p.rh)).normalize();return{g:d.toArray()}}},estocadalat:Y1,russian:{f:p=>null,},slam:toMid(-.2),bici:X1,eliptica:Y1,cuerda:X1,remopolea:Y1,pallof:Y1,turco:{f:(p,k)=>k==='r'?{g:[1,0,0]}:p.lh[1]<.06?{floor:1,F:[.5,0,-1]}:{}}};
HANDS.russian={f:(p,k,s)=>{const c=A(p.lh).add(A(p.rh)).multiplyScalar(.5);return{n:c.sub(A(p[k+'h'])).toArray()}}};
HANDS.russiankb=HANDS.russian;
X.mobtobillo.zoom=1;
window.LIST=Object.fromEntries(Object.entries(X).map(([k,v])=>[k,v.T]));window.DT=Object.fromEntries(Object.entries(X).map(([k,v])=>[k,(v.dt||.06)*.75]));

/* piso de goma y muro difuso */
const FT=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#8f959d';g.fillRect(0,0,1024,1024);let r=7;const rn=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<5200;i++){g.fillStyle=['#7a8088','#a7adb5','#6b717a','#b7bcc3'][i%4];g.globalAlpha=.55;g.beginPath();g.arc(rn()*1024,rn()*1024,.8+rn()*2.4,0,7);g.fill()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
const BG=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');const l=g.createLinearGradient(0,0,0,512);l.addColorStop(0,'#e9edf1');l.addColorStop(.6,'#d5dae0');l.addColorStop(1,'#bcc2ca');g.fillStyle=l;g.fillRect(0,0,512,512);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
/* ---- errores frecuentes ---- */
const round=(p,f=24)=>{const a=(p.pr||[0])[0],k=clamp((a-8)/40);p.pr=[a-f*.9*k,0,0];p.cr=[a+f*1.15*k,0,0];p.hr=[a+18*k,0,0];return p};
const down=(p,y0=.92,y1=.5)=>clamp((y0-p.pel[1])/(y0-y1));
const PL=(p,y,pr,cr)=>{const c=[0,.562,.45];p.ch=c;p.pel=[p.pel[0],p.pel[1]+y,p.pel[2]];p.pr=[pr,0,0];p.cr=[cr,0,0];return p};
const BAD={
 sentaire:p=>{const k=down(p);p.lk=[lerp(.35,-.2,k),0,1];p.rk=[lerp(-.35,.2,k),0,1];return p},sentadilla:p=>BAD.sentaire(p),
 goblet:p=>{const k=down(p);const a=p.pr[0]+16*k;p.pr=[a-20*k,0,0];p.cr=[a+26*k,0,0];p.hr=[a+14*k,0,0];return p},
 slam:p=>round(p,26),kbpm:p=>round(p,28),pesomuerto:p=>round(p,26),rdl:p=>round(p,26),remobarra:p=>round(p,26),
 swing:p=>{const k=clamp(p.pr[0]/66);p.pel=[0,p.pel[1]-.2*k,p.pel[2]+.13*k];p.pr=[p.pr[0]*(1-.5*k),0,0];p.hr=[0,0,0];return p},
 planchabalon:p=>PL(p,-.13,86,44),plancha:p=>{const c=[0,.345,.42];p.ch=c;p.pel=[0,p.pel[1]-.085,p.pel[2]];p.pr=[92,0,0];p.cr=[62,0,0];return p},planchatalones:p=>PL(p,.2,74,112),
 twistpie:p=>{const y=p.cr[1];p.cr=[6,y*.18,0];p.pr=[4,0,0];p.hr=[2,y*.1,0];return p},
 estocadatras:p=>{const k=down(p,.92,.53);p.pr=[6+16*k,0,0];p.cr=[6+44*k,0,0];p.hr=[6+30*k,0,0];return p},
 banca:p=>{p.e=[1,.25,0];p.pel=[p.pel[0],p.pel[1]+.12,p.pel[2]];return p},
 remounil:p=>{const kk=clamp((p.rh[1]-.4)/.36);round(p,22);p.cr=[p.cr[0],0,26*kk];p.hr=[p.hr[0],0,12*kk];return p},
 powerclean:p=>{const k=clamp((p.lh[1]-.9)/.5);if(p.lh[1]<.5)round(p,20);p.e=[.4,0,-1];p.pr=[p.pr[0]-14*k,0,0];p.hr=[p.pr[0],0,0];return p},
 torax:p=>{p.pel=[p.pel[0],p.pel[1]+.1,p.pel[2]];p.pr=[p.pr[0]+14,0,0];return p},
 halo:p=>{p.sh=[0,.06,0];p.pr=[-8,0,0];p.cr=[-18,0,0];p.hr=[-6,0,0];return p},
 planchapeso:p=>PL(p,-.13,86,44),
 eliptica:p=>{p.pr=[24,0,0];p.cr=[40,0,0];p.hr=[34,0,0];p.pel=[p.pel[0],p.pel[1]-.03,p.pel[2]+.07];return p},
 russian:p=>{p.cr=[p.cr[0]+24,p.cr[1]*.2,0];p.hr=[p.hr[0]+18,p.hr[1]*.3,0];return p},
 russiankb:p=>BAD.russian(p),
 escaladores:p=>{p.pel=[p.pel[0],p.pel[1]+.22,p.pel[2]-.06];p.pr=[p.pr[0]+20,0,0];return p},
 thruster:p=>BAD.sentaire(p),
 stepup:p=>{p.lk=[-.5,0,1];p.pr=[p.pr[0]+18,0,0];p.hr=[p.pr[0],0,0];return p},
 lanzafront:p=>{p.pr=[p.pr[0]+14,0,0];p.cr=[p.pr[0]+34,0,0];p.hr=[p.pr[0]+24,0,0];return p},
 halosent:p=>{const k=down(p,.92,.56);p.lk=[lerp(.35,-.2,k),0,1];p.rk=[lerp(-.35,.2,k),0,1];p.sh=[0,.05,0];p.cr=[p.pr[0]-14,0,0];return p},
 burpee:p=>{const k=clamp((p.pr[0]-58)/12);p.pel=[p.pel[0],p.pel[1]-.13*k,p.pel[2]];p.cr=[p.pr[0]-34*k,0,0];return p},
 colgado:p=>{p.sh=[0,.07,0];p.pel=[p.pel[0],p.pel[1]-.03,p.pel[2]];p.pr=[p.pr[0]-12,0,0];return p},
 desplat:p=>{p.lk=[-.2,0,1];p.rk=[.2,0,1];return round(p,22)},
 bulgara:p=>{const k=down(p,.86,.5);p.pr=[p.pr[0]+26*k,0,0];p.cr=[p.pr[0]+34*k,0,0];p.lf=[p.lf[0],p.lf[1]+.06*k,p.lf[2]-.12];p.ld=[.08,-.7*k,1];p.lk=[0,0,1];return p},
 skipping:p=>{p.pr=[-9,p.pr[1],0];p.cr=[-15,p.cr[1],0];p.hr=[-4,0,0];for(const k of['lf','rf'])p[k]=[p[k][0],AN+(p[k][1]-AN)*.38,p[k][2]*.5];return p},
 volante:p=>{p.sh=[0,.06,0];p.pr=[-7,0,0];p.cr=[-15,0,0];p.hr=[0,0,0];return p},
};
/* qué se mide y qué se marca */
const TEC={sentaire:[['kn','hp'],'rod'],sentadilla:[['kn','hp'],'rod'],goblet:[['kn','hp'],'esp'],slam:[['kn','hp'],'esp'],kbpm:[['kn','hp'],'esp'],pesomuerto:[['kn','hp'],'esp'],rdl:[['kn','hp'],'esp'],remobarra:[['kn','hp','el'],'esp'],swing:[['kn','hp'],'lado'],planchabalon:[['ln'],'lin'],plancha:[['ln','el'],'lin'],planchatalones:[['kn'],'lin'],twistpie:[['kn'],'hom'],estocadatras:[['kn','hp'],'esp'],skipping:[['kn','hp'],'esp'],volante:[['el'],'esp'],bulgara:[['kn','hp'],'esp'],banca:[['el'],'lado'],remounil:[['el'],'esp'],powerclean:[['kn','hp'],'esp'],torax:[['hp'],'esp'],halo:[['el'],'hom'],planchapeso:[['ln'],'lin'],eliptica:[['hp'],'esp'],russian:[['hp'],'esp'],russiankb:[['hp'],'esp'],escaladores:[['ln'],'lin'],thruster:[['kn','hp'],'rod'],stepup:[['kn','hp'],'esp'],lanzafront:[['el'],'esp'],halosent:[['kn','hp'],'rod'],burpee:[['ln'],'lin'],colgado:[['el'],'hom'],desplat:[['kn','hp'],'rod']};
/* flechas de movimiento y rangos de referencia */
const TRK={sentaire:{j:'hip',o:[-250,40]},sentadilla:{j:'hip',o:[-250,40]},pesomuerto:{j:'hip',o:[-190,0]},bulgara:{j:'hip',o:[-200,0]},banca:{j:'hand',o:[-170,0]},remounil:{j:'r',o:[150,0]},powerclean:{j:'hand',o:[-210,0]},torax:{j:'lsh',o:[0,-120]},thruster:{j:'hip',o:[-230,0]},stepup:{j:'hip',o:[-220,0]},halosent:{j:'hip',o:[-230,40]}};
const RG={sentaire:{kn:'60° a 90°',hp:'45° a 75°'},sentadilla:{kn:'60° a 90°',hp:'45° a 75°'},pesomuerto:{kn:'85° a 110°',hp:'40° a 65°'},bulgara:{kn:'cerca de 90°'}};
function pathOf(k){const x=X[k],g0=G,h0=HAND,m0=MUT,P=[];for(let i=0;i<=48;i++){G=new T.Group();HAND=HANDS[k]||{};MUT=null;x.f(i/48);const J=LJ,tj=TRK[k].j;P.push(tj==='hip'?J.lhp.clone().add(J.rhp).multiplyScalar(.5):tj==='hand'?J.l.clone().add(J.r).multiplyScalar(.5):J[tj].clone());G.traverse(o=>{o.geometry&&!o.geometry.userData.keep&&o.geometry.dispose()});HMesh.forEach(m=>m.removeFromParent())}G=g0;HAND=h0;MUT=m0;return P}
function arrows(cx,q,o,lab){lab=lab||['Baja','Sube'];const runs=[];let cur=null;for(let i=1;i<q.length;i++){const dy=q[i][1]-q[i-1][1];if(Math.abs(dy)<1.5)continue;const s=dy>0?1:-1;if(!cur||cur.s!==s){cur={s,p:[q[i-1]]};runs.push(cur)}cur.p.push(q[i])}
  for(const r of runs){const dx=o[0]+(r.s>0?-26:26),p=r.p.map(a=>[a[0]+dx,a[1]+o[1]]);let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(L<50)continue;const co=r.s>0?'#2563eb':'#f59e0b',e=p[p.length-1],b=p[Math.max(0,p.length-4)],an=Math.atan2(e[1]-b[1],e[0]-b[0]);
    cx.lineCap=cx.lineJoin='round';for(const[cc,w]of[['rgba(255,255,255,.95)',17],[co,9]]){cx.strokeStyle=cc;cx.lineWidth=w;cx.beginPath();p.forEach((a,i)=>i?cx.lineTo(...a):cx.moveTo(...a));cx.stroke()}
    for(const[cc,z]of[['rgba(255,255,255,.95)',38],[co,30]]){cx.fillStyle=cc;cx.beginPath();cx.moveTo(e[0]+Math.cos(an)*z*.6,e[1]+Math.sin(an)*z*.6);cx.lineTo(e[0]+Math.cos(an+2.5)*z,e[1]+Math.sin(an+2.5)*z);cx.lineTo(e[0]+Math.cos(an-2.5)*z,e[1]+Math.sin(an-2.5)*z);cx.closePath();cx.fill()}
    const m=p[Math.floor(p.length/2)];cx.font='700 30px Inter,Arial,sans-serif';cx.textAlign=r.s>0?'right':'left';cx.textBaseline='middle';const tx=m[0]+(r.s>0?-22:22);cx.lineWidth=7;cx.strokeStyle='rgba(255,255,255,.95)';cx.strokeText(lab[r.s>0?0:1],tx,m[1]);cx.fillStyle=co;cx.fillText(lab[r.s>0?0:1],tx,m[1])}}
window.TEC=Object.keys(TEC);
const cv2=document.createElement('canvas');cv2.width=cv2.height=S*2;const cx=cv2.getContext('2d');
function ang(a,b,c){return a.clone().sub(b).angleTo(c.clone().sub(b))/D}
window.angs=(k,t)=>{X[k]&&0;G=new T.Group();HAND=HANDS[k]||{};MUT=null;X[k].f(t);HMesh.forEach(m=>m.removeFromParent());return{kn:ang(LJ.lhp,LJ.lkn,LJ.lan),hp:ang(LJ.lsh,LJ.lhp,LJ.lkn),el:ang(LJ.lsh,LJ.lel,LJ.l),ln:ang(LJ.lsh,LJ.lhp,LJ.lan)}};
window.draw=(k,t,mode)=>{const PATH=(mode==='bien'||mode==='ang')&&TRK[k]?pathOf(k):null;const x=X[k],sc=new T.Scene();sc.background=BG;sc.environment=ENV;sc.environmentIntensity=.5;G=new T.Group();sc.add(G);HAND=HANDS[k]||{};MUT=mode==='mal'?BAD[k]:null;
  const l=new T.DirectionalLight('#fff1e0',2.9);l.position.set(1.8,3.6,2.3);l.castShadow=true;l.shadow.mapSize.set(4096,4096);l.shadow.radius=5;l.shadow.bias=-.0005;l.shadow.normalBias=.012;Object.assign(l.shadow.camera,{left:-1.8,right:1.8,top:2.1,bottom:-1.6,near:.5,far:9});sc.add(l);
  const r=new T.DirectionalLight('#d6e4ff',1.6);r.position.set(-2.4,2.4,-2);sc.add(r);
  const f=new T.Mesh(new T.CircleGeometry(9,60),new T.MeshStandardMaterial({map:FT,roughness:.92,envMapIntensity:.5}));f.rotation.x=-PI/2;f.receiveShadow=true;sc.add(f);sc.fog=new T.Fog('#d9dee3',4,8);
  x.f(((t%1)+1)%1);const J=LJ;const[yaw,pi,d0,c]=x.cam,d=d0*(x.zoom||.88),cam=new T.PerspectiveCamera(36,1,.1,30),y=yaw*D,p=pi*D;cam.position.set(c[0]+d*Math.sin(y)*Math.cos(p),c[1]+d*Math.sin(p),c[2]+d*Math.cos(y)*Math.cos(p));cam.lookAt(...c);
  R.render(sc,cam);cx.imageSmoothingQuality='high';cx.drawImage(R.domElement,0,0,S*2,S*2);
  if(PATH){cam.updateMatrixWorld();const W=S*2;arrows(cx,PATH.map(v=>{const q=v.clone().project(cam);return[(q.x+1)/2*W,(1-q.y)/2*W]}),TRK[k].o,TRK[k].lab)}
  if(mode&&TEC[k]){cam.updateMatrixWorld();const W=S*2,P2=v=>{const q=v.clone().project(cam);return[(q.x+1)/2*W,(1-q.y)/2*W]},near=cam.position.x>=0?'l':'r',J2=n=>J[near+n];
    const line=(ps,co,w)=>{const q=ps.map(P2);for(const[cc,ww]of[['rgba(255,255,255,.9)',w+6],[co,w]]){cx.strokeStyle=cc;cx.lineWidth=ww;cx.lineCap=cx.lineJoin='round';cx.beginPath();q.forEach((a,i)=>i?cx.lineTo(...a):cx.moveTo(...a));cx.stroke()}for(const a of[q[0],q[q.length-1]]){cx.fillStyle=co;cx.beginPath();cx.arc(a[0],a[1],w*.95,0,7);cx.fill()}};
    if(mode!=='ang'){const co=mode==='mal'?'#e11d2a':'#0c9f4a',f2=TEC[k][1];
      if(f2==='esp')line(J.sp,co,9);else if(f2==='hom'){line([J.lsh,J.rsh],co,9);line(J.sp,co,6)}else if(f2==='rod'){line([J.lhp,J.lkn,J.lan],co,9);line([J.rhp,J.rkn,J.ran],co,9)}else if(f2==='lin'){line(k==='planchatalones'?[J.lsh,J.lhp,J.lkn]:[J2('sh'),J2('hp'),J2('an')],co,9)}else line([J2('sh'),J2('hp'),J2('kn'),J2('an')],co,9)}
    else{const Q={kn:['Rodilla','hp','kn','an'],hp:['Cadera','sh','hp','kn'],el:['Codo','sh','el',''],ln:['Cuerpo','sh','hp','an']};const lab=[];
      for(const n of TEC[k][0]){const[nm,a,b,c2]=Q[n],A3=J2(a),B3=J2(b),C3=c2?J2(c2):J[near];const v=Math.round(ang(A3,B3,C3));const a2=P2(A3),b2=P2(B3),c3=P2(C3);const u=(p1)=>{const e=Math.hypot(p1[0]-b2[0],p1[1]-b2[1])||1;return[(p1[0]-b2[0])/e,(p1[1]-b2[1])/e,e]};const ua=u(a2),uc=u(c3),r=46;
        cx.lineCap='round';for(const[cc,w]of[['rgba(255,255,255,.95)',10],['#ff8a00',5]]){cx.strokeStyle=cc;cx.lineWidth=w;cx.beginPath();cx.moveTo(b2[0]+ua[0]*Math.min(ua[2],95),b2[1]+ua[1]*Math.min(ua[2],95));cx.lineTo(...b2);cx.lineTo(b2[0]+uc[0]*Math.min(uc[2],95),b2[1]+uc[1]*Math.min(uc[2],95));cx.stroke();
          let t1=Math.atan2(ua[1],ua[0]),t2=Math.atan2(uc[1],uc[0]),dl=t2-t1;while(dl>PI)dl-=2*PI;while(dl<-PI)dl+=2*PI;cx.beginPath();cx.arc(b2[0],b2[1],r,t1,t1+dl,dl<0);cx.stroke()}
        lab.push([nm,v,b2,ua,uc])}
      /* rótulos en columna fija, para que se lean siempre */
      cx.textBaseline='middle';let YY=18;lab.forEach(([nm,v],i)=>{const rg=(RG[k]||{})[TEC[k][0][i]],w=rg?370:252,hh=rg?96:62,x0=18,y0=YY;YY+=hh+10;cx.fillStyle='rgba(18,22,30,.86)';cx.beginPath();cx.roundRect(x0,y0,w,hh,16);cx.fill();cx.fillStyle='#ffb84d';cx.font='600 32px Inter,Arial,sans-serif';cx.textAlign='left';cx.fillText(nm,x0+18,y0+33);cx.fillStyle='#fff';cx.font='700 40px Inter,Arial,sans-serif';cx.textAlign='right';cx.fillText(v+'°',x0+w-16,y0+33);if(rg){cx.fillStyle='#cbd5e1';cx.font='500 25px Inter,Arial,sans-serif';cx.textAlign='left';cx.fillText('Rango de ref.: '+rg,x0+18,y0+74)}})}}
  const u=cv2.toDataURL('image/png');sc.traverse(o=>{o.geometry&&!o.geometry.userData.keep&&o.geometry.dispose()});HMesh.forEach(m=>m.removeFromParent());l.shadow.map&&l.shadow.map.dispose();return u};
window.ready=1;
