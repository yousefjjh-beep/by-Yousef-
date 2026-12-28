// The descendants spread: tents, herds, a road kept open to the House; villages arise; a long time passes.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
function H(x,z){return 2+2.4*fbm(x*.02,z*.02,4)+1.2*Math.max(0,fbm(x*.06,z*.05,3))*3+sm(140,200,Math.hypot(x,z))*(20+30*rdg(x*.015,z*.015,4))}
function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n,{green:.35,greenY:3})}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-220,x1:220,z0:-200,z1:200,nx:240,nz:220});
 const KP=V(-110,0,-60);KP.y=H(KP.x,KP.z);
 const kb=new THREE.Mesh(new THREE.BoxGeometry(6,6,5).translate(0,3,0),new THREE.MeshStandardMaterial({color:0x5a5148,roughness:.95}));kb.position.copy(KP);kb.castShadow=true;S.add(kb);
 const road=[];for(let k=0;k<=40;k++){const u=k/40,x=lerp(KP.x,80,u),z=lerp(KP.z,70,u)+Math.sin(u*6)*10;road.push(V(x,H(x,z)+.1,z))}
 const rg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(road),80,1.3,4,false);rg.scale(1,.05,1);const rm=new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0xcfb184}));S.add(rm);
 seed(17);const tents=[];for(let i=0;i<36;i++){const u=rnd(),p=road[Math.floor(u*40)];const x=p.x+(rnd()-.5)*60,z=p.z+(rnd()-.5)*60;tents.push({x,z,w:4+rnd()*2,d:3,h:1.6+rnd()*.5,yaw:rnd()*3,born:2.6+i*.08})}
 const T=W.tents(tents);
 const vil=[];[[20,10],[60,-30],[-20,60]].forEach(([cx,cz],v)=>{for(let i=0;i<16;i++){const a=rnd()*6.28,r=3+rnd()*12;vil.push({x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,w:2.6+rnd()*1.5,d:2.6+rnd()*1.3,h:2.2+rnd()*1.4,yaw:rnd()*3,born:7.2+v*.6+i*.05})}});const VL=W.houses(vil,{light:.56,lit:true});
 const NS=120,sheep=W.inst(new THREE.SphereGeometry(.5,7,5).scale(1.3,.8,.8),new THREE.MeshLambertMaterial({color:0xe9e2d2}),NS);const sd=[];for(let i=0;i<NS;i++)sd.push([[[-30,20],[40,-10],[0,-50],[70,40]][i%4],rnd()*6.28,rnd()*10]);
 const herd=W.people(14,[0x5a4636,0x3a2e24]);const cam2=W.camels(6,0x9a7448);const fam=W.orb(5.5);const clouds=W.clouds(60),stars=W.stars(1400);
 const cam=W.path([[0,[-136,20,-84],[-110,4,-60]],[3,[-60,50,10],[-30,2,20]],[5.5,[10,24,60],[0,2,20]],[7.2,[80,40,60],[40,2,10]],[10.8,[-60,30,-10],[-110,4,-60]],[15,[-80,16,-30],[-110,4,-60]]]);
 return W.finish({focus:()=>V(0,3,10),update(t,ex){const tl=ss(t,7.4,10.8),cyc=tl*2;const ph=cyc%1;const nn=Math.sin(ph*Math.PI)*(tl>0&&tl<1?1:0);
  if(tl>0&&tl<1)W.look("day","night",nn);else W.lookSeq(t,[[0,"morning"],[5,"day",3],[11,"afternoon",2],[15,"dusk",3]]);S.environment=W.env("day");stars.set(nn);
  tents.forEach((tt,i)=>T.set(i,ss(t,tt.born,tt.born+.5)));T.done();vil.forEach((v,i)=>VL.set(i,0,ss(t,v.born,v.born+.5)));VL.done();VL.litOp(nn);
  sd.forEach(([[cx,cz],a,r],i)=>{const aa=a+t*.08,x=cx+Math.cos(aa)*r*1.2+t*.6,z=cz+Math.sin(aa)*r;W.put(sheep,i,x,H(x,z)+.45,z,ss(t,3,3.8)+.001,ss(t,3,3.8)+.001,ss(t,3,3.8)+.001,0,-aa)});sheep.instanceMatrix.needsUpdate=true;
  for(let i=0;i<14;i++){const[cx,cz]=[[-30,20],[40,-10],[0,-50],[70,40]][i%4],x=cx+14+Math.sin(i)*3+t*.6,z=cz+Math.cos(i)*3;herd.set(i,x,H(x,z),z,i,t*2,1,ss(t,3,3.8))}herd.done();
  for(let i=0;i<6;i++){const u=cl((t-3)/12)*.8+i*.025,p=road[Math.min(40,Math.floor((1-u)*40))],q=road[Math.min(40,Math.floor((1-u)*40)+1)]||p;cam2.set(i,p.x,p.y-.1,p.z,Math.atan2(-(p.z-q.z),p.x-q.x)+Math.PI,t*5,ss(t,3,3.8))}
  fam.set(ss(t,10.8,11.6),KP.x+8,KP.y+7,KP.z+6);clouds.set(.3,0);if(!ex)cam(t);
  if(!ex){api.sbed("wind",.1);api.sloop("st","hoof",t>3&&t<15,null,.8);api.sbed("pad",.13);api.sloop("bird","bird",t<7,null,1.2);if(api.XC(10.9))api.cue("bell",null);api.sloop("hm","hammer",t>7.2&&t<9,null,.4)}}})}
