// Pharaoh: the city becomes cities; classes; an army guarding injustice; the birth of Musa; the box on the water; picked up by Pharaoh's household.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
const RZ=x=>30+6*Math.sin(x*.02);
function H(x,z){let h=4+1.2*fbm(x*.03,z*.03,4);const d=z-RZ(x);h-=4.5*sm(14,4,Math.abs(d));h+=sm(110,190,Math.abs(z+20))*(16+24*rdg(x*.016,z*.016,4));return h}
const _c=new THREE.Color();function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n,{green:.6,greenY:3.6});const d=Math.abs(z-RZ(x));if(d<22&&d>8){_c.set(0x5f7d3a);c.lerp(_c,.45*sm(22,10,d))}}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-220,x1:220,z0:-190,z1:190,nx:260,nz:230});
 const river=W.water({size:[460,60],seg:[200,20],pos:[0,1.2,RZ(0)],color:0x2f6f88});W.U.amp.value=.12;
 const PC=V(40,0,-10);PC.y=H(PC.x,PC.z);const pal=new THREE.Group();S.add(pal);pal.position.copy(PC);const pm=new THREE.MeshStandardMaterial({color:0xe2cc96,roughness:.8}),gm=new THREE.MeshStandardMaterial({color:0xc9a24a,metalness:.4,roughness:.4});
 [[30,7,22,3.5],[20,5,14,9.5],[12,4,8,14]].forEach(([w,h,d,y])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),pm);b.position.y=y;pal.add(b)});for(let i=0;i<10;i++){const c2=new THREE.Mesh(new THREE.CylinderGeometry(.6,.7,7,10),new THREE.MeshStandardMaterial({color:0xc9ad72}));c2.position.set(-13.5+i*3,3.5,11.6);pal.add(c2)}
 const crown=new THREE.Mesh(new THREE.BoxGeometry(13,.8,9),gm);crown.position.y=16.4;pal.add(crown);pal.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
 const win=W.orb(5);const land=new THREE.Mesh(new THREE.BoxGeometry(14,.6,6),new THREE.MeshStandardMaterial({color:0xb9a27a}));land.position.set(PC.x,1.6,RZ(PC.x)-7);S.add(land);
 seed(5);const hl=[];for(let i=0;i<180;i++){const x=-150+rnd()*300,z=-90+rnd()*100;if(Math.hypot(x-PC.x,z-PC.z)<26||z>RZ(x)-12)continue;hl.push({x,z,w:3+rnd()*2,d:3+rnd()*2,h:2.6+rnd()*(Math.abs(x-PC.x)<60?4:2),yaw:Math.round(rnd()*4)*Math.PI/2})}W.houses(hl,{light:.6,lit:false});
 const pl=[];for(let i=0;i<70;i++){const x=-200+rnd()*400,z=RZ(x)+(rnd()>.5?1:-1)*(9+rnd()*10);pl.push([x,z,6+rnd()*4,rnd()*6,(rnd()-.5)*.2])}W.palms(pl);
 const army=W.people(64,[0x3b2a1d,0x2a1d14]),spears=W.inst(new THREE.CylinderGeometry(.03,.03,2.6,3),new THREE.MeshStandardMaterial({color:0x2a2018}),64,{shadow:false}),high=W.people(10,[0xa0461f,0xb8562a]),low=W.people(40,[0x6b5a48,0x5a4c3e]);
 const mom=W.orb(4.5),box=new THREE.Group();S.add(box);const bx=new THREE.Mesh(new THREE.BoxGeometry(2.2,.8,1.1),new THREE.MeshStandardMaterial({color:0x7a5530,roughness:.8}));bx.position.y=.4;const lid=new THREE.Mesh(new THREE.BoxGeometry(2.3,.2,1.2),new THREE.MeshStandardMaterial({color:0x5a3d22}));lid.position.y=.9;box.add(bx,lid);const bglow=W.orb(3,0xffe6a8);
 const stars=W.stars(1200);
 const cam=W.path([[0,[-120,70,-110],[30,6,-10]],[2,[-30,26,-60],[40,8,-10]],[5,[-60,14,-40],[-20,3,-30]],[8.8,[-20,30,10],[20,4,10]],[10.4,[-90,8,50],[-100,2,RZ(-100)]],[12.6,[-40,12,60],[-30,2,RZ(-30)]],[14.6,[20,14,62],[40,4,24]],[16.6,[80,30,70],[40,10,0]],[19,[100,50,100],[40,8,-10]]]);
 return W.finish({focus:()=>PC.clone().add(V(0,8,0)),update(t,ex){const dk=ss(t,8.6,10)*(1-ss(t,16.2,18.5));W.lookSeq(t,[[0,"afternoon"],[8.6,"afternoon"],[10,"dusk",1.4],[16.2,"dusk"],[18.5,"morning",2.2]]);S.environment=W.env("day");stars.set(dk*.5);
  const ap=ss(t,3.6,8);for(let r=0;r<4;r++)for(let i=0;i<16;i++){const k=r*16+i,x=lerp(-150,-10,ap)+i*2.2-r*1.1,z=-40+r*2.2,vis=ss(t,3.4,4.2)*(1-ss(t,8.6,9.6));army.set(k,x,H(x,z),z,-Math.PI/2,t*7,1,vis);W.put(spears,k,x+.3,H(x,z)+1.7,z,vis+.001,vis+.001,vis+.001,0,0,.15)}army.done();spears.instanceMatrix.needsUpdate=true;
  for(let i=0;i<10;i++){const x=PC.x-8+i*1.6,z=PC.z+14;high.set(i,x,H(x,z),z,0,0,1.05,ss(t,1.6,2.4)*(1-ss(t,8.6,9.4)))}high.done();
  for(let i=0;i<40;i++){const x=-10+(i%10)*2-Math.floor(i/10)*1,z=-26+Math.floor(i/10)*2;low.set(i,x,H(x,z),z,0,Math.sin(t*2+i)*.3,.95,ss(t,1.6,2.4)*(1-ss(t,8.6,9.4)))}low.done();
  const mx=-100,mz=RZ(mx)-9;mom.set(ss(t,9.4,10.2)*(1-ss(t,11.5,12.5)),lerp(mx-20,mx,ss(t,9.6,10.6)),H(mx,mz)+4,mz);
  const bp=ss(t,10.8,14.6);let bxp=lerp(mx+2,PC.x,bp),bz=RZ(bxp)+Math.sin(bp*6)*2;let by=1.2+Math.sin(t*2.2)*.12;if(t>14.8){bz=lerp(bz,RZ(PC.x)-7,ss(t,14.8,15.6));by=lerp(by,2,ss(t,14.8,15.6))}
  box.position.set(bxp,by,bz);box.rotation.y=Math.sin(t*.8)*.3;box.visible=ss(t,10.6,11)*(1-ss(t,15.4,15.9))>.01;bglow.set(.8*ss(t,10.6,11)*(1-ss(t,15.4,15.9)),bxp,by+1.6,bz);
  win.set(ss(t,15.6,16.4)*(.7+.3*Math.sin(t*3)),PC.x,PC.y+20,PC.z);
  if(!ex)cam(t);if(!ex){api.sloop("dr","drum",t>3.6&&t<8.5,null,.62);api.sloop("st","steps",t>3.6&&t<8.5,null,.3);if(api.XC(3.7))api.cue("warhorn",null);api.sbed("sea",.18*ss(t,9.6,10.6)*(1-ss(t,15,16)));api.sbed("crowd",.08*(1-ss(t,8.6,9.6)));api.sbed("pad",.12+.05*ss(t,16,19));if(api.XC(15.7))api.cue("bell",null);api.sbed("wind",.08)}}})}
