import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const layers=canvasTex(8,64,(g,w,h)=>{for(let y=0;y<h;y++){g.fillStyle=`hsl(0 0% ${50+34*Math.sin(y/h*PI*16)}%)`;g.fillRect(0,y,w,1)}},1,7);
const knit=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);g.lineWidth=7;g.lineCap='round';for(let y=-16;y<80;y+=16)for(let x=0;x<64;x+=32){g.strokeStyle='#ddd';g.beginPath();g.moveTo(x+3,y);g.lineTo(x+15,y+13);g.moveTo(x+29,y);g.lineTo(x+17,y+13);g.stroke()}},14,12);
const M=(c,r,m,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
export const mat={
 alu:M('#c9ccd1',.34,.92), dark:M('#2a2c31',.42,.55), black:M('#17181b',.6,.1), steel:M('#a9adb3',.25,1),
 print:M('#f1eeec',.62,0,{bumpMap:layers,bumpScale:.5}), pink:M('#f0a3b8',.6,0,{bumpMap:layers,bumpScale:.5}), rubber:M('#e88aa6',.85,0),
 pcb:M('#0f5c49',.5,.1), pcb2:M('#24304f',.5,.1), copper:M('#c9713a',.32,.95), gold:M('#d9b25a',.3,1), chip:M('#1b1c1f',.45,.1), plug:M('#f3c01f',.5,0), white:M('#f5f5f3',.5,0), red:M('#dd2438',.35,0,{clearcoat:.6}), blue:M('#2f6fd0',.45,0), glass:M('#0b0d12',.05,.2,{clearcoat:1}), tyre:M('#202124',.9,0), magnet:M('#6f747c',.3,.9), wood:M('#d8b48c',.6,0), mug:M('#58b6c4',.25,0,{clearcoat:.8}), wrap:M('#3b4a78',.4,.05,{clearcoat:.5}),
};
const G=()=>new T.Group();
function add(p,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new T.Mesh(geo,typeof m==='string'?mat[m]:m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d,r=.003)=>new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)), cyl=(r,h,n=40,r2=r)=>new T.CylinderGeometry(r,r2,h,n);
const lathe=(pts,n=56)=>new T.LatheGeometry((pts[0][1]>pts.at(-1)[1]+.003?[...pts].reverse():pts).map(p=>new T.Vector2(p[0],p[1])),n);
function ring(p,r,n,y,rad,h,m,off=0){const g=[];for(let i=0;i<n;i++){const a=off+i/n*2*PI,c=cyl(rad,h,12);c.translate(Math.cos(a)*r,y,Math.sin(a)*r);g.push(c);const s=cyl(rad*.52,h*.3,6);s.translate(Math.cos(a)*r,y+Math.sign(y||1)*h*.42,Math.sin(a)*r);g.push(s)}return add(p,mergeGeometries(g),m)}
/** A geared brushless actuator, axis along Y, output on +Y. */
export function actuator(r,h){
 const g=G(),b=h/2;
 add(g,lathe([[0,-b],[r*.86,-b],[r*.95,-b+.002],[r,-b+.006],[r,-b+h*.24],[r*.955,-b+h*.26],[r*.955,-b+h*.31],[r,-b+h*.33],[r,-b+h*.39],[r*.955,-b+h*.41],[r*.955,-b+h*.46],[r,-b+h*.48],[r,-b+h*.54],[r*.955,-b+h*.56],[r*.955,-b+h*.61],[r,-b+h*.63],[r,b-.006],[r*.97,b-.002],[r*.9,b],[r*.66,b]]),'dark');
 add(g,lathe([[r*.665,b-.003],[r*.665,b+.0015],[r*.62,b+.0035],[r*.24,b+.0035],[r*.22,b+.001],[r*.2,b-.004],[0,b-.004]]),'alu');
 ring(g,r*.81,8,b,.0026,.003,'steel'); ring(g,r*.44,6,b+.004,.0024,.003,'steel',.3); ring(g,r*.72,4,-b,.0022,.003,'steel');
 add(g,box(r*.62,h*.34,.012,.002),'black',0,-b+h*.24,-r-.003); add(g,box(.013,.0085,.008,.001),'plug',-r*.17,-b+h*.24,-r-.0115); add(g,box(.008,.006,.007,.001),'white',r*.18,-b+h*.24,-r-.011);
 return g}
/** U-shaped printed bracket: arms point -Y, width along X, thickness t, depth along Z. */
function fork(w,hgt,d,t,m='print'){const s=new T.Shape(),R=.012,x=w/2;s.moveTo(-x,-hgt);s.lineTo(-x,-R);s.quadraticCurveTo(-x,0,-x+R,0);s.lineTo(x-R,0);s.quadraticCurveTo(x,0,x,-R);s.lineTo(x,-hgt);s.lineTo(x-t,-hgt);s.lineTo(x-t,-t-R*.6);s.quadraticCurveTo(x-t,-t,x-t-R*.6,-t);s.lineTo(-x+t+R*.6,-t);s.quadraticCurveTo(-x+t,-t,-x+t,-t-R*.6);s.lineTo(-x+t,-hgt);const g=new T.ExtrudeGeometry(s,{depth:d-.003,bevelSize:.0012,bevelThickness:.0015,bevelSegments:2,curveSegments:10});g.translate(0,0,-(d-.003)/2);return g}
function plate(w,h,t,r,holes=[]){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);for(const[a,b,c]of holes){const p=new T.Path();p.absarc(a,b,c,0,2*PI,true);s.holes.push(p)}const g=new T.ExtrudeGeometry(s,{depth:t,bevelSize:.0008,bevelThickness:.0008,bevelSegments:2,curveSegments:14});g.translate(0,0,-t/2);return g}
/** Circuit board lying in XY, facing +Z. */
function board(w,h,m,o={}){const g=G();add(g,plate(w,h,.0016,.003,[[-w/2+.005,-h/2+.005,.0018],[w/2-.005,-h/2+.005,.0018],[-w/2+.005,h/2-.005,.0018],[w/2-.005,h/2-.005,.0018]]),m);
 const sm=[],pin=[];let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<(o.n||34);i++){const a=(rnd()-.5)*(w-.016),b=(rnd()-.5)*(h-.018),c=box(.0022,.0012,.0012,.0002);c.translate(a,b,.0018);sm.push(c)}
 for(let i=0;i<(o.pins||10);i++){const c=box(.0012,.0012,.006,.0002);c.translate(-w/2+.012+i*.00254,h/2-.0045,.004);pin.push(c)}
 add(g,mergeGeometries(sm),'alu');add(g,mergeGeometries(pin),'gold');add(g,box(.014,.014,.0018,.0004),'chip',-w*.08,-h*.05,.002);add(g,box(.007,.005,.0016,.0003),'chip',w*.2,h*.12,.002);return g}
const ey0=a=>-(a.L1-.086)+.02;
const FL=[.036,.024,.019];
function finger(L,r){const g=G(),j=[];let p=g;for(let i=0;i<3;i++){const k=G();if(i)k.position.y=-FL[i-1]*L;p.add(k);const len=FL[i]*L;add(k,new T.CapsuleGeometry(r*(1-.07*i),len-.006,6,16),i<2?'print':'rubber',0,-len/2,0);add(k,cyl(r*.42,r*2.03,20),'dark',0,0,0,PI/2);j.push(k);p=k}return{g,j}}

export function buildRobot(){
 const root=G(),P={},skins=[],an={}; // P: id -> groups
 const reg=(id,o,side)=>{(P[id]??=[]).push(o);o.userData.side=side||'';o.traverse(c=>{if(c.isMesh&&!c.userData.part){c.userData.part=id;c.userData.side=side||'';c.userData.m0=c.material}});return o};
 // ---- base
 const f=G();root.add(f);
 add(f,plate(.27,.36,.006,.03,[[0,0,.022],[-.1,.14,.008],[.1,.14,.008],[-.1,-.14,.008],[.1,-.14,.008]]),'alu',0,.112,0,PI/2);
 for(const s of[1,-1])for(const z of[1,-1]){add(f,cyl(.008,.05,16),'steel',s*.098,.085,z*.15);add(f,box(.03,.022,.03,.006),'dark',s*.098,.058,z*.15);add(f,cyl(.025,.018,28),'tyre',s*.098,.026,z*.15,0,0,PI/2);add(f,box(.026,.034,.006,.002),'dark',s*.098,.04,z*.15)}
 // 40 mm aluminium profile column with slots
 {const s=new T.Shape(),a=.02,q=.004,e=.009;const c=[[-a,-a],[-q,-a],[-q,-a+e],[q,-a+e],[q,-a],[a,-a],[a,-q],[a-e,-q],[a-e,q],[a,q],[a,a],[q,a],[q,a-e],[-q,a-e],[-q,a],[-a,a],[-a,q],[-a+e,q],[-a+e,-q],[-a,-q]];c.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new T.ExtrudeGeometry(s,{depth:1.07,bevelEnabled:false});add(f,g,'alu',0,.115,0,-PI/2)}
 for(const s of[1,-1])add(f,plate(.05,.07,.005,.006,[[0,.018,.003],[0,-.018,.003]]),'dark',s*.023,.15,0,0,PI/2);
 add(f,box(.056,.05,.056,.006),'pink',0,.64,0);add(f,cyl(.006,.04,16),'dark',.045,.64,0,0,0,PI/2);add(f,cyl(.013,.014,8),'pink',.066,.64,0,0,0,PI/2); // height clamp
 // torso cage
 for(const z of[.036,-.036])add(f,plate(.19,.25,.005,.025,[[0,.06,.026],[-.055,-.06,.014],[.055,-.06,.014],[-.07,.09,.004],[.07,.09,.004],[-.07,-.1,.004],[.07,-.1,.004]]),'print',0,1.085,z);
 for(const s of[1,-1]){add(f,plate(.10,.11,.006,.018,[[0,0,.02],...[0,1,2,3].map(i=>[.036*Math.cos(PI/4+i*PI/2),.036*Math.sin(PI/4+i*PI/2),.002])]),'alu',s*.098,1.16,0,0,PI/2);for(const y of[1.0,1.13])add(f,cyl(.005,.067,14),'steel',s*.075,y,0,PI/2)}
 reg('frame',f);
 // battery: wrapped cell pack in a tray
 {const g=G();g.position.set(0,.165,.095);add(g,box(.19,.078,.13,.008),'wrap');for(const x of[-.05,.05])add(g,box(.022,.081,.133,.004),'black',x);add(g,box(.075,.0008,.05,.0002),'white',0,.0395,.0);add(g,box(.022,.016,.012,.002),'plug',-.06,.02,-.07);add(g,box(.21,.012,.15,.004),'dark',0,-.044,0);root.add(g);reg('battery',g)}
 {const g=G();g.position.set(-.075,.142,-.075);add(g,box(.07,.034,.05,.005),'black');add(g,box(.05,.012,.03,.003),M('#e8e4dc',.15,0,{transmission:.5,transparent:true,opacity:.65}),0,.02,0);add(g,box(.026,.006,.009,.001),'red',0,.021,0);for(const s of[1,-1])add(g,cyl(.005,.01,16),'gold',s*.026,.021,.014);root.add(g);reg('fuse',g)}
 {const g=G();g.position.set(.075,.142,-.085);add(g,box(.085,.012,.06,.003),'alu',0,-.012,0);const b=board(.08,.055,'pcb2');b.rotation.x=-PI/2;g.add(b);for(let i=0;i<6;i++)add(g,box(.009,.013,.004,.0008),'chip',-.03+i*.012,.008,.018);for(const s of[1,-1])add(g,cyl(.006,.016,20),'blue',s*.012,.009,-.012);root.add(g);
  const w=[g];for(const s of[1,-1]){const k=G();k.position.set(s*.19,.083,0);k.rotation.z=PI/2;add(k,lathe([[.052,-.022],[.078,-.022],[.083,-.014],[.0845,0],[.083,.014],[.078,.022],[.052,.022]],64),'tyre');const tr=[];for(let i=0;i<40;i++){const c=box(.003,.036,.004,.0006);c.translate(.0838,0,0);c.rotateY(i/40*2*PI);tr.push(c)}add(k,mergeGeometries(tr),'tyre');add(k,cyl(.053,.036,48),'alu');add(k,cyl(.018,.04,30),'dark');ring(k,.04,6,.0185,.003,.003,'steel');ring(k,.04,6,-.0185,.003,.003,'steel');add(k,cyl(.006,.07,18),'steel',0,s*.03);root.add(k);an['wheel'+(s>0?'L':'R')]=k;w.push(k)}w.forEach(o=>reg('drive',o))}
 // ---- torso electronics. Front: computer. Back: power and motor controller
 {const g=G();g.position.set(0,1.045,.058);add(g,box(.12,.085,.022,.005),'dark');const fins=[];for(let i=0;i<15;i++){const c=box(.0022,.066,.014,.0005);c.translate(-.047+i*.0067,0,.017);fins.push(c)}add(g,mergeGeometries(fins),'alu');for(const y of[-.022,0,.022])add(g,box(.004,.013,.009,.001),'steel',.061,y,0);add(g,box(.004,.012,.012,.001),'black',-.061,.02,0);root.add(g);reg('computer',g)}
 {const g=board(.075,.055,'pcb',{pins:18});g.position.set(.048,1.055,-.05);g.rotation.y=PI;for(let i=0;i<4;i++)add(g,box(.008,.007,.006,.001),'white',-.024+i*.012,-.0235,.004);add(g,box(.009,.007,.004,.001),'steel',.034,.004,.003);root.add(g);reg('mcu',g)}
 {const g=G();g.position.set(-.05,1.05,-.054);g.rotation.y=PI;const b=board(.085,.075,'chip',{n:14,pins:0});g.add(b);for(let i=0;i<4;i++){add(g,box(.011,.013,.010,.0015),'plug',-.03+i*.02,-.028,.006);add(g,box(.009,.010,.006,.001),i%2?'red':'blue',-.03+i*.02,-.008,.005)}add(g,box(.07,.006,.003,.001),'copper',0,.008,.003);add(g,box(.022,.014,.012,.002),'plug',0,.026,.007);root.add(g);reg('pdb',g)}
 {const g=G();g.position.set(-.045,.965,-.052);add(g,box(.06,.034,.02,.003),'alu');const fins=[];for(let i=0;i<10;i++){const c=box(.0018,.034,.006,.0004);c.translate(-.025+i*.0055,0,-.012);fins.push(c)}add(g,mergeGeometries(fins),'alu');root.add(g);reg('dcdc',g)}
 {const g=board(.022,.018,'pcb2',{n:6,pins:5});g.position.set(.06,1.0,-.05);g.rotation.y=PI;root.add(g);reg('imu',g)}
 {const g=G();g.position.set(-.05,1.19,-.045);add(g,cyl(.0045,.012,16),'gold');add(g,cyl(.004,.085,16,.005),'black',0,.045);root.add(g);reg('wifi',g)}
 {const g=G();g.position.set(0,.80,-.142);g.rotation.x=-PI/2;add(g,box(.056,.02,.056,.007),M('#f2c21a',.45,0),0,-.012);add(g,cyl(.012,.014,28),'steel',0,.003);add(g,lathe([[0,.024],[.014,.0235],[.021,.02],[.0225,.014],[.021,.009],[.012,.007],[0,.007]]),'red');root.add(g);const st=G();add(st,plate(.03,.12,.004,.005,[[0,.04,.003]]),'print',0,.80,-.075,0,PI/2);root.add(st);reg('frame',st);reg('estop',g)}
 {const g=G();g.position.set(0,.70,-.098);add(g,plate(.08,.08,.022,.006,[[0,0,.036],...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([x,y])=>[x*.0345,y*.0345,.002])]),'black');const b=G();add(b,cyl(.014,.018,32),'dark',0,0,0,PI/2);for(let i=0;i<7;i++){const w=G();w.rotation.z=i/7*2*PI;add(w,box(.019,.021,.0018,.0008),'white',0,.0235,0,0,.62);b.add(w)}g.add(b);an.fan=b;for(let i=1;i<4;i++)add(g,new T.TorusGeometry(.0105*i,.0007,8,40),'steel',0,0,-.013);root.add(g);const st=G();add(st,box(.02,.012,.07,.003),'print',0,.655,-.055);root.add(st);reg('frame',st);reg('fan',g)}
 // ---- head
 const neck=G();neck.position.set(0,1.235,0);root.add(neck);{const a=actuator(.024,.032);neck.add(a);reg('neck',a);const b=add(f,box(.06,.012,.06,.004),'print',0,1.213,0);b.userData.part='frame';b.userData.m0=b.material}
 const pan=G();pan.position.y=.02;neck.add(pan);{const fk=add(pan,fork(.056,.034,.03,.005),'print',0,.004,0,PI);const a=actuator(.018,.036);a.rotation.z=PI/2;a.position.y=.032;pan.add(a);reg('neck',a);reg('frame',fk)}
 const head=G();head.position.y=.032;pan.add(head);
 {const h=G();add(h,plate(.115,.075,.005,.016,[[0,-.012,.012]]),'print',0,.075,.035);add(h,box(.03,.055,.03,.005),'print',0,.03,.012);head.add(h);reg('frame',h);const c=G();for(const s of[1,-1]){const b=board(.03,.03,'pcb',{n:8,pins:0});b.position.set(s*.045,.083,.042);c.add(b);add(c,box(.018,.018,.008,.002),'black',s*.045,.083,.049);add(c,cyl(.0075,.012,28),'black',s*.045,.083,.057,PI/2);add(c,new T.SphereGeometry(.0062,24,12,0,2*PI,0,PI/2),'glass',s*.045,.083,.0625,PI/2)}head.add(c);reg('cams',c);
  const v=G();add(v,cyl(.021,.012,36),'black',0,.045,.05,PI/2);add(v,new T.TorusGeometry(.0175,.002,10,36),'steel',0,.045,.057);add(v,lathe([[.015,.001],[.008,.004],[0,.002]]),'dark',0,.045,.055,PI/2);head.add(v);reg('voice',v)}
 // ---- arms
 const arms={};
 for(const [k,s] of[['L',1],['R',-1]]){
  const q={k,s},r1=.046,r2=.04,r3=.029;
  const m1=actuator(r1,.05);m1.rotation.z=-s*PI/2;m1.position.set(s*.127,1.16,0);root.add(m1);reg('m1',m1,k);
  const j1=G();j1.position.set(s*.154,1.16,0);root.add(j1);
  const jc=.062;{const b=G();add(b,plate(.078,.078,.007,.02,[[0,0,.012]]),'print',s*.004,0,0,0,PI/2);add(b,box(.062,.078,.007,.003),'print',s*.034,0,-.031);j1.add(b);reg('frame',b,k)}
  const m2=actuator(r1,.048);m2.rotation.x=PI/2;m2.position.set(s*jc,0,-.002);j1.add(m2);reg('m2',m2,k);
  const j2=G();j2.position.set(s*jc,0,0);j1.add(j2);
  {const b=G();add(b,plate(.076,.10,.006,.02,[[0,.012,.01]]),'print',0,-.013,.030);add(b,box(.076,.007,.066,.003),'print',0,-.060,.001);j2.add(b);reg('frame',b,k)}
  const m3=actuator(r2,.042);m3.rotation.x=PI;m3.position.y=-.086;j2.add(m3);reg('m3',m3,k);
  const j3=G();j3.position.y=-.086;j2.add(j3);
  const L1=.26,L2=.235,ey=-(L1-.086);
  {const b=G();add(b,cyl(.033,.007,40),'print',0,-.028);for(const x of[1,-1]){add(b,cyl(.007,.072,18),M('#26282c',.35,.25,{clearcoat:.6}),x*.021,-.066,0)}add(b,fork(.082,.078,.052,.007),'print',0,ey+.066);j3.add(b);reg('frame',b,k)}
  const m4=actuator(r2,.05);m4.rotation.z=-s*PI/2;m4.position.y=ey;j3.add(m4);reg('m4',m4,k);
  const j4=G();j4.position.y=ey;j3.add(j4);
  {const b=G();add(b,fork(.106,.064,.044,.006),'print',0,-.058,0,PI);j4.add(b);reg('frame',b,k)}
  const m5=actuator(r3,.034);m5.rotation.x=PI;m5.position.y=-.079;j4.add(m5);reg('m5',m5,k);
  const j5=G();j5.position.y=-.10;j4.add(j5);
  {const b=G();add(b,cyl(.028,.006,40),'print',0,-.001);for(const z of[1,-1])add(b,plate(.052,.10,.004,.008,[[0,.02,.010],[0,-.02,.010]]),'print',0,-.052,z*.022);add(b,fork(.062,.045,.046,.005),'print',0,-(L2-.10)+.040);j5.add(b);reg('frame',b,k)}
  {const g=G();for(let i=0;i<5;i++){const y=-.022-(i%3)*.027,x=i<3?-.013:.013,e=G();e.position.set(x,y,0);add(e,box(.0225,.0235,.029,.002),i<3?'blue':'blue');add(e,cyl(.0055,.005,20),'white',0,0,.0165,PI/2);add(e,box(.018,.004,.002,.001),'white',0,0,.0195);g.add(e)}j5.add(g);reg('servos',g,k)}
  const m6=actuator(.021,.042);m6.rotation.z=-s*PI/2;m6.position.y=-(L2-.10);j5.add(m6);reg('m6',m6,k);
  const j6=G();j6.position.y=-(L2-.10);j5.add(j6);
  {const h=G();add(h,fork(.074,.042,.03,.005),'print',0,-.034,0,PI);add(h,box(.022,.066,.078,.009),'print',0,-.072,.002);add(h,box(.006,.05,.062,.0028),'rubber',-s*.0125,-.072,.002);
   q.f=[];[[.030,1],[.0105,1.1],[-.009,1.02],[-.028,.82]].forEach(([z,l],i)=>{const g=finger(l,.0092-(i===3)*.0012);g.g.position.set(-s*.002,-.108,z);h.add(g.g);q.f.push(g.j)});
   const t=finger(1.0,.0102);t.g.position.set(-s*.013,-.056,.036);t.g.rotation.set(-.75,0,0);h.add(t.g);q.t=t.j;j6.add(h);reg('hand',h,k)}
  Object.assign(q,{j1,j2,j3,j4,j5,j6,L1,L2,grip:V(-s*.043,-.10,.006)});arms[k]=q;
 }
 // ---- soft body (lathe profiles, slightly flattened front to back)
 const cut=new T.Plane(V(1,0,0),0), fabric=o=>new T.MeshPhysicalMaterial({roughness:.92,sheen:.8,sheenRoughness:.5,sheenColor:new T.Color('#ffffff'),clippingPlanes:[cut],side:T.DoubleSide,...o});
 const cream=fabric({color:'#f4efea',bumpMap:knit,bumpScale:.25}), foam=fabric({color:'#f3b6c6',sheen:0}), rose=fabric({color:'#ee9db4',bumpMap:knit,bumpScale:.25}), face=fabric({color:'#17181b',roughness:.15,sheen:0}), shine=fabric({color:'#ffffff',roughness:.3,sheen:0});
 const soft=(p,pr,m,o={})=>{const g=G();g.position.set(o.x||0,o.y||0,o.z||0);g.rotation.x=o.rx||0;pr=pr[0][1]>pr.at(-1)[1]?[...pr].reverse():pr;const c=new T.SplineCurve(pr.map(a=>new T.Vector2(Math.max(a[0],.0001),a[1]))).getPoints(48).map(v=>(v.x=Math.max(v.x,.0001),v));const a=new T.Mesh(new T.LatheGeometry(c,72),m);a.scale.set(o.sx||1,1,o.sz||1);a.castShadow=true;g.add(a);const cy=(pr[0][1]+pr.at(-1)[1])/2,t=o.t||.014,R=Math.max(...pr.map(v=>v[0]));const b=new T.Mesh(new T.LatheGeometry(c.map(v=>new T.Vector2(Math.max(v.x-t,.0001),cy+(v.y-cy)*(1-t/Math.max(R,.05)*.45))),72),foam);b.scale.copy(a.scale);g.add(b);p.add(g);skins.push(a,b);reg('skin',g);return g};
 soft(root,[[0,.120],[.12,.121],[.188,.146],[.236,.23],[.252,.35],[.240,.48],[.204,.62],[.168,.76],[.150,.86],[.12,.90],[0,.905]],cream,{sz:.97,t:.016});
 soft(root,[[0,.865],[.11,.868],[.158,.90],[.172,.98],[.168,1.08],[.146,1.17],[.105,1.225],[.066,1.25],[0,1.256]],cream,{sz:.80,t:.016});
 for(const s of[1,-1]){soft(root,[[0,.004],[.066,.005],[.083,.026],[.083,.058],[.068,.098],[.038,.122],[0,.127]],rose,{x:s*.098,z:.145,sz:1.28});soft(root,[[0,1.066],[.045,1.074],[.076,1.112],[.082,1.155],[.072,1.20],[.044,1.228],[0,1.234]],cream,{x:s*.140,sz:.95,t:.008})}
 soft(head,[[0,-.058],[.052,-.055],[.097,-.012],[.123,.045],[.126,.09],[.104,.142],[.055,.172],[0,.178]],cream,{sz:.86,t:.013});
 {const e=G(),put=(geo,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);e.add(o);skins.push(o)},sp=new T.SphereGeometry(1,32,20);for(const s of[1,-1]){put(sp,face,s*.045,.083,.1005,.0115,.0165,.006);put(sp,shine,s*.045-.003,.089,.1062,.0034,.0042,.002);put(sp,rose,s*.074,.052,.0885,.014,.0075,.004)}const mo=new T.Mesh(new T.TorusGeometry(.0085,.0014,10,24,PI),face);mo.position.set(0,.062,.1088);mo.rotation.z=PI;e.add(mo);skins.push(mo);head.add(e);reg('skin',e)}
 for(const k of['L','R']){const a=arms[k];
  soft(a.j2,[[0,.074],[.030,.070],[.058,.048],[.071,.008],[.071,-.05],[.065,-.12],[.061,-.19],[.057,-.245],[.040,-.282],[0,-.294]],cream,{t:.009});
  soft(a.j4,[[0,.050],[.040,.043],[.060,.012],[.062,-.03],[.055,-.10],[.049,-.165],[.046,-.20],[.050,-.235],[.047,-.262],[.034,-.272],[.026,-.273]],cream,{t:.008});}
 // ---- cardigan sleeve on a stand
 const sl=G();sl.position.set(-.72,0,.05);root.add(sl);{const st=G();add(st,lathe([[0,.014],[.10,.012],[.115,.006],[.115,0],[0,0]]),'white');add(st,cyl(.009,1.16,24),'steel',0,.59,0);add(st,new T.SphereGeometry(.022,28,18),'pink',0,1.18,0);sl.add(st);reg('sleeve',st)}
 const s1=G();s1.position.set(.03,1.16,0);sl.add(s1);const s4=G();s4.position.y=-.26;s1.add(s4);const wool=M('#76c3c9',.95,0,{bumpMap:knit,bumpScale:1.2,sheen:1,sheenRoughness:.5,sheenColor:new T.Color('#d6fbff')}),tube=(p,pr,m=wool)=>add(p,new T.LatheGeometry(new T.SplineCurve([...pr].reverse().map(a=>new T.Vector2(...a))).getPoints(40).map(v=>(v.x=Math.max(v.x,.0001),v)),56),m);
 tube(s1,[[0,.055],[.045,.05],[.064,.02],[.062,-.08],[.054,-.18],[.050,-.255],[.036,-.29],[0,-.298]]);tube(s4,[[0,.045],[.036,.038],[.051,.0],[.049,-.08],[.040,-.16],[.037,-.19],[.040,-.198],[.040,-.222],[.034,-.226],[0,-.226]]);
 {const h=G();h.position.y=-.226;const c=M('#d9a585',.6,0);add(h,box(.026,.082,.078,.013),c,0,-.038,0);[[.029,1],[.0095,1.1],[-.0095,1.02],[-.028,.82]].forEach(([z,l])=>{const g=finger(l,.0088);g.g.position.set(0,-.076,z);g.g.traverse(o=>{if(o.isMesh)o.material=c});g.j.forEach(j=>j.rotation.z=-.12);h.add(g.g);(an.uf??=[]).push(g.j)});const t=finger(1,.0095);t.g.position.set(-.006,-.03,.036);t.g.rotation.set(-.7,0,0);t.g.traverse(o=>{if(o.isMesh)o.material=c});h.add(t.g);s4.add(h)}
 reg('sleeve',s1);const hb=board(.05,.038,'pcb2',{n:18,pins:12});hb.position.set(0,-.09,-.066);hb.rotation.y=PI;add(hb,box(.018,.014,.003,.0005),'steel',.01,.004,.003);s1.add(hb);hb.traverse(o=>{if(o.isMesh)o.userData.part=null});reg('hub',hb);
 // ---- side table and mug
 const tb=G();const mz=.45,my=.955,mx=-(.154+.062)+.043;tb.position.set(mx-.02,0,mz+.03);add(tb,cyl(.13,.016,64),'wood',0,my-.057,0);add(tb,cyl(.011,my-.07,24),'white',0,(my-.07)/2,0);add(tb,lathe([[0,.012],[.105,.010],[.115,.004],[.115,0],[0,0]]),'white');root.add(tb);
 const mug=G();add(mug,lathe([[0,-.043],[.031,-.043],[.034,-.040],[.035,.045],[.0335,.047],[.0318,.045],[.031,-.034],[0,-.036]]),'mug');add(mug,new T.TorusGeometry(.021,.0045,14,32,PI*1.05),'mug',.033,0,0,0,0,-PI/2-.08);mug.children[1].rotation.set(0,0,-PI/2);mug.position.set(mx,my,mz);root.add(mug);
 // ---- cables. Anchor = [object, x, y, z]; the tube is rebuilt whenever a joint moves
 const C=[],o=root,cable=(id,kind,a,b,r,pts,side)=>C.push({id,kind,a,b,r,pts,side});
 cable('pBat','power','battery','fuse',.0042,[[o,-.06,.19,.022],[o,-.062,.20,-.02],[o,-.10,.19,-.05],[o,-.101,.166,-.062]]);
 cable('pFuse','power','fuse','estop',.0042,[[o,-.049,.166,-.062],[o,-.035,.19,-.06],[o,-.027,.26,-.034],[o,-.027,.50,-.032],[o,-.026,.70,-.036],[o,-.022,.77,-.085],[o,-.012,.785,-.118]]);
 cable('pStop','power','estop','pdb',.0042,[[o,-.012,.815,-.118],[o,-.02,.835,-.085],[o,-.012,.90,-.045],[o,-.006,1.0,-.062],[o,-.012,1.11,-.074],[o,-.045,1.103,-.072],[o,-.05,1.083,-.064]]);
 cable('pLow','low','fuse','dcdc',.0026,[[o,-.075,.166,-.09],[o,-.05,.21,-.075],[o,-.036,.30,-.032],[o,-.036,.60,-.030],[o,-.036,.86,-.032],[o,-.045,.925,-.05],[o,-.045,.948,-.052]]);
 cable('pCpu','low','dcdc','computer',.0024,[[o,-.075,.965,-.05],[o,-.095,.975,-.03],[o,-.10,1.0,.02],[o,-.085,1.05,.05],[o,-.064,1.065,.058]]);
 cable('pMcu','low','dcdc','mcu',.002,[[o,-.016,.968,-.052],[o,.0,.972,-.056],[o,.018,.99,-.058],[o,.022,1.015,-.058],[o,.028,1.03,-.056]]);
 cable('pDrive','power','pdb','drive',.0034,[[o,-.02,1.018,-.066],[o,-.012,.985,-.075],[o,.012,.90,-.045],[o,.027,.80,-.032],[o,.027,.40,-.032],[o,.03,.22,-.04],[o,.05,.165,-.07]]);
 cable('pNeck','power','pdb','neck',.0022,[[o,-.04,1.018,-.066],[o,-.033,1.0,-.078],[o,-.004,1.06,-.082],[o,.004,1.16,-.06],[neck,.0,-.006,-.036]]);
 cable('usb','data','computer','mcu',.0024,[[o,.064,1.045,.058],[o,.095,1.045,.045],[o,.104,1.055,0],[o,.10,1.058,-.045],[o,.085,1.058,-.054]]);
 cable('imuw','data','imu','mcu',.0012,[[o,.06,1.008,-.053],[o,.064,1.018,-.058],[o,.064,1.03,-.055]]);
 cable('cam','data','cams','computer',.002,[[head,.03,.083,.036],[head,.022,.05,.014],[head,.028,.01,-.018],[o,.036,1.25,-.03],[o,.05,1.20,.02],[o,.06,1.12,.052],[o,.074,1.075,.06],[o,.064,1.067,.058]]);
 cable('vox','data','voice','computer',.0016,[[head,-.01,.045,.043],[head,-.024,.03,.012],[head,-.026,.005,-.018],[o,-.034,1.25,-.028],[o,-.05,1.20,.02],[o,-.055,1.12,.05],[o,-.04,1.088,.058]]);
 cable('ant','data','wifi','computer',.0014,[[o,-.05,1.184,-.045],[o,-.066,1.175,-.02],[o,-.08,1.14,.02],[o,-.08,1.09,.05],[o,-.064,1.03,.058]]);
 cable('canD','motor','mcu','drive',.0016,[[o,.072,1.03,-.056],[o,.066,.985,-.062],[o,.034,.90,-.042],[o,.034,.80,-.028],[o,.034,.40,-.028],[o,.045,.22,-.04],[o,.09,.155,-.07]]);
 cable('canN','motor','mcu','neck',.0014,[[o,.036,1.03,-.056],[o,.030,1.0,-.066],[o,.014,1.05,-.082],[o,.012,1.16,-.062],[neck,.005,-.006,-.036]]);
 for(const k of['L','R']){const a=arms[k],s=a.s,ey=-(a.L1-.086);
  // each hop: motor to motor, with a slack loop round the joint so it never pulls tight
  const hop=(n,kind,r,x,first)=>{const pre=kind==='power'?'p':'can',S=kind==='power'?'pdb':'mcu',c=(i,A,B,pts)=>cable(pre+k+i,kind,A,B,r,pts,k);
   c(1,S,'m1',first);
   c(2,'m1','m2',[[o,s*.114,1.16+x,-.058],[o,s*.128,1.165+x,-.074],[a.j1,s*.02,.02+x,-.066],[a.j1,s*.040,.040+x*.5,-.046],[a.j1,s*.048+x,.050,-.016]]);
   c(3,'m2','m3',[[a.j1,s*.076+x,.050,-.016],[a.j1,s*.108,.034+x,-.028],[a.j2,s*.052,-.035+x,-.034],[a.j2,s*.044,-.070,-.040+x*.3],[a.j2,x,-.076,-.050]]);
   c(4,'m3','m4',[[a.j2,x,-.094,-.050],[a.j3,x*1.2,-.040,-.054],[a.j3,x*1.2,-.10,-.046],[a.j3,-s*.012+x,ey+.03,-.054],[a.j3,-s*.013,ey+x,-.054]]);
   c(5,'m4','m5',[[a.j3,-s*.013,ey-.01+x,-.054],[a.j3,-s*.018,ey-.03+x,-.056],[a.j4,-s*.016+x,-.052,-.046],[a.j4,x*.8,-.072,-.040]]);
   c(6,'m5','m6',[[a.j4,x*.8,-.086,-.040],[a.j5,x*1.5,-.018,-.037],[a.j5,x*1.5,-.07,-.031],[a.j5,-s*.004+x,-(L2k-.10)+.02,-.034],[a.j5,-s*.010,-(L2k-.10)+x,-.034]]);};
  const L2k=a.L2;
  hop('p','power',.0030,-.006,k==='L'?[[o,-.06,1.018,-.066],[o,-.055,.99,-.080],[o,.01,.985,-.085],[o,.085,1.04,-.082],[o,.10,1.12,-.076],[o,.114,1.154,-.058]]:[[o,-.08,1.018,-.066],[o,-.088,1.0,-.080],[o,-.104,1.05,-.082],[o,-.108,1.12,-.076],[o,-.114,1.154,-.058]]);
  hop('c','motor',.0017,.007,k==='L'?[[o,.060,1.03,-.056],[o,.062,1.0,-.072],[o,.092,1.03,-.078],[o,.096,1.12,-.07],[o,.114,1.167,-.058]]:[[o,.048,1.03,-.056],[o,.040,.995,-.074],[o,-.01,.99,-.090],[o,-.094,1.03,-.092],[o,-.098,1.13,-.076],[o,-.114,1.167,-.058]]);
  cable('hand'+k,'motor','m6','servos',.0015,[[a.j5,-s*.004,-(L2k-.10)+.006,-.034],[a.j5,s*.020,-.105,-.034],[a.j5,s*.030,-.075,-.02],[a.j5,s*.026,-.055,0]],k);
  a.f.concat([a.t]).forEach((f,i)=>{const y=-.022-(i%3)*.027,x=i<3?-.013:.013,z=[.030,.0105,-.009,-.028,.034][i];cable('tend'+k+i,'pull','servos','hand',.0008,[[a.j5,x+.008,y,.0205],[a.j5,-s*.006+x*.4,-.112,.018],[a.j6,-s*.014,-.035,z*.5],[a.j6,-s*.0165,i===4?-.05:-.095,z],[f[0],-s*.0105,i===4?-.02:-.022,0],[f[1],-s*.0098,-.013,0],[f[2],-s*.0085,-.009,0]],k)});
 }
 cable('pFan','low','dcdc','fan',.0014,[[o,-.055,.948,-.054],[o,-.05,.90,-.055],[o,-.046,.80,-.06],[o,-.042,.745,-.08],[o,-.036,.732,-.09]]);
 // cooling air: wide soft streams, only shown in the cooling view
 cable('air1','cool','fan','voice',.010,[[o,0,.70,-.17],[o,0,.71,-.09],[o,.05,.80,-.02],[o,.06,.95,.03],[o,.05,1.12,.0],[o,.03,1.22,-.02],[o,.075,1.285,.02]]);
 cable('air2','cool','fan','computer',.010,[[o,.01,.69,-.17],[o,-.02,.70,-.08],[o,-.08,.80,.02],[o,-.06,.98,.085],[o,-.03,1.10,.09],[o,-.05,1.22,.03],[o,-.085,1.285,.01]]);
 for(const k of['L','R']){const a=arms[k],s=a.s;cable('air3'+k,'cool','fan','m4',.009,[[o,s*.01,.70,-.17],[o,s*.05,.73,-.07],[o,s*.10,.95,-.02],[o,s*.112,1.10,-.045],[a.j1,s*.03,.012,-.052],[a.j2,s*.045,-.05,-.03],[a.j3,s*.048,-.06,0],[a.j3,s*.05,ey0(a),0],[a.j4,s*.050,-.05,.012],[a.j5,s*.036,-.05,.01],[a.j5,s*.034,-.125,.012],[a.j6,s*.055,-.04,.01]],k)}
 cable('air','air','hub','wifi',.002,[[s1,0,-.09,-.075],[o,-.66,1.32,-.12],[o,-.38,1.46,-.10],[o,-.16,1.40,-.07],[o,-.05,1.285,-.045]]);
 return{root,P,C,arms,skins,cut,pan,head,s1,s4,mug,table:tb,an,mugHome:V(mx,my,mz)};
}

/** One motor in loose pieces for the "inside a motor" view. */
export function buildMotor(){
 const root=G(),pc={},R=.5,mk=(id,off)=>{const g=G();g.userData.off=off;root.add(g);pc[id]=g;return g};
 const seal=()=>{for(const id in pc)pc[id].traverse(o=>{if(o.isMesh){o.userData.part=id;o.userData.m0=o.material}})};
 let g=mk('cap',-1.25);add(g,lathe([[0,-.36],[.42,-.36],[.48,-.34],[.5,-.30],[.5,-.20],[.47,-.20],[.46,-.29],[.40,-.325],[0,-.325]],96),'dark');{const c=[];for(let i=0;i<28;i++){const b=box(.016,.03,.2,.005);b.translate(0,-.37,.3);b.rotateY(i/28*2*PI);c.push(b)}add(g,mergeGeometries(c),'dark')}
 g=mk('board',-.86);{const s=new T.Shape();s.absarc(0,0,.44,0,2*PI);const h=new T.Path();h.absarc(0,0,.07,0,2*PI,true);s.holes.push(h);const b=new T.ExtrudeGeometry(s,{depth:.016,bevelEnabled:false,curveSegments:64});add(g,b,'pcb',0,-.27,0,PI/2);const c=[],d=[];for(let i=0;i<6;i++){const q=box(.1,.026,.075,.006);q.translate(0,-.256,.33);q.rotateY(i/6*2*PI);c.push(q)}for(let i=0;i<44;i++){const q=box(.022,.012,.013,.002);q.translate(0,-.262,.15+.13*((i*7)%5)/4);q.rotateY(i*2.399);d.push(q)}add(g,mergeGeometries(c),'chip');add(g,mergeGeometries(d),'alu');add(g,box(.12,.02,.12,.004),'chip',.14,-.258,-.12);add(g,box(.15,.09,.1,.01),'plug',-.1,-.29,-.46);add(g,box(.09,.07,.08,.008),'white',.1,-.29,-.46)}
 g=mk('sensor',-.62);add(g,cyl(.05,.03,40),'steel',0,-.225);add(g,cyl(.05,.0302,40,.05).rotateY(0),M('#c8344a',.4,.3),0,-.2249);g.children[1].geometry=new T.CylinderGeometry(.0505,.0505,.0305,40,1,false,0,PI);
 g=mk('stator',-.28);{const s=new T.Shape(),n=18;s.absarc(0,0,.20,0,2*PI);const hole=new T.Path();hole.absarc(0,0,.115,0,2*PI,true);s.holes.push(hole);const iron=[new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false,curveSegments:60}).rotateX(PI/2).translate(0,.06,0)];g.userData.coils=[];for(let i=0;i<n;i++){const a=i/n*2*PI,t=box(.034,.2,.15,.003);t.translate(0,-.04,.265);t.rotateY(a);iron.push(t);const e=box(.092,.2,.018,.006);e.translate(0,-.04,.342);e.rotateY(a);iron.push(e);const w=[];for(let j=0;j<7;j++){const q=new T.TorusGeometry(1,.09,8,28);q.scale(.034,.118,.055);q.translate(0,-.04,.216+j*.0165);q.rotateY(a);w.push(q)}const m=add(g,mergeGeometries(w),mat.copper.clone());m.userData.phase=i%3;g.userData.coils.push(m)}add(g,mergeGeometries(iron.map(q=>q.index?q.toNonIndexed():q)),'alu')}
 g=mk('rotor',.12);{add(g,lathe([[.40,-.15],[.43,-.15],[.43,.09],[.10,.09],[.10,.075],[.40,.075],[.40,-.15]],96),'steel');const c=[];for(let i=0;i<20;i++){const q=box(.107,.2,.022,.004);q.translate(0,-.045,.383);q.rotateY(i/20*2*PI);c.push(q)}add(g,mergeGeometries(c.filter((_,i)=>i%2)),'magnet');add(g,mergeGeometries(c.filter((_,i)=>!(i%2))),M('#b9667a',.35,.7));add(g,cyl(.05,.36,36),'steel',0,-.05)}
 g=mk('gears',.56);{const gear=(r,n,h,hole)=>{const s=new T.Shape(),m=r*2/n,ro=r+m*.42,ri=r-m*.55;for(let i=0;i<n;i++){const a=i/n*2*PI,d=2*PI/n;[[ri,-.32],[ro,-.13],[ro,.13],[ri,.32]].forEach(([q,e],j)=>{const x=q*Math.cos(a+e*d),y=q*Math.sin(a+e*d);i||j?s.lineTo(x,y):s.moveTo(x,y)})}if(hole){const p=new T.Path();p.absarc(0,0,hole,0,2*PI,true);s.holes.push(p)}return new T.ExtrudeGeometry(s,{depth:h,bevelSize:.003,bevelThickness:.003,bevelSegments:1}).rotateX(PI/2)};
  // 6:1 needs ring = 5 x sun teeth: sun 12, planets 24, ring 60
  const mod=.72/60,rs=6*mod,rp=12*mod;const sun=add(g,gear(rs,12,.09,.03),'gold',0,.2,0);g.userData.sun=sun;g.userData.pl=[];const car=G();g.add(car);g.userData.car=car;for(let i=0;i<3;i++){const a=i/3*2*PI,p=add(car,gear(rp,24,.085,.045),'steel',Math.cos(a)*(rs+rp),.198,Math.sin(a)*(rs+rp));add(car,cyl(.043,.13,28),'dark',p.position.x,.165,p.position.z);g.userData.pl.push(p)}
  const s=new T.Shape();s.absarc(0,0,.47,0,2*PI);const h=new T.Path(),n=60,r=.36;for(let i=0;i<n;i++){const a=-i/n*2*PI,d=2*PI/n;[[r+mod*1.1,.32],[r-mod*.84,.13],[r-mod*.84,-.13],[r+mod*1.1,-.32]].forEach(([q,e],j)=>{const x=q*Math.cos(a+e*d),y=q*Math.sin(a+e*d);i||j?h.lineTo(x,y):h.moveTo(x,y)})}s.holes.push(h);add(g,new T.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false,curveSegments:80}).rotateX(PI/2),'dark',0,.2,0)}
 g=mk('out',1.0);{const h=lathe([[.5,.10],[.5,.27],[.47,.30],[.35,.30],[.35,.27],[.46,.265],[.47,.10]],96);const sh=G();g.add(sh);add(sh,h,'dark');ring(sh,.41,8,.30,.018,.02,'steel');const pl=G();g.add(pl);g.userData.pl=pl;add(pl,lathe([[0,.27],[.09,.27],[.10,.31],[.32,.31],[.335,.30],[.335,.25],[0,.25]],80),'alu');ring(pl,.22,6,.312,.02,.02,'steel');add(pl,box(.05,.006,.09,.002),'red',0,.312,.285)}
 seal();return{root,pc};
}
