// Yusuf: the well and the caravan; dirhams; the first city (king, palace, prison); grain stored in the ear; the throne.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
const CITY=V(120,0,0);
function H(x,z){let h=2+2*fbm(x*.02,z*.02,4)+1.6*Math.max(0,fbm(x*.05+3,z*.05,3))*2;h=lerp(h,2.4,sm(70,40,Math.hypot(x-CITY.x,z-CITY.z)));return h+sm(170,230,Math.hypot(x-40,z))*(20+26*rdg(x*.015,z*.015,4))}
const _c=new THREE.Color();function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n);if(Math.hypot(x-CITY.x,z-CITY.z)<60){_c.set(0x9a8a5a);c.lerp(_c,.25)}}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-200,x1:280,z0:-180,z1:180,nx:260,nz:200});CITY.y=H(CITY.x,CITY.z);
 const WP=V(-60,0,10);WP.y=H(WP.x,WP.z);const well=new THREE.Group();S.add(well);well.position.copy(WP);const st=new THREE.MeshStandardMaterial({color:0x8c7458,roughness:1});
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.8,2,1,16,1,true),st);ring.material.side=THREE.DoubleSide;ring.position.y=.4;const hole=new THREE.Mesh(new THREE.CircleGeometry(1.6,16),new THREE.MeshBasicMaterial({color:0x0d0906}));hole.rotation.x=-Math.PI/2;hole.position.y=.8;well.add(ring,hole);
 const inner=W.orb(3.2,0xffe6a8);
 const cmls=W.camels(6),men=W.people(5,[0x5a4636,0x3a2e24]);
 // city: walls, palace, prison, silos, houses
 const walls=new THREE.Group();S.add(walls);const wm=new THREE.MeshStandardMaterial({color:0xc9ab80,roughness:.95});const R=44;
 for(let i=0;i<40;i++){const a=i/40*Math.PI*2,b=(i+1)/40*Math.PI*2,x0=CITY.x+Math.cos(a)*R,z0=Math.sin(a)*R,x1=CITY.x+Math.cos(b)*R,z1=Math.sin(b)*R;if(i===20)continue;const L=Math.hypot(x1-x0,z1-z0);
  const seg=new THREE.Mesh(new THREE.BoxGeometry(L+.3,5,1.6),wm);seg.position.set((x0+x1)/2,CITY.y+2.4,(z0+z1)/2);seg.rotation.y=-Math.atan2(z1-z0,x1-x0);seg.castShadow=seg.receiveShadow=true;walls.add(seg);
  if(i%5===0){const tw=new THREE.Mesh(new THREE.CylinderGeometry(2,2.2,8,10),wm);tw.position.set(x0,CITY.y+4,z0);tw.castShadow=true;walls.add(tw)}}
 const pal=new THREE.Group();S.add(pal);pal.position.set(CITY.x+8,CITY.y,-6);const pm=new THREE.MeshStandardMaterial({color:0xe2cc96,roughness:.8});
 const p1=new THREE.Mesh(new THREE.BoxGeometry(22,6,16),pm);p1.position.y=3;const p2=new THREE.Mesh(new THREE.BoxGeometry(14,4,10),pm);p2.position.y=8;pal.add(p1,p2);
 for(let i=0;i<8;i++){const c2=new THREE.Mesh(new THREE.CylinderGeometry(.45,.5,6,10),new THREE.MeshStandardMaterial({color:0xc9ad72}));c2.position.set(-9.5+i*2.7,3,8.6);pal.add(c2)}
 const p3=new THREE.Mesh(new THREE.BoxGeometry(8,3,6),pm);p3.position.y=11.5;pal.add(p3);pal.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
 const throne=W.orb(6);const prison=new THREE.Mesh(new THREE.BoxGeometry(8,4,6).translate(0,2,0),new THREE.MeshStandardMaterial({color:0x7d6a52}));prison.position.set(CITY.x-24,CITY.y,18);prison.castShadow=true;S.add(prison);
 const SL=[[CITY.x-14,-24],[CITY.x-6,-28],[CITY.x+2,-30],[CITY.x+10,-28]];const silo=W.inst(new THREE.CylinderGeometry(2.4,2.6,1,14).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0xe3cfa4,roughness:.9}),SL.length),grain=W.inst(new THREE.CylinderGeometry(2.3,2.3,1,14).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0xc9a03a}),SL.length,{shadow:false}),cap=W.inst(new THREE.SphereGeometry(2.6,14,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xd8c090}),SL.length);
 SL.forEach(([x,z],i)=>{W.put(silo,i,x,CITY.y,z,1,9,1);W.put(cap,i,x,CITY.y+9,z)});silo.instanceMatrix.needsUpdate=cap.instanceMatrix.needsUpdate=true;silo.material.transparent=true;silo.material.opacity=.55;
 seed(9);const hl=[];for(let i=0;i<70;i++){const a=rnd()*6.28,r=14+rnd()*26,x=CITY.x+Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x-pal.position.x,z-pal.position.z)<16||Math.hypot(x-CITY.x+6,z+28)<12)continue;hl.push({x,z,w:3+rnd()*1.8,d:3+rnd()*1.6,h:2.6+rnd()*2.2,yaw:Math.round(rnd()*4)*Math.PI/2})}W.houses(hl,{light:.6,lit:false});
 const FI=[];for(let i=0;i<10;i++)FI.push([CITY.x+58+(i%5)*10,-22+Math.floor(i/5)*14]);const wheat=W.inst(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),new THREE.MeshLambertMaterial({color:0xd8b24a}),FI.length,{shadow:false});
 const coins=W.inst(new THREE.CylinderGeometry(.35,.35,.08,14),new THREE.MeshStandardMaterial({color:0xe6b83a,metalness:.8,roughness:.3}),12,{shadow:false});
 const town=W.people(40);const td=[];for(let i=0;i<40;i++)td.push([rnd()*6.28,8+rnd()*28,rnd()]);
 const cam=W.path([[0,[-84,12,30],[-60,2,10]],[3.4,[-40,14,34],[-30,4,6]],[5,[0,40,60],[60,6,0]],[7.2,[60,30,60],[120,6,0]],[9,[214,16,40],[196,2,-14]],[11.8,[110,16,-56],[116,6,-26]],[14.8,[150,22,40],[128,10,-6]],[18,[60,50,80],[120,6,0]]]);
 return W.finish({focus:()=>CITY.clone().add(V(0,6,0)),update(t,ex){W.lookSeq(t,[[0,"afternoon"],[5,"day",2],[13,"afternoon",3],[18,"dusk",3]]);S.environment=W.env("day");
  inner.set(.7*(1-ss(t,3,4)),WP.x,WP.y-.5+Math.sin(t*2)*.2,WP.z);
  for(let i=0;i<6;i++){const u=ss(t,.2,3.4),x=lerp(-96,10,u)-i*6,z=WP.z+6+Math.sin(i)*1.5;cmls.set(i,x,H(x,z),z,0,t*5)}for(let i=0;i<5;i++){const x=lerp(-92,14,ss(t,.2,3.4))-i*6.5,z=WP.z+9;men.set(i,x,H(x,z),z,-Math.PI/2,t*6)}men.done();
  FI.forEach(([x,z],i)=>{const k=ss(t,7.4+i*.1,8.4+i*.1)*(1-.95*ss(t,9.6+i*.05,10.2+i*.05));W.put(wheat,i,x,CITY.y,z,8,1.4*k+.01,11)});wheat.instanceMatrix.needsUpdate=true;
  SL.forEach(([x,z],i)=>W.put(grain,i,x,CITY.y+.05,z,1,8.6*ss(t,9.8+i*.5,11.4+i*.5)+.01,1));grain.instanceMatrix.needsUpdate=true;
  for(let i=0;i<12;i++){const k=ss(t,3.4+i*.12,3.9+i*.12),x=-28+i*.8,z=WP.z+2;W.put(coins,i,x+(i>5?120+40:0)*ss(t,11.6,11.7),H(-28,WP.z)+1+Math.sin(k*Math.PI)*1.5,z,k+.001,k+.001,k+.001,Math.PI/2*k,t*3)}coins.instanceMatrix.needsUpdate=true;
  throne.set(ss(t,14.8,15.8)*(.75+.25*Math.sin(t*3)),pal.position.x,CITY.y+16,pal.position.z);
  for(let i=0;i<40;i++){const[a,r,f]=td[i],x=CITY.x+Math.cos(a+t*.04*f)*r,z=Math.sin(a+t*.04*f)*r;town.set(i,x,H(x,z),z,-a,t*3*f,1,ss(t,5.6,6.4))}town.done();
  if(!ex)cam(t);if(!ex){api.sbed("wind",.1);api.sloop("cm","hoof",t<3.4,null,.7);api.sbed("crowd",.06*ss(t,6,7));api.sloop("cn","hammer",t>3.4&&t<5,null,.25);api.sbed("pad",.12);if(api.XC(14.9))api.cue("bell",null)}}})}
