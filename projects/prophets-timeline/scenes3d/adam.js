// Adam: one land fit for life ; one community.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL} from "./core.js";
const RIV=x=>8*Math.sin(x*.035)+4*Math.sin(x*.011+1);
function H(x,z){const r=Math.hypot(x*.85,z);const bowl=sm(48,120,r);let h=3+bowl*(36+30*rdg(x*.014+3,z*.014))+bowl*2*fbm(x*.1,z*.1,3)+1.2*fbm(x*.04,z*.04,4);
 const d=Math.abs(z-RIV(x));h-=1.8*sm(4.5,0,d)*sm(70,40,r);return h}
const _c=new THREE.Color();
function colorFn(c,x,y,z,sl,n){if(sl>.75)c.copy(COL.rock).lerp(COL.rock2,n);else{c.copy(COL.lush).lerp(COL.lush2,n);_c.copy(COL.grass).lerp(COL.grass2,n);c.lerp(_c,sm(10,22,y));_c.copy(COL.rock).lerp(COL.rock2,n);c.lerp(_c,sm(.35,.75,sl))}}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-200,x1:200,z0:-170,z1:170,nx:260,nz:220});
 const water=W.water({size:[150,120],seg:[80,60],pos:[0,1.85,0],color:0x3a7f8e,opacity:.9});
 seed(3);const huts=[];for(let i=0;i<34;i++){const a=rnd()*6.28,r=13+rnd()*14,x=Math.cos(a)*r*1.2,z=Math.sin(a)*r;if(Math.abs(z-RIV(x))<6)continue;huts.push({x,z,w:2.2+rnd(),d:2.2+rnd(),h:1.8+rnd()*.5,yaw:rnd()*3,born:i<12?0:lerp(12.5,15.5,(i-12)/22)})}
 const H2=W.houses(huts,{light:.5,roof:0x6b7a3a});
 const trees=[];for(let i=0;i<150;i++){const a=rnd()*6.28,r=22+rnd()*48,x=Math.cos(a)*r*1.2,z=Math.sin(a)*r;if(Math.abs(z-RIV(x))<4)continue;trees.push([x,z,.55+rnd()*.5,rnd()*6])}
 const tT=W.inst(new THREE.CylinderGeometry(.14,.22,1,6).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x5b4630,roughness:1}),trees.length),tC=W.inst(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({flatShading:true}),trees.length*2);
 trees.forEach(([x,z,k,a],i)=>{const y=H(x,z)-.1;W.put(tT,i,x,y,z,k*1.2,3.2*k,k*1.2,0,a);W.put(tC,i*2,x,y+3.6*k,z,2.4*k,1.9*k,2.4*k,0,a);W.put(tC,i*2+1,x+.9*k,y+4.4*k,z-.5*k,1.5*k,1.3*k,1.5*k,0,a);
  const cc=new THREE.Color().setHSL(.26+hash(i,2)*.06,.45,.26+hash(i,3)*.1);tC.setColorAt(i*2,cc);tC.setColorAt(i*2+1,cc.multiplyScalar(1.12))});tT.instanceMatrix.needsUpdate=tC.instanceMatrix.needsUpdate=true;
 const pl=[];for(let i=0;i<26;i++){const x=(rnd()>.5?1:-1)*(22+rnd()*40),z=RIV(x)+(rnd()>.5?1:-1)*(4+rnd()*5);pl.push([x,z,6+rnd()*4,rnd()*6.28,(rnd()-.5)*.25])}W.palms(pl);
 const NP=70,P=W.people(NP);const pp=[];for(let i=0;i<NP;i++){const a=i/NP*6.28*3+rnd(),r=3+rnd()*8;pp.push({a,r,born:i<26?0:lerp(12.8,15.8,(i-26)/(NP-26)),ph:rnd()*6})}
 const fire=W.orb(3,0xff9a40);const adamL=W.orb(6);const birds=W.birds(10,0x2b2621);const clouds=W.clouds(60);
 const fx=6,fz=-4;
 const cam=W.path([[0,[-130,90,120],[0,6,0]],[2.5,[-70,46,70],[2,4,0]],[5.5,[-16,9,18],[fx,2,fz]],[8,[18,7,14],[fx,2,fz]],[10.5,[26,14,-20],[fx,3,fz]],[12.5,[-6,30,-44],[0,3,0]],[16,[-40,62,-80],[0,3,0]]]);
 return W.finish({focus:()=>V(fx,3,fz),update(t,ex){W.lookSeq(t,[[0,"morning"],[6,"day",3],[16,"afternoon",4]]);S.environment=W.env("day");
  W.U.amp.value=.08;const shade=ss(t,8.6,9.4)*(1-ss(t,11,12));W.sun.intensity*=1-.55*shade;W.hemi.intensity*=1-.25*shade;
  huts.forEach((h,i)=>H2.set(i,0,ss(t,h.born,h.born+.8)||(h.born===0?1:0)));H2.done();
  for(let i=0;i<NP;i++){const p=pp[i],vis=p.born===0?1:ss(t,p.born,p.born+.6);let a=p.a+t*.05,r=p.r;
   if(i===3){const k=ss(t,8.4,9.4)*(1-ss(t,10.6,11.6));r+=k*14}if(i===4){const k=ss(t,9.4,10.2)*(1-ss(t,11,11.8));r+=k*10;a+=k*.4}
   let x=fx+Math.cos(a)*r*1.1,z=fz+Math.sin(a)*r;const dr=z-RIV(x);if(Math.abs(dr)<4.5)z=RIV(x)+Math.sign(dr||1)*4.5;const walk=(i===3||i===4)?t*8:Math.sin(t*.5+p.ph)*.4;P.set(i,x,H(x,z)-.05,z,-a+Math.PI/2,walk,1,vis)}P.done();
  fire.set(.8+.2*Math.sin(t*9),fx,H(fx,fz)+.6,fz);adamL.set(ss(t,.4,1.4),fx+2,H(fx,fz)+6.5,fz+1);
  if(!ex)cam(t);clouds.set(.35,0);birds.set(t,1,9,V(-40,30,20),V(90,10,-20));
  if(!ex){api.sbed("wind",.08);api.sbed("pad",.12);api.sloop("bird","bird",t<9||t>13,null,1.1);if(api.XC(.4))api.cue("bell",null);api.sbed("crowd",.06*ss(t,4,6))}}})}
