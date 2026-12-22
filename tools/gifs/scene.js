import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z),A=a=>V(a[0],a[1],a[2]),D=Math.PI/180,PI=Math.PI;
const lerp=(a,b,s)=>a+(b-a)*s,L3=(a,b,s)=>a.map((v,i)=>lerp(v,b[i],s));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const wave=t=>(1-Math.cos(2*PI*t))/2;                       // 0-1-0
const hold=(t,u=.35,h=.1)=>t<u?ease(t/u):t<u+h?1:t<2*u+h?ease(1-(t-u-h)/u):0; // sube, sostiene, baja, espera
const S=340,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(2);R.setSize(S,S);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;document.body.appendChild(R.domElement);
const C={skin:'#d9a07a',shirt:'#2f56e0',short:'#232936',shoe:'#f3f4f6',sole:'#e8743b',hair:'#33241c',iron:'#2b2f36',steel:'#a9b0ba',acc:'#f0a020',ball:'#e8743b',floor:'#e9ecf1',bench:'#4a5261'};
const M=(c,r=.75,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={};for(const k in C)mats[k]=M(C[k],k==='iron'?.45:.8);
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
function body(p){
  const pel=A(p.pel),q0=rotE(p.pr||[0,0,0]),q1=rotE(p.cr||p.pr||[0,0,0]);
  const ax=(q,v)=>v.applyQuaternion(q);
  const c0=pel.clone().add(ax(q0,V(0,.23,0)));const ch=p.ch?A(p.ch):c0.clone().add(ax(q1,V(0,.25,0)));
  const mid=p.ch?pel.clone().add(ax(q0,V(0,.17,0))).lerp(ch.clone().add(ax(q1,V(0,-.17,0))),.5):c0;
  const bez=t=>pel.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(mid,2*t*(1-t)).addScaledVector(ch,t*t);
  const prof=[[-.2,.07,.07],[-.17,.125,.1],[-.08,.152,.118],[.05,.155,.112],[.2,.14,.1],[.38,.135,.097],[.55,.15,.105],[.72,.172,.115],[.86,.18,.112],[.95,.165,.095],[1.02,.12,.075],[1.07,.065,.055],[1.12,.05,.05]];
  tube(prof.map(([t,rx,rz])=>{const q=q0.clone().slerp(q1,clamp(t)),c=t<0?pel.clone().add(ax(q0,V(0,t*.5,0))):t>1?ch.clone().add(ax(q1,V(0,(t-1)*.5,0))):bez(t);return[c,ax(q,V(1,0,0)),ax(q,V(0,0,1)),rx,rz,t<.13?C.short:t>=1.02?C.skin:C.shirt]}),28);
  // cabeza
  const qh=p.hr?rotE(p.hr):q1,nk=ch.clone().add(ax(q1,V(0,.03,0))),hd=nk.clone().add(ax(q1,V(0,.07,0))).add(ax(qh,V(0,.115,.015)));
  limb(nk,hd,[[0,.052,C.skin],[1,.05,C.skin]]);
  const h=add(new T.SphereGeometry(.105,28,22),mats.skin,hd);h.scale.set(.86,1.12,.98);h.quaternion.copy(qh);
  const hr=add(new T.SphereGeometry(.111,28,16,0,2*PI,0,PI*.52),mats.hair,hd.clone().add(ax(qh,V(0,.012,-.008))));hr.scale.set(.88,1.12,1);hr.quaternion.copy(qh.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.42,0,0))));
  const no=add(new T.SphereGeometry(.018,10,8),mats.skin,hd.clone().add(ax(qh,V(0,-.012,.105))));
  for(const s of[1,-1]){const e=add(new T.SphereGeometry(.024,10,8),mats.skin,hd.clone().add(ax(qh,V(s*.092,-.01,0))));const y=add(new T.SphereGeometry(.011,8,8),mats.hair,hd.clone().add(ax(qh,V(s*.036,.018,.095))))}
  const out={};
  for(const[s,k]of[[1,'l'],[-1,'r']]){
    const so=(p.sh||[0,0,0]),sh=ch.clone().add(ax(q1,V(s*(.185+so[0]),-.045+so[1],so[2])));
    const w=A(p[k+'h']),ep=A(p[k+'e']||p.e||[s*.35,-.3,-1]);if(!p[k+'e']&&p.e)ep.x*=s;
    const[el,ha]=ik(sh,w,.285,.265,ep);
    sph(sh,.062,mats.shirt);limb(sh,el,[[0,.06,C.shirt],[.5,.054,C.skin],[.501,.046,C.skin],[1,.039,C.skin]]);sph(el,.039,mats.skin);
    limb(el,ha,[[0,.039,C.skin],[.3,.043,C.skin],[1,.027,C.skin]]);const hh=sph(ha.clone().addScaledVector(ha.clone().sub(el).normalize(),.03),.043,mats.skin);
    const hp=pel.clone().add(ax(q0,V(s*.088,-.03,0))),an=A(p[k+'f']),kp=A(p[k+'k']||[s*.12,0,1]);
    const[kn,af]=ik(hp,an,.43,.42,kp);
    sph(hp,.088,mats.short);limb(hp,kn,[[0,.09,C.short],[.35,.082,C.short],[.62,.074,C.short],[.63,.064,C.skin],[1,.05,C.skin]]);sph(kn,.05,mats.skin);
    limb(kn,af,[[0,.049,C.skin],[.28,.056,C.skin],[.6,.042,C.skin],[.85,.032,C.skin],[.86,.036,C.shoe],[1,.038,C.shoe]]);
    // zapato
    const fd=A(p[k+'d']||[s*.18,0,1]).normalize(),sd=af.clone().sub(kn).normalize();let up=sd.clone().negate();up.sub(fd.clone().multiplyScalar(up.dot(fd))).normalize();if(p[k+'u'])up=A(p[k+'u']).normalize();
    const heel=af.clone().addScaledVector(fd,-.045).addScaledVector(up,-.03),toe=af.clone().addScaledVector(fd,.15).addScaledVector(up,-.042),x=fd.clone().cross(up);
    tube([[heel.clone().addScaledVector(fd,-.03),x,up,.004,.004,C.shoe],[heel,x,up,.036,.04,C.shoe],[af.clone().addScaledVector(up,-.02).addScaledVector(fd,.03),x,up,.042,.052,C.shoe],[toe.clone().addScaledVector(fd,-.04),x,up,.047,.035,C.shoe],[toe.clone().addScaledVector(fd,.02),x,up,.036,.022,C.shoe],[toe.clone().addScaledVector(fd,.045),x,up,.004,.004,C.shoe]],16);
    out[k]=ha;out[k+'el']=el;out[k+'sh']=sh;out[k+'kn']=kn}
  out.ch=ch;out.q1=q1;out.hd=hd;return out}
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
const PK={pel:[0,.405,.017],pr:[70,0,0],lh:[.21,.045,.47],rh:[-.21,.045,.47],lf:[.1,.13,-.76],rf:[-.1,.13,-.76],ld:[0,-1,.25],rd:[0,-1,.25],lk:[0,-1,.2],rk:[0,-1,.2],e:[.6,.1,-1],hr:[48,0,0]};
const X={
 volante:{T:2.6,cam:[28,8,2.55,[0,1.12,.12]],f(t){const a=Math.sin(2*PI*t)*88*D,c=V(0,1.32,.47),r=.175;const h=s=>[c.x+s*Math.cos(a)*r,c.y+s*Math.sin(a)*r,c.z-.03];const b=body(stand({lh:h(1),rh:h(-1),e:[.7,-1,0]}));plate(c,V(0,0,1),.17,a)}},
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
     const a=kn.clone().add(th.clone().applyQuaternion(q).multiplyScalar(.415)),base=V(s*.1,.13,-.76);const f=base.lerp(a,kk);const fd=V(0,-1,.25).applyQuaternion(q);return[f.toArray(),fd.toArray()]};
   const l=F(1,t<.5?t:0),r=F(-1,t>=.5?t-.5:0);body({...PK,lf:l[0],ld:l[1],rf:r[0],rd:r[1]})}},
 planchaext:{T:4.4,cam:[60,14,3.45,[0,.4,.14]],f(t){const u=i=>{const x=t*4-i;return x>0&&x<1?ease(wave(x)):0};const a1=u(0),p1=u(1),a2=u(2),p2=u(3);const h=(s,k)=>{const q=L3([s*.21,.045,.47],[s*.2,.72,1.02],k);return q},f=(s,k)=>L3([s*.1,.13,-.76],[s*.1,.4,-.8],k),d=k=>[0,-1,.25-.9*k];
   body({...PK,rh:h(-1,a1),lh:h(1,a2),lf:f(1,p1),rf:f(-1,p2),ld:d(p1),rd:d(p2)})}},
 twistpie:{T:2.6,cam:[26,10,3.2,[0,.86,.05]],f(t){const y=Math.sin(2*PI*t)*58,q=rotE([6,y,0]),pq=[4,y*.22,0];const pel=[0,.88,-.02];const ch=V(0,.88+.47,.02);const c=ch.clone().add(V(0,-.17,.42).applyQuaternion(q)),x=V(1,0,0).applyQuaternion(q);
   body({pel,pr:pq,cr:[6,y,0],hr:[2,y,0],lh:c.clone().addScaledVector(x,.05).toArray(),rh:c.clone().addScaledVector(x,-.05).toArray(),lf:[.19,AN,-.03],rf:[-.19,AN,-.03],lk:[.3,0,1],rk:[-.3,0,1],ld:[.25,0,1],rd:[-.25,0,1],e:[.6,-1,0]});db(c.clone().add(V(0,0,.03).applyQuaternion(q)),x)}},
 kbrot:{T:2.6,cam:[26,14,2.9,[0,.85,0]],f(t){const a=2*PI*t,x=Math.sin(a),z=Math.cos(a),X=.33*Math.abs(x)+.03,Z=z*.27+.02,y=.84;const fz=z>0?.02:0;body(stand({pel:[-.025*x,.92,0],lh:[X,y,Z],rh:[-X,y,Z],lf:[.17,AN,-.03],rf:[-.17,AN,-.03],e:[1,.2,-.6]}));kb(V(x>=0?X:-X,y-.02,Z),V(.25*x,-1,.2*z))}},
 estocada:{T:4,cam:[14,8,3.2,[0,.75,0]],f(t){const d=t<.5?1:-1,s=hold((t%.5)*2,.36,.1),x=d*.33*s,a=30*s;const pel=[x,lerp(.83,.56,s),-.16*s];const ch=V(x,pel[1]+.46*Math.cos(a*D),pel[2]+.46*Math.sin(a*D)),c=ch.clone().add(V(0,-.12,.2));
   body({pel,pr:[a,0,0],hr:[a*.3,0,0],lh:[c.x+.06,c.y,c.z],rh:[c.x-.06,c.y,c.z],lf:[.46,AN,-.03],rf:[-.46,AN,-.03],lk:[.55,0,1],rk:[-.55,0,1],ld:[.25,0,1],rd:[-.25,0,1],e:[.7,-1,.1]});db(c.clone().add(V(0,-.02,.03)),V(0,1,0))}},
 hipthrust:{T:2.8,cam:[70,9,3,[0,.42,.05]],f(t){const s=hold(t,.36,.14),sh=V(0,.47,-.42),py=lerp(.2,.46,s),dy=sh.y-py,dz=Math.sqrt(.47*.47-dy*dy),pel=[0,py,sh.z+dz];const a=Math.atan2(-dz,dy)/D;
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
function lerp3(a,b,s){return a.clone().lerp(b,s).toArray()}
window.LIST=Object.fromEntries(Object.entries(X).map(([k,v])=>[k,v.T]));
window.draw=(k,t)=>{const x=X[k],sc=new T.Scene();sc.background=col('#ffffff');G=new T.Group();sc.add(G);
  sc.add(new T.HemisphereLight('#ffffff','#c3cad6',2.1));const l=new T.DirectionalLight('#ffffff',2.3);l.position.set(1.6,3.6,2.4);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.radius=6;l.shadow.bias=-.0006;l.shadow.normalBias=.02;Object.assign(l.shadow.camera,{left:-1.6,right:1.6,top:1.9,bottom:-1.6,near:.5,far:8});sc.add(l);
  const f=new T.Mesh(new T.CircleGeometry(1.02,72),new T.MeshStandardMaterial({color:C.floor,roughness:1}));f.rotation.x=-PI/2;f.receiveShadow=true;sc.add(f);
  x.f(((t%1)+1)%1);const[yaw,pi,d,c]=x.cam,cam=new T.PerspectiveCamera(36,1,.1,20),y=yaw*D,p=pi*D;cam.position.set(c[0]+d*Math.sin(y)*Math.cos(p),c[1]+d*Math.sin(p),c[2]+d*Math.cos(y)*Math.cos(p));cam.lookAt(...c);
  R.render(sc,cam);const u=R.domElement.toDataURL('image/png');sc.traverse(o=>{o.geometry&&o.geometry.dispose()});l.shadow.map&&l.shadow.map.dispose();return u};
window.ready=1;
