import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildRobot,buildMotor} from './robot.js';
import {PARTS,FLOW,STEPS,MOTOR,TYPES} from './parts.js';
const $=s=>document.querySelector(s), el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}, PI=Math.PI, V=(...a)=>new T.Vector3(...a);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, view=$('#view'), panel=$('#panel');
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:location.hash==='#shot'});
ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.94;ren.localClippingEnabled=true;view.prepend(ren.domElement);
const scene=new T.Scene();scene.background=new T.Color('#f7dfe5');
const pm=new T.PMREMGenerator(ren);scene.environment=pm.fromScene(new RoomEnvironment(ren),.03).texture;
const key=new T.DirectionalLight('#fff6ee',2.1);key.position.set(1.7,3.1,2.2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.8,bottom:-1,near:.5,far:8});key.shadow.bias=-.0004;key.shadow.normalBias=.008;key.shadow.radius=5;scene.add(key);
const rim=new T.DirectionalLight('#dff2ff',1.1);rim.position.set(-2,2,-2.4);scene.add(rim);
const floor=new T.Mesh(new T.CircleGeometry(9,80),new T.ShadowMaterial({color:'#8f3a57',opacity:.2}));floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
const cam=new T.PerspectiveCamera(30,1,.02,30), ctl=new OrbitControls(cam,ren.domElement);ctl.enableDamping=!calm;ctl.dampingFactor=.09;ctl.minDistance=.18;ctl.maxDistance=5.5;ctl.maxPolarAngle=PI*.56;
const R=buildRobot(), MO=buildMotor();scene.add(R.root);MO.root.visible=false;MO.root.position.y=.9;MO.root.scale.setScalar(.36);scene.add(MO.root);

// ---------- cables
const time={value:0};
for(const c of R.C){
 const m=c.mat=new T.MeshPhysicalMaterial({color:FLOW[c.kind].c,roughness:.45,clearcoat:.3,transparent:c.kind==='air'||c.kind==='cool',opacity:c.kind==='cool'?.34:c.kind==='air'?.25:1,depthWrite:c.kind!=='cool'});
 c.u={uT:time,uLen:{value:1},uOn:{value:0},uDir:{value:1},uSp:{value:c.kind==='power'||c.kind==='low'?.24:c.kind==='cool'?.3:.42},uGap:{value:c.kind==='cool'?.16:.085},uDead:{value:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,c.u);s.vertexShader='varying float vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvU=uv.x;');
  s.fragmentShader='varying float vU;uniform float uT,uLen,uOn,uDir,uSp,uGap,uDead;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ph=fract((vU*uLen-uDir*uT*uSp)/uGap);float pl=smoothstep(.5,.64,ph)*(1.-smoothstep(.86,1.,ph))*uOn;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.58,.59),uDead*.85);diffuseColor.a=mix(diffuseColor.a,min(1.,diffuseColor.a+.5),pl);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(1.),.72)*pl*1.25;')};
 m.defines={USE_UV:''};m.customProgramCacheKey=()=>'cable';
 c.mesh=new T.Mesh(new T.BufferGeometry(),m);c.mesh.castShadow=c.kind!=='air'&&c.kind!=='cool';c.mesh.userData={cable:c};c.mesh.frustumCulled=false;R.root.add(c.mesh);
}
const tmp=V();
function drawCables(){R.root.updateMatrixWorld(true);for(const c of R.C){const p=c.pts.map(([o,x,y,z])=>o.localToWorld(V(x,y,z)));if(c.last&&p.every((v,i)=>v.distanceToSquared(c.last[i])<1e-9))continue;c.last=p;const k=new T.CatmullRomCurve3(p,false,'centripetal');c.mesh.geometry.dispose();c.mesh.geometry=new T.TubeGeometry(k,p.length*(c.kind==='pull'?6:10),c.r,c.r<.001?6:10);c.u.uLen.value=k.getLength();c.mid=k.getPointAt(.5)}}

// ---------- what is alive
const cut=new Set(); // unplugged parts and cables
const linkName=c=>`${PARTS[c.a].n} to ${PARTS[c.b].n.toLowerCase()}`;
const nid=(id,k)=>/^(m\d|servos|hand)$/.test(id)?id+k:id;
let live={};
function solve(){
 const fed=new Set(cut.has('battery')?[]:['battery']), on=(id,k)=>fed.has(nid(id,k)), ok=c=>!cut.has(c.id)&&!cut.has(nid(c.a,c.side))&&!cut.has(nid(c.b,c.side));let grew=true;
 while(grew){grew=false;for(const c of R.C)if((c.kind==='power'||c.kind==='low')&&ok(c)&&on(c.a,c.side)&&!on(c.b,c.side)){fed.add(nid(c.b,c.side));grew=true}}
 for(const s of['wifi','cams','voice'])if(fed.has('computer')&&!cut.has(s))fed.add(s);if(fed.has('mcu')&&!cut.has('imu'))fed.add('imu');
 const usb=!cut.has('usb')&&fed.has('computer')&&fed.has('mcu');
 const cmd=new Set(usb?['mcu']:[]);grew=true;while(grew){grew=false;for(const c of R.C)if(c.kind==='motor'&&ok(c)&&cmd.has(nid(c.a,c.side))&&!cmd.has(nid(c.b,c.side))&&(c.b==='servos'||fed.has(nid(c.b,c.side)))){cmd.add(nid(c.b,c.side));grew=true}}
 for(const k of['L','R'])if(fed.has('m6'+k)&&!cut.has('servos'+k))fed.add('servos'+k);
 const you=!cut.has('sleeve')&&!cut.has('hub')&&!cut.has('air')&&!cut.has('wifi')&&!cut.has('ant')&&fed.has('computer');
 live={fed,cmd,usb,you};
}
const powered=(id,k)=>live.fed.has(nid(id,k)), passive=new Set(['frame','skin','hand','sleeve','hub']);

// ---------- state
let mode='explore', sel=null, step=0, exploded=.55, spin=true, lab='gears', skinCut=0, skinGoal=0, playing=false, playT=0, mugHeld=false, strong=0;
const POSE={};{const {L1,L2,grip}=R.arms.R,ik=(x,y)=>{const z=x-(-grip.y),yy=y-1.16,d=Math.min(Math.hypot(z,yy),L1+L2-.002),b=Math.acos((d*d-L1*L1-L2*L2)/(2*L1*L2)),a=Math.atan2(z,-yy)-Math.atan2(L2*Math.sin(b),L1+L2*Math.cos(b));return[a,0,0,b,0,PI/2-a-b]};
 const h=R.mugHome;POSE.rest=[.06,.09,0,.22,0,0,.12];POSE.reach=[...ik(h.z-.10,h.y+.05),.04];POSE.there=[...ik(h.z,h.y),.04];POSE.grip=[...ik(h.z,h.y),.74];POSE.lift=[...ik(h.z-.06,h.y+.16),.74];POSE.out=[PI/2,.02,0,.02,0,-.02,.74]}
const Q={L:{q:[...POSE.rest],v:Array(7).fill(0),t:[...POSE.rest]},R:{q:[...POSE.rest],v:Array(7).fill(0),t:[...POSE.rest]}}, user=[...POSE.rest];
const ids=['m1','m2','m3','m4','m5','m6','servos'], LIMP=[0,.05,0,.03,0,0,.0];
function setArm(k){const a=R.arms[k],q=Q[k].q,s=a.s;a.j1.rotation.x=-q[0];a.j2.rotation.z=s*q[1];a.j3.rotation.y=-s*q[2];a.j4.rotation.x=-q[3];a.j5.rotation.y=-s*q[4];a.j6.rotation.x=-q[5];a.f.forEach((f,i)=>f.forEach((j,n)=>j.rotation.z=-s*q[6]*[1.0,1.25,.9][n]*(1+.04*i)));a.t.forEach((j,n)=>j.rotation.z=-s*q[6]*[.35,.75,.7][n])}
function setUser(){R.s1.rotation.x=-user[0];R.s4.rotation.x=-user[3];(R.an.uf||[]).forEach(f=>f.forEach((j,n)=>j.rotation.z=-user[6]*[.9,1.1,.8][n]))}
function physics(dt){let moved=false;
 for(const k of['L','R']){const A=Q[k];for(let i=0;i<7;i++){const p=powered(ids[i],k),c=live.cmd.has(ids[i]+k);let goal,w,z;if(!p||cut.has(ids[i]+k)){goal=i===3?LIMP[3]:LIMP[i];w=5.2;z=.24}else if(c){goal=A.t[i];w=i===6?13:9;z=1}else{goal=A.q[i];w=9;z=1}
  // limp elbow and wrist hang straight down whatever the shoulder is doing
  const acc=w*w*(goal-A.q[i])-2*z*w*A.v[i];A.v[i]+=acc*dt;A.q[i]+=A.v[i]*dt;if(i===3&&A.q[i]<0){A.q[i]=0;A.v[i]*=-.2}if(i===6)A.q[i]=Math.max(0,A.q[i]);if(Math.abs(A.v[i])>1e-4)moved=true}setArm(k)}
 return moved}
// ---------- looks
const ghost=new T.MeshPhysicalMaterial({color:'#b79aa4',transparent:true,opacity:.13,roughness:.6,depthWrite:false}), dead={}, hot={};
const deadM=m=>dead[m.uuid]??=Object.assign(m.clone(),{color:m.color.clone().lerp(new T.Color('#8d8789'),.75)}), hotM=m=>{if(!hot[m.uuid]){const h=m.clone();h.emissive=new T.Color('#ff5c8f');h.emissiveIntensity=.2;hot[m.uuid]=h}return hot[m.uuid]};
const robotMeshes=[];R.root.traverse(o=>{if(o.isMesh&&!o.userData.cable)robotMeshes.push(o)});const skinSet=new Set(R.skins);
const neighbours=s=>{const n=new Set();if(!s)return n;if(s.cable){n.add(nid(s.cable.a,s.cable.side));n.add(nid(s.cable.b,s.cable.side))}else for(const c of R.C)if(c.kind!=='cool'){if(nid(c.a,c.side)===s.key)n.add(nid(c.b,c.side));if(nid(c.b,c.side)===s.key)n.add(nid(c.a,c.side))}return n};
function modeKinds(){if(mode==='power')return['power','low'];if(mode==='signals')return['motor','data','air'];if(mode==='cool')return['cool'];if(mode==='mug')return null;return[]}
function paint(){
 const n=neighbours(sel),st=mode==='mug'?STEPS[step]:null,kinds=modeKinds(),focus=!!sel;
 for(const o of robotMeshes){const p=o.userData.part;if(!p)continue;const k=nid(p,o.userData.side),m=o.userData.m0;let r=m;
  const off=!passive.has(p)&&p!=='battery'&&!powered(p,o.userData.side)||cut.has(k)||(p==='hub'&&cut.has('sleeve'));
  if(off)r=deadM(m);if(skinSet.has(o)){o.material=m;o.visible=!(focus&&p!==sel.id);continue}
  if(focus)r=k===sel.key?hotM(off?deadM(m):m):n.has(k)?r:ghost;
  else if(st){const nm=k===st.p||k===st.p+'R';r=nm?hotM(m):r}
  o.material=r;o.castShadow=r!==ghost}
 for(const c of R.C){const s=c.side,alive=!cut.has(c.id)&&!cut.has(nid(c.a,s))&&!cut.has(nid(c.b,s))&&(c.kind==='power'||c.kind==='low'?live.fed.has(nid(c.a,s)):c.kind==='motor'?live.cmd.has(nid(c.a,s))&&(c.b==='servos'?live.fed.has('servos'+s):live.fed.has(nid(c.b,s))):c.kind==='air'?live.you:c.kind==='cool'?live.fed.has('fan'):c.kind==='pull'?live.fed.has('servos'+s):live.fed.has(nid(c.a,s))&&live.fed.has(nid(c.b,s)));
  const mine=focus&&(c.kind!=='cool'||sel.id==='fan')&&(sel.cable===c||nid(c.a,s)===sel.key||nid(c.b,s)===sel.key);let show=c.kind!=='cool'&&c.kind!=='air',flow=false,dim=false;
  if(st){const hit=st.on.some(x=>c.id===x||c.id.startsWith(x)&&/^(canR|pR|tendR)$/.test(x));flow=hit;show=c.kind!=='cool'&&(c.kind!=='air'||hit);dim=!hit}
  else if(focus){flow=mine;show=mine;}
  else if(kinds.length){flow=kinds.includes(c.kind);show=flow||c.kind!=='cool'&&c.kind!=='air';dim=!flow}
  c.mesh.visible=show;c.u.uOn.value=flow&&alive&&!calm?1:0;c.u.uDead.value=!alive&&!cut.has(c.id)?1:0;if(cut.has(c.id)){c.mesh.visible=true;c.u.uDead.value=1}
  const a=dim?.16:c.kind==='cool'?.5:c.kind==='air'?.3:cut.has(c.id)?.28:1;c.mat.opacity=a;const tr=a<1;if(c.mat.transparent!==tr){c.mat.transparent=tr;c.mat.needsUpdate=true}c.mat.depthWrite=!tr;c.alive=alive;c.flow=flow}
}
// ---------- camera
let fly=null;const wide=()=>innerWidth>=900;
function look(t,d,az,pol,s=.9){const small=view.clientWidth<760;if(small)d*=1.2;const to=t.clone();if(small)to.y+=d*.035;const p=V().setFromSphericalCoords(d*Math.max(1,.86/Math.min(1.15,cam.aspect)),pol,az).add(to);if(calm){cam.position.copy(p);ctl.target.copy(to);fly=null;return}fly={p0:cam.position.clone(),t0:ctl.target.clone(),p,t:to,s,k:0}}
const HOME={explore:[V(-.10,.79,0),3.35,.42,1.46],power:[V(0,.73,0),3.3,2.62,1.36],signals:[V(-.20,.86,0),3.35,.36,1.42],cool:[V(0,.86,0),3.0,-2.5,1.36],mug:[V(-.25,.92,.1),3.1,-.46,1.4],motor:[V(0,.93,0),1.75,.9,1.27]};
const go=m=>look(...HOME[m]);
const boxOf=key=>{const b=new T.Box3();for(const o of robotMeshes)if(nid(o.userData.part||'',o.userData.side)===key&&!skinSet.has(o))b.expandByObject(o);return b};
function centre(s){if(s.cable)return s.cable.mid.clone();const b=boxOf(s.key);return b.isEmpty()?V(0,.9,0):b.getCenter(V())}
const BACK=new Set(['pdb','mcu','dcdc','imu','wifi','estop','fan','fuse','drive','hub']);
function frameSel(){const c=centre(sel);const big=['skin','frame','sleeve'].includes(sel.id);const b=sel.cable?null:boxOf(sel.key),size=b&&!b.isEmpty()?b.getSize(V()).length():.3;const back=sel.cable?c.z<-.03&&Math.abs(c.x)<.2:BACK.has(sel.id);look(big?V(0,.8,0):c,big?3.2:Math.max(.72,Math.min(1.7,size*4.6)),back?PI-.55:sel.key.endsWith('R')?-.75:.7,1.28)}
// ---------- labels: two tidy columns with leader lines
const LAB={explore:['cams','voice','computer','m1L','m4L','servosL','battery','driveL','m2R','m4R','handR','frame','hub'],power:['battery','fuse','estop','pdb','dcdc','fan','computer','m1L','m1R','m4L','m4R','drive'],signals:['hub','wifi','cams','computer','mcu','m1L','m4L','m6L','m1R','m4R','m6R','drive'],cool:['fan','m1L','m4L','computer','m1R','m4R'],mug:[],motor:MOTOR.map(m=>m.id)};
const svg=$('#lines'),labs=$('#labs');let L=[];
const baseId=k=>k.replace(/^(m\d|servos|hand|drive)[LR]$/,'$1'), sideOf=k=>/^(m\d|servos|hand)[LR]$/.test(k)?k.at(-1):'';
function makeLabels(){labs.replaceChildren();svg.replaceChildren();const list=mode==='mug'?[...new Set([STEPS[step].p,'handR'].map(p=>/^(m\d|servos)$/.test(p)?p+'R':p))]:sel?[sel.cable?null:sel.key,...neighbours(sel)].filter(Boolean).slice(0,9):LAB[mode].filter((_,i)=>view.clientWidth>520||mode==='motor'||i%2===0);
 L=list.map(k=>{const b=el('button','lab',mode==='motor'?MOTOR.find(m=>m.id===k).n:PARTS[baseId(k)].n);b.type='button';b.onclick=()=>mode==='motor'?pickLab(k):pick({id:baseId(k),key:baseId(k)==='drive'?'drive':k});if(mode==='motor'?k===lab:sel?.key===k)b.classList.add('on');labs.append(b);const p=document.createElementNS('http://www.w3.org/2000/svg','path');svg.append(p);const d=document.createElementNS('http://www.w3.org/2000/svg','circle');d.setAttribute('r',2.6);svg.append(d);return{k,b,p,d}})}
const anchors={};function anchorOf(k){if(mode==='motor'){const g=MO.pc[k];return g.localToWorld(V(k==='out'?.33:.44,k==='out'?.3:k==='cap'?-.3:k==='board'?-.26:k==='sensor'?-.22:k==='gears'?.16:-.02,k==='sensor'?.0:.1).setX(k==='sensor'?.05:k==='out'?.33:.43))}
 const bk=k==='driveL'||k==='drive'?'driveL':k;if(bk==='driveL')return R.root.localToWorld(V(.215,.10,.03));if(k==='frame')return V(0,.56,.0);if(k==='hub')return R.s1.localToWorld(V(0,-.09,-.066));if(k==='sleeve')return R.s1.localToWorld(V(-.05,-.12,.02));
 const o=(R.P[baseId(k)]||[]).find(g=>!sideOf(k)||g.userData.side===sideOf(k));if(!o)return V();if(baseId(k)==='servos')return o.localToWorld(V(0,-.05,.015));if(baseId(k)==='hand')return o.localToWorld(V(0,-.09,0));if(baseId(k)==='cams')return o.localToWorld(V(.045,.083,.06));if(baseId(k)==='voice')return o.localToWorld(V(-.018,.045,.05));return o.localToWorld(V())}
function placeLabels(){const w=view.clientWidth,h=view.clientHeight,items=L.map(l=>{const p=anchorOf(l.k).project(cam);return{l,x:(p.x+1)/2*w,y:(1-p.y)/2*h}}),top=$('#top').offsetHeight+18,bot=$('#tools').offsetHeight+26,pad=16;items.sort((a,b)=>a.x-b.x);const half=Math.ceil(items.length/2);
 [items.slice(0,half),items.slice(half)].forEach((col,s)=>{if(items.length<3&&items.length)s=col[0]?.x>w/2?1:0;col.sort((a,b)=>a.y-b.y);const gap=Math.min(40,(h-top-bot)/Math.max(1,col.length));let y=top;col.forEach(i=>{i.ty=Math.max(i.y-14,y);y=i.ty+gap});let lim=h-bot-30;for(let j=col.length-1;j>=0;j--){if(col[j].ty>lim)col[j].ty=lim;lim=col[j].ty-gap}
  col.forEach(i=>{const bw=i.l.bw??=i.l.b.offsetWidth,x=s?w-pad-bw:pad;i.l.b.style.transform=`translate(${x}px,${i.ty}px)`;const ex=s?x-4:x+bw+4,ey=i.ty+15,kx=s?Math.max(i.x,ex-26):Math.min(i.x,ex+26);i.l.p.setAttribute('d',`M${ex} ${ey}L${kx} ${ey}L${i.x} ${i.y}`);i.l.d.setAttribute('cx',i.x);i.l.d.setAttribute('cy',i.y)})})}
// ---------- panel
const h2=t=>el('h2','',t),para=t=>el('p','',t);
function chip(label,kind,fn){const b=el('button','chip');b.type='button';if(kind){const d=el('i');d.style.background=FLOW[kind].c;b.append(d)}b.append(label);b.onclick=fn;return b}
function status(){const s=$('#state');if(!cut.size){s.hidden=true;return}s.hidden=false;const t=s.firstElementChild;let m;if(!live.fed.has('computer')&&!live.fed.has('m1L')&&!live.fed.has('m1R'))m='No power anywhere.';else if(!live.fed.has('pdb'))m='Motors have no power, so the arms fall. The computer is still awake.';else if(!live.fed.has('computer'))m='The computer is off. Motors hold still with nothing to do.';else if(!live.usb)m='The computer cannot reach the motors. They hold still.';else if(!live.you)m='It cannot hear your cardigan, so it stops copying you.';else{const d=[];for(const k of['L','R'])for(const i of ids)if(!live.fed.has(i+k)||!live.cmd.has(i+k)){d.push(PARTS[i].n.toLowerCase()+(k==='L'?' (its left)':' (its right)'));break}m=d.length?'Dead from here down: '+d.join(', ')+'.':cut.size+' thing'+(cut.size>1?'s':'')+' unplugged. The arms still work.'}t.textContent=m}
function live_(c){const k=c.side,i=ids.indexOf(c.b);if(!c.alive)return'Nothing. It is dead.';if(c.kind==='motor'&&i>=0&&k)return`Asked for ${(Q[k].t[i]*57.3).toFixed(0)}°, now at ${(Q[k].q[i]*57.3).toFixed(0)}°`;if(c.kind==='motor')return'"Turn this much" one way, "I am here" the other way';if(c.kind==='power')return'High voltage current for motors';if(c.kind==='low')return'Low, steady voltage for electronics';if(c.kind==='air')return`Arm ${(user[0]*57.3).toFixed(0)}°, elbow ${(user[3]*57.3).toFixed(0)}°, squeeze ${(user[6]/.74*100).toFixed(0)}%`;if(c.kind==='pull')return'A pull, not electricity';return c.a==='cams'?'Pictures':c.a==='voice'?'Sound':c.a==='wifi'?'Your cardigan’s messages':'Goals down, readings up'}
let ticker=null;
function render(){panel.replaceChildren();ticker=null;$('#tools').hidden=mode==='motor';document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.m===mode));
 if(sel){const c=sel.cable,k=c?c.id:sel.key,p=PARTS[sel.id];const bk=el('button','back','Back to the whole robot');bk.type='button';bk.onclick=()=>pick(null);panel.append(bk);
  if(c){panel.append(h2(linkName(c)),para({power:'A thick cable carrying motor power.',low:'A thinner cable carrying low voltage.',motor:'Two thin wires twisted together. All the motors on this arm share it, like a group chat where everyone has a number.',data:'Carries information, not power.',air:'No cable here. This is Wi-Fi.',pull:'A strong thin line, like the tendons in the back of your hand.'}[c.kind]));const r=el('div','read');r.append(el('span','','Moving through it now'),el('strong'));panel.append(r);ticker=()=>{const t=live_(c);if(r.lastChild.textContent!==t)r.lastChild.textContent=t};ticker()}
  else{panel.append(h2(p.n),para(p.w));const i=ids.indexOf(sel.id),s=sideOf(sel.key);if(i>=0&&s){const r=el('div','read');r.append(el('span','',i===6?'Grip right now':'Angle right now'),el('strong'));panel.append(r);ticker=()=>{const t=!powered(sel.id,s)?'No power':i===6?(Q[s].q[6]/.74*100).toFixed(0)+'% closed':(Q[s].q[i]*57.3).toFixed(0)+'°';if(r.lastChild.textContent!==t)r.lastChild.textContent=t};ticker()}}
  if((c&&c.kind!=='cool')||(!c&&p.x)){const u=el('button','unplug',cut.has(k)?(sel.id==='estop'?'Release the button':'Plug it back in'):sel.id==='estop'&&!c?'Press it':'Unplug it');u.type='button';u.id='unplug';u.classList.toggle('off',cut.has(k));u.onclick=()=>{cut.has(k)?cut.delete(k):cut.add(k);refresh();$('#unplug')?.focus()};panel.append(u);if(!c)panel.append(el('p','quiet','Without it: '+p.x))}
  if(!c){const ls=R.C.filter(l=>l.kind!=='cool'&&(nid(l.a,l.side)===sel.key||nid(l.b,l.side)===sel.key)),seen=new Set();if(ls.length){panel.append(el('h3','','Connected to'));const w=el('div','chips');for(const l of ls){const o=nid(l.a,l.side)===sel.key?[l.b,l.side]:[l.a,l.side],kk=nid(...o)+l.kind;if(seen.has(kk))continue;seen.add(kk);w.append(chip(PARTS[o[0]].n+(o[1]&&!sideOf(sel.key)?o[1]==='L'?', left':', right':''),l.kind,()=>pick({id:o[0],key:nid(...o)})))}panel.append(w)}
   if(/^m\d$/.test(sel.id)||sel.id==='neck'){const b=el('button','link','See inside a motor');b.type='button';b.onclick=()=>setMode('motor');panel.append(b)}}
  else{const w=el('div','chips');w.append(chip(PARTS[c.a].n,null,()=>pick({id:c.a,key:nid(c.a,c.side)})),chip(PARTS[c.b].n,null,()=>pick({id:c.b,key:nid(c.b,c.side)})));panel.append(el('h3','','Its two ends'),w)}
  return}
 if(mode==='explore'){panel.append(h2('Click any part or wire'),para('Every piece tells you its job and what it connects to. Unplug one and watch what stops working.'),el('p','quiet','Shapes show the kind of part. Exact models are still being chosen.'));const g={};for(const[k,p]of Object.entries(PARTS))(g[p.g]??=[]).push(k);for(const n in g){panel.append(el('h3','',n));const w=el('div','chips');g[n].forEach(k=>w.append(chip(PARTS[k].n,null,()=>pick({id:k,key:/^(m\d|servos|hand)$/.test(k)?k+'L':k}))));panel.append(w)}}
 if(mode==='power'){panel.append(h2('Power goes two ways'),para('The battery feeds a thick red route for the motors and a thin orange route for the electronics. The stop button only cuts the red one.'));const w=el('div','acts');[['estop','Press emergency stop','Release emergency stop'],['pR1','Unplug its right arm','Plug its right arm in'],['dcdc','Unplug the voltage converter','Plug the converter in']].forEach(([k,a,b])=>{const x=el('button','unplug'+(cut.has(k)?' off':''),cut.has(k)?b:a);x.type='button';x.onclick=()=>{cut.has(k)?cut.delete(k):cut.add(k);refresh()};w.append(x)});panel.append(w);
  panel.append(el('h3','','Hold something with a straight arm'));const l=el('label','slide');const r=el('input');r.type='range';r.id='load';r.min=0;r.max=1720;r.step=20;r.value=loadG;const o=el('strong');l.append(el('span','','Weight in its hand'),r,o);panel.append(l);const b=el('div','bars');panel.append(b);const up=()=>{loadG=+r.value;o.textContent=(loadG/1000).toFixed(2)+' kg';const a=2.0*9.81*.26,m=loadG/1000*9.81*.595,x=1.2*9.81*.15,y=loadG/1000*9.81*.335;b.replaceChildren(...[['Shoulder',a,m],['Elbow',x,y]].map(([n,p,q])=>{const d=el('div'),t=el('div','bar'),i=el('i'),j=el('i');i.style.width=p/16*100+'%';j.style.width=q/16*100+'%';t.append(i,j);d.append(el('span','',n),t,el('strong','',(p+q).toFixed(1)+' Nm'));return d}));strong=loadG};r.oninput=()=>{hold=true;up()};up();panel.append(el('p','quiet','Dark is the arm’s own weight, pink is the load. Worked out live from a guessed 2 kg arm. An Nm is the twist from about 100 g on the end of a 1 m stick.'))}
 if(mode==='signals'){panel.append(h2('It copies your arm'),para('Your sleeve moves and the robot follows. Purple carries pictures and data. Blue carries motor messages, down the arm and back.'));const lp=[['You','You move','cardigan'],['Computer','Where should the hand go?','about 50 times a second'],['Motor controller','What angle is that?','hundreds of times a second'],['Inside each motor','How much current?','thousands of times a second']],o=el('ol','stack');lp.forEach(([a,b,c],i)=>{const li=el('li');li.append(el('strong','',a),el('span','',b),el('em','',c));li.tabIndex=0;li.onclick=()=>pick([{id:'hub',key:'hub'},{id:'computer',key:'computer'},{id:'mcu',key:'mcu'},{id:'m1',key:'m1R'}][i]);li.onkeydown=e=>e.key==='Enter'&&li.click();o.append(li)});panel.append(el('h3','','The software, slow to fast'),o,el('p','quiet','Speeds are typical for robots like this, not measured on this one.'))}
 if(mode==='cool'){panel.append(h2('Air keeps the motors cool'),para('Foam traps heat. One fan can pull in room air at the back, push it past the motors and let it out at the neck and cuffs.'));const w=el('div','chips');w.append(chip('Cooling fan','cool',()=>pick({id:'fan',key:'fan'})));panel.append(w,el('p','quiet','This is an idea being tested, not a finished design. A hug could block a vent, so there needs to be more than one way out.'))}
 if(mode==='mug'){const s=STEPS[step];panel.append(el('p','count',`Step ${step+1} of ${STEPS.length}`),h2(s.t),para(s.w));const r=el('div','read');r.append(el('span','','Where this happens'),el('strong','',s.where));panel.append(r);const n=el('div','step');const a=el('button','','Back'),b=el('button','main',step===STEPS.length-1?'Start again':'Next'),c=el('button','',playing?'Pause':'Play');a.disabled=!step;a.onclick=()=>{playing=false;toStep(step-1)};b.onclick=()=>{playing=false;toStep((step+1)%STEPS.length)};c.onclick=()=>{playing=!playing;playT=0;render()};[a,b,c].forEach(x=>x.type='button');n.append(a,b,c);panel.append(n);const o=el('ol','steps');STEPS.forEach((q,i)=>{const l=el('li'),x=el('button','',q.t);x.type='button';if(i===step)x.setAttribute('aria-current','step');x.onclick=()=>{playing=false;toStep(i)};l.append(x);o.append(l)});panel.append(o)}
 if(mode==='motor'){const m=MOTOR.find(m=>m.id===lab);panel.append(h2(m.n),para(m.w));const l=el('label','slide');const r=el('input');r.type='range';r.id='pull';r.min=0;r.max=100;r.value=exploded*100;r.oninput=()=>exploded=r.value/100;l.append(el('span','','Pull it apart'),r);panel.append(l);const b=el('button','unplug'+(spin?' off':''),spin?'Stop the motor':'Run the motor');b.type='button';b.onclick=()=>{spin=!spin;render()};panel.append(b,el('h3','','Kinds of motor'));const d=el('dl');TYPES.forEach(([a,b])=>d.append(el('dt','',a),el('dd','',b)));panel.append(d)}
}
let loadG=1000,hold=false;
function refresh(){solve();paint();makeLabels();render();status();drawCables()}
function pick(s){sel=s;if(s){if(mode==='mug'||mode==='motor')mode='explore';if(!['skin'].includes(s.id))skinGoal=Math.max(skinGoal,.36);else skinGoal=0}hold=false;refresh();s?frameSel():go(mode)}
function pickLab(k){lab=k;makeLabels();render();paintMotor()}
function paintMotor(){MO.root.traverse(o=>{if(o.isMesh&&!o.userData.phase&&o.userData.phase!==0)o.material=o.userData.part===lab?hotM(o.userData.m0):o.userData.m0})}
function setMode(m){mode=m;sel=null;playing=false;hold=false;strong=0;R.root.visible=m!=='motor';MO.root.visible=m==='motor';skinGoal=m==='power'?.62:m==='cool'?.74:.36;$('#peel').value=skinGoal*100;resetMug();if(m==='mug')toStep(0,true);refresh();if(m==='motor')paintMotor();go(m);try{history.replaceState(null,'','#'+m)}catch{}}
function resetMug(){mugHeld=false;R.root.attach(R.mug);R.mug.position.copy(R.mugHome);R.mug.rotation.set(0,0,0)}
function toStep(i,first){step=i;playT=0;const p=STEPS[i].pose;if(p==='reach'||p==='there')resetMug();if(!first)refresh();const s=STEPS[i],k=/^(m\d|servos)$/.test(s.p)?s.p+'R':s.p;setTimeout(()=>{if(mode==='mug'&&step===i&&!first){const c=centre({id:s.p,key:k});c.lerp(V(-.28,.95,.12),.5);look(c,['sleeve','hub'].includes(s.p)?3:s.p==='mcu'?2.3:s.p==='servos'?2.25:2.3,s.p==='hub'?-2.6:s.p==='mcu'?-2.6:s.p==='servos'?.12:-.7,s.p==='servos'?1.02:1.28)}},calm?0:120)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
$('#peel').oninput=e=>{skinGoal=skinCut=e.target.value/100};$('#fix').onclick=()=>{cut.clear();resetMug();refresh()};$('#home').onclick=()=>pick(null);
addEventListener('keydown',e=>{if(e.key==='Escape'&&sel)pick(null);if(mode==='mug'&&!/INPUT/.test(e.target.tagName)){if(e.key==='ArrowRight'){playing=false;toStep((step+1)%STEPS.length)}if(e.key==='ArrowLeft'&&step){playing=false;toStep(step-1)}}});
// ---------- picking
const ray=new T.Raycaster();let down=null,hov=null;const tip=$('#tip');
function hit(e){const r=ren.domElement.getBoundingClientRect(),m=new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(m,cam);if(mode==='motor')return ray.intersectObject(MO.root,true)[0]?.object;
 const hs=ray.intersectObjects([...robotMeshes,...R.C.filter(c=>c.mesh.visible&&c.kind!=='cool').map(c=>c.mesh)],false).filter(h=>h.object.visible&&h.object.material!==ghost&&!(skinSet.has(h.object)&&h.point.x<R.cut.constant*-1));if(!hs.length)return null;const c=hs.find(h=>h.object.userData.cable&&h.distance<hs[0].distance+.012);return(c||hs[0]).object}
const nameOf=o=>mode==='motor'?MOTOR.find(m=>m.id===o.userData.part)?.n:o.userData.cable?linkName(o.userData.cable):PARTS[o.userData.part]?.n;
ren.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];fly=null});
ren.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const o=hit(e);if(!o)return;if(mode==='motor')return pickLab(o.userData.part);const c=o.userData.cable;if(c)return pick({id:c.a,key:'cable:'+c.id,cable:c});if(o.userData.part)pick({id:o.userData.part,key:nid(o.userData.part,o.userData.side)})});
let ht=0;ren.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons||performance.now()-ht<45)return;ht=performance.now();const o=hit(e),n=o&&nameOf(o);tip.hidden=!n;ren.domElement.style.cursor=n?'pointer':'grab';if(n){tip.textContent=n;const r=view.getBoundingClientRect();tip.style.transform=`translate(${Math.min(e.clientX-r.left+14,r.width-tip.offsetWidth-8)}px,${e.clientY-r.top+16}px)`}});ren.domElement.addEventListener('pointerleave',()=>tip.hidden=true);
// ---------- loop
function resize(){const w=view.clientWidth,h=view.clientHeight;ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();L.forEach(l=>l.bw=undefined)}
const ro=new ResizeObserver(()=>{const a=cam.aspect;resize();if(!sel&&Math.abs(a-cam.aspect)>.1)go(mode)});ro.observe(view);
const ck=new T.Clock();let phase=0,tick=0;
function frame(){const dt=Math.min(ck.getDelta(),.04);time.value+=dt;
 // who sets the targets
 let u=POSE.rest;if(mode==='signals'&&!sel?.cable||mode==='signals'){phase+=calm?0:dt;const s=.5-.5*Math.cos(phase*.9);u=[.06+1.15*s,.09,0,.22+.95*(.5-.5*Math.cos(phase*.9+.7)),0,0,.74*Math.max(0,Math.sin(phase*.9-1.2))]}else if(mode==='mug')u=POSE[STEPS[step].pose];else if(mode==='power'&&hold)u=POSE.out;
 for(let i=0;i<7;i++)user[i]+=(u[i]-user[i])*Math.min(1,dt*(calm?60:6));setUser();
 const follow=mode==='signals'?live.you:true;if(follow)Q.R.t=mode==='mug'?(step<4&&step>=0?[...POSE.rest]:[...u]):[...user];if(mode==='mug'&&!live.you)Q.R.t=[...Q.R.q];Q.L.t=[...POSE.rest];
 for(let i=0;i<3;i++)physics(dt/3);
 if(mode==='mug'){const g=R.arms.R,d=g.j6.localToWorld(g.grip.clone()).distanceTo(R.mug.getWorldPosition(tmp));if(!mugHeld&&Q.R.q[6]>.6&&d<.03){g.j6.attach(R.mug);mugHeld=true}if(mugHeld&&Q.R.q[6]<.45)resetMug();if(playing){playT+=dt;if(playT>4.6){toStep((step+1)%STEPS.length)}}}
 R.table.visible=R.mug.visible=mode==='mug';const slv=mode!=='power'&&mode!=='cool';R.s1.parent.visible=slv;
 if(live.fed.has('fan')&&!calm)R.an.fan.rotation.z-=dt*16;R.head.rotation.x=0;
 skinCut+=(skinGoal-skinCut)*Math.min(1,dt*(calm?60:4));R.cut.constant=-(skinCut<=.001?.0:skinCut>=.995?9:-.42+skinCut*.9)+(skinCut<=.001?0:0);const cx=-.36+skinCut*1.0;R.cut.constant=-cx;
 drawCables();
 if(mode==='motor'){const e=exploded;for(const k in MO.pc)MO.pc[k].position.y+=(MO.pc[k].userData.off*e*1.05-MO.pc[k].position.y)*Math.min(1,dt*8);if(spin&&!calm){const w=dt*3.6;MO.pc.rotor.rotation.y+=w;MO.pc.sensor.rotation.y+=w;const G=MO.pc.gears.userData;G.sun.rotation.y+=w;G.car.rotation.y+=w/6;G.pl.forEach(p=>p.rotation.y-=w*(12/24)*(5/6)+0);MO.pc.out.userData.pl.rotation.y+=w/6;tick+=dt*3.6}MO.pc.stator.userData.coils.forEach(c=>{const a=spin?Math.max(0,Math.cos(tick*10/2-c.userData.phase*2*PI/3)):0;c.material.emissive.set('#ff7a3c');c.material.emissiveIntensity=a*.85})}
 if(fly){fly.k=Math.min(1,fly.k+dt/fly.s);const k=fly.k,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(fly.p0,fly.p,e);ctl.target.lerpVectors(fly.t0,fly.t,e);if(k>=1)fly=null}
 if(sel&&/[LR]$/.test(sel.key)&&!sel.cable){const q=anchorOf(sel.key);if(frame.k===sel.key){tmp.copy(q).sub(frame.q);cam.position.add(tmp);ctl.target.add(tmp);if(fly)for(const v of[fly.p0,fly.t0,fly.p,fly.t])v.add(tmp)}frame.k=sel.key;frame.q=q.clone()}else frame.k=null;
 ctl.update();ren.render(scene,cam);placeLabels();if(ticker&&(frame.n=(frame.n||0)+1)%8===0)ticker()}
resize();const start=location.hash.slice(1);solve();setMode(HOME[start]?start:'explore');skinCut=skinGoal;if(fly){cam.position.copy(fly.p);ctl.target.copy(fly.t);fly=null}ren.setAnimationLoop(frame);$('#wait').remove();
window.__x={pick,setMode,toStep,cut,refresh,cam,ctl,R,Q,live:()=>live,go:()=>{if(fly){cam.position.copy(fly.p);ctl.target.copy(fly.t);fly=null}},peel:v=>{skinGoal=skinCut=v}};
