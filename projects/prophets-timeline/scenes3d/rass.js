// Ashab al-Rass: digging wells, villages grow, then destruction.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
function H(x,z){const r=Math.hypot(x,z*1.3);return 2+1.3*fbm(x*.035,z*.035,4)+sm(70,150,r)*(14+22*rdg(x*.018,z*.018,4))}
const _c=new THREE.Color();
function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n)}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-200,x1:200,z0:-170,z1:170,nx:240,nz:200});
 const WL=[[-18,-6,0],[2,8,1.4],[22,-4,2.8],[-6,22,3.6],[34,16,4.4]];
 const ringG=new THREE.CylinderGeometry(1.6,1.8,.9,16,1,true),capG=new THREE.CylinderGeometry(1.25,1.25,.05,16);
 const rings=W.inst(ringG,new THREE.MeshStandardMaterial({color:0x8c7458,roughness:1,side:THREE.DoubleSide}),WL.length),holes=W.inst(capG,new THREE.MeshBasicMaterial({color:0x140e09}),WL.length,{shadow:false}),wat=W.inst(capG,new THREE.MeshStandardMaterial({color:0x3f8ea8,roughness:.1,metalness:.2}),WL.length,{shadow:false});
 const posts=W.inst(new THREE.BoxGeometry(.2,1,.2).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x5b4630}),WL.length*3),bkt=W.inst(new THREE.CylinderGeometry(.25,.2,.4,8),new THREE.MeshStandardMaterial({color:0x6b4a2b}),WL.length);
 const rope=W.inst(new THREE.CylinderGeometry(.03,.03,1,4).translate(0,-.5,0),new THREE.MeshBasicMaterial({color:0x7a6a58}),WL.length,{shadow:false});
 const dig=W.people(WL.length*2);
 const fields=[];WL.forEach(([x,z],i)=>{for(let k=0;k<5;k++)fields.push({x:x+(hash(i,k)-.5)*18,z:z+(hash(k,i)-.5)*18,w:4+hash(i+k,3)*4,d:3+hash(k,i+2)*3,born:3.6+WL[i][2]+k*.3})});
 const fM=W.inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0x6f8a3c}),fields.length,{shadow:false});
 seed(4);const hl=[];for(let i=0;i<44;i++){const a=rnd()*6.28,r=8+rnd()*42,x=Math.cos(a)*r*1.2,z=Math.sin(a)*r;if(WL.some(([wx,wz])=>Math.hypot(wx-x,wz-z)<5))continue;hl.push({x,z,w:2.4+rnd()*1.6,d:2.4+rnd()*1.4,h:2+rnd()*1.2,yaw:rnd()*3,born:i<8?0:lerp(6.8,10,(i-8)/36)})}
 const HS=W.houses(hl,{light:.5});const pp=W.people(36);const pd=[];for(let i=0;i<36;i++)pd.push([rnd()*6.28,6+rnd()*30,rnd()]);
 const dust=W.dust(1600,0xc9a070),pl=[];for(let i=0;i<16;i++){const[wx,wz]=WL[i%5];pl.push([wx+(rnd()-.5)*10,wz+(rnd()-.5)*10,5+rnd()*3,rnd()*6,(rnd()-.5)*.2])}const PA=W.palms(pl);
 const cam=W.path([[0,[-70,40,70],[0,3,4]],[1.5,[-40,18,26],[-18,1.5,-6]],[3.4,[-27,7,7],[-18,1.5,-6]],[6.5,[30,18,40],[8,2,6]],[9,[60,40,60],[4,2,4]],[10.8,[50,26,-40],[6,3,0]],[14,[-50,40,-70],[0,2,0]]]);
 return W.finish({focus:()=>V(4,2,4),update(t,ex){const q=ss(t,10.8,11)*(1-ss(t,12.6,13.6));W.lookSeq(t,[[0,"afternoon"],[6,"day",3],[11.2,"blood",.6],[14,"dusk",2.4]]);S.environment=W.env("day");
  WL.forEach(([x,z,d],i)=>{const k=ss(t,.6+d,3.2+d),y=H(x,z);W.put(rings,i,x,y+.3,z,k,k,k);W.put(holes,i,x,y+.72,z,k,1,k);const wk=ss(t,3+d,4+d);W.put(wat,i,x,y+.74,z,wk*.98+.001,1,wk*.98+.001);
   const vis=ss(t,3.6+d,4.2+d);for(let p=0;p<2;p++)W.put(posts,i*3+p,x+(p?1.6:-1.6),y,z,vis+.001,2.6*vis+.001,vis+.001);W.put(posts,i*3+2,x,y+2.6,z,vis*16+.001,.2,.2,0,0,Math.PI/2);
   const by=y+2.5-(.8+Math.sin(t*2+d))*1.1*wk;W.put(bkt,i,x,by,z,vis+.001,vis+.001,vis+.001);W.put(rope,i,x,y+2.6,z,vis+.001,(y+2.6-by)*vis+.001,vis+.001);
   for(let p=0;p<2;p++){const dx=x+(p?2.4:-2.4),dz=z+1.2;dig.set(i*2+p,dx,H(dx,dz)-(k>0&&k<1?Math.abs(Math.sin(t*6+p))*.2:0),dz,p?-1.6:1.6,k<1?t*6:0,1,ss(t,.2+d,.8+d)*(1-ss(t,11,11.6)))}});
  [rings,holes,wat,posts,bkt,rope].forEach(m=>m.instanceMatrix.needsUpdate=true);dig.done();
  fields.forEach((f,i)=>{const k=ss(t,f.born,f.born+1)*(1-.8*ss(t,11.2,12.5));W.put(fM,i,f.x,H(f.x,f.z)+.05,f.z,f.w*k+.001,.12,f.d*k+.001)});fM.instanceMatrix.needsUpdate=true;
  hl.forEach((h,i)=>HS.set(i,ss(t,11.2+i*.01,12.4+i*.01),h.born===0?1:ss(t,h.born,h.born+.6)));HS.done();
  pl.forEach((p,i)=>PA.set(i,ss(t,11.3,12.4)*.7,ss(t,3.8+i*.1,4.6+i*.1)));PA.done();
  for(let i=0;i<36;i++){const[a,r,f]=pd[i],x=Math.cos(a+t*.04*f)*r*1.2,z=Math.sin(a+t*.04*f)*r;pp.set(i,x,H(x,z),z,-a,t*3*f,1,ss(t,7+f*3,7.6+f*3)*(1-ss(t,11+f*.4,11.6+f*.4)))}pp.done();
  dust.set(t,ex?0:q*.8,10);if(!ex)cam(t,q*2.4);
  if(!ex){api.sbed("wind",.12);WL.forEach(([x,z,d])=>api.sloop("dg"+d,"stone",t>.6+d&&t<3.2+d,null,.55));if(api.XC(10.9)){api.cue("boom",null);api.cue("collapse",null)}api.sbed("rumble",.5*q);api.sbed("pad",.1);api.sbed("crowd",.05*ss(t,7,9)*(1-ss(t,10.8,11.2)))}}})}
