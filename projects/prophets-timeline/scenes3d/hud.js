// Aad (towers on every height) and Thamud (homes carved in the mountains).
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
const CX=z=>132+8*fbm(z*.03,4.4,3)+10*Math.sin(z*.05);
function H(x,z){let h=2+1.2*fbm(x*.04,z*.04,4);const k=sm(60,-10,x);const hn=fbm(x*.022+2,z*.022+7,4);h+=k*(sm(.12,.42,hn)*26+sm(.3,.5,hn)*8)*(.8+.3*fbm(x*.09,z*.09,2));
 const e=sm(CX(z)-3,CX(z)+2,x);h=lerp(h,30+3*fbm(x*.04,z*.04,3),e);return h}
const _c=new THREE.Color();
function colorFn(c,x,y,z,sl,n){if(x>CX(z)-5&&sl>.5){c.copy(COL.st1).lerp(COL.st2,Math.sin(y*.9+fbm(x*.05,z*.05,2)*2)*.5+.5)}else desertColor(c,x,y,z,sl,n)}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-200,x1:260,z0:-170,z1:170,nx:280,nz:200});
 // Aad towers on local heights
 seed(12);const tw=[];for(let gx=-170;gx<20;gx+=9)for(let gz=-110;gz<110;gz+=9){const x=gx+rnd()*6,z=gz+rnd()*6,h=H(x,z);if(h<8)continue;let top=true;for(const[dx,dz]of[[5,0],[-5,0],[0,5],[0,-5]])if(H(x+dx,z+dz)>h+.3)top=false;if(top&&tw.every(t=>Math.hypot(t.x-x,t.z-z)>10))tw.push({x,z,y:h-.5,h:14+rnd()*10,r:1.6+rnd()*.8,f:rnd()})}
 const twM=W.inst(new THREE.CylinderGeometry(1,1.12,1,10).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0xb79a74,roughness:.95}),tw.length),twB=W.inst(new THREE.CylinderGeometry(1.06,1.06,.35,10),new THREE.MeshStandardMaterial({color:0x8d7458}),tw.length*3,{shadow:false});
 const fac=[];for(let i=0;i<7;i++)fac.push({x:-60+i*9+rnd()*4,z:-20+rnd()*40,w:8+rnd()*4,d:5+rnd()*3,h:4.5+rnd()*2,yaw:rnd()*.5});const F=W.houses(fac,{light:.5,roof:0x6d5a45});
 // Thamud: carved facades on the cliff, palaces in the plain
 const fa=[];for(let i=0;i<26;i++){const z=-70+i*5.6+rnd()*2,x=CX(z)-1.2,y=6+rnd()*18;fa.push({x,z,y,w:3+rnd()*2.4,h:4+rnd()*3})}
 const faFrame=W.inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xd8ae7a,roughness:.9}),fa.length),faDoor=W.inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x1d140d}),fa.length*2,{shadow:false});
 fa.forEach((f,i)=>{W.put(faFrame,i,f.x-.4,f.y,f.z,.8,f.h,f.w);W.put(faDoor,i*2,f.x-.85,f.y-f.h*.18,f.z,.1,f.h*.55,f.w*.34);W.put(faDoor,i*2+1,f.x-.85,f.y+f.h*.32,f.z,.1,.35,f.w*.8)});faFrame.instanceMatrix.needsUpdate=faDoor.instanceMatrix.needsUpdate=true;
 const pal=[];for(let i=0;i<10;i++)pal.push({x:96+rnd()*22,z:-40+i*8+rnd()*3,w:7+rnd()*3,d:6+rnd()*3,h:4+rnd()*2.5,yaw:rnd()*.3});const PL=W.houses(pal,{light:.6,roof:0xa8875e});
 const thP=W.people(30),aadP=W.people(30,[0x5a4636,0x6e5440,0x4a3a2c]);const pp=[];for(let i=0;i<30;i++)pp.push([rnd()*6.28,4+rnd()*14,rnd()]);
 const camel=W.camels(1,0xcaa776),camelGlow=W.orb(5,0xffe6a8);const hud=W.orb(6),saleh=W.orb(6);
 const dust=W.dust(2600,0xe0b47c),clouds=W.clouds(70),flash=new THREE.Mesh(new THREE.RingGeometry(.85,1,64),new THREE.MeshBasicMaterial({color:0xfff2d8,transparent:true,opacity:0,fog:false,toneMapped:false,depthWrite:false}));flash.rotation.x=-Math.PI/2;flash.material.side=THREE.DoubleSide;S.add(flash);
 const TC=V(108,0,0),AC=V(-55,0,0);
 const cam=W.path([[0,[-150,110,140],[-70,8,0]],[1.6,[-110,62,95],[-65,10,0]],[3.2,[-90,40,64],[-55,8,0]],[5.2,[-95,34,54],[-60,10,0]],[7.3,[-115,48,72],[-60,6,10]],[9.2,[20,60,90],[100,10,0]],
  [10.3,[60,20,40],[118,16,-6]],[11.8,[78,10,26],[104,4,4]],[13.8,[60,22,46],[112,10,0]],[16,[40,40,70],[110,8,0]],[19,[20,64,100],[110,6,0]]]);
 return W.finish({focus:()=>W.t<9?V(-55,6,0):V(108,6,0),update(t,ex){
  const storm=ss(t,4.8,5.6)*(1-ss(t,7.6,8.8)),sc=ss(t,13.75,13.85)*(1-ss(t,14.4,16));
  if(storm>0)W.look("day","sand",storm);else if(t<13.7)W.look("day","afternoon",ss(t,9,13));else W.look("afternoon",t<14.6?"blood":"dusk",t<14.6?ss(t,13.75,13.9):ss(t,14.6,17));
  S.environment=W.env("day");
  // towers fall in the wind
  tw.forEach((w,i)=>{const k=ss(t,5.6+w.f*1.6,6.6+w.f*1.6),ry=w.f*6;W.put(twM,i,w.x,w.y-k*3,w.z,w.r,w.h*(1-k*.55),w.r,k*1.25*Math.cos(ry),0,k*1.25*Math.sin(ry));
   for(let b=0;b<3;b++)W.put(twB,i*3+b,w.x,w.y+w.h*(.35+b*.25)*(1-k)-k*3,w.z,w.r*(1-k*.99),1,w.r*(1-k*.99))});twM.instanceMatrix.needsUpdate=twB.instanceMatrix.needsUpdate=true;
  fac.forEach((f,i)=>F.set(i,ss(t,6+i*.15,7+i*.15)));F.done();
  pal.forEach((p,i)=>PL.set(i,ss(t,13.9+i*.06,14.8+i*.06)));PL.done();
  for(let i=0;i<30;i++){const[a,r,f]=pp[i];const ax=AC.x+Math.cos(a+t*.1)*r*1.6,az=AC.z+Math.sin(a+t*.1)*r;aadP.set(i,ax,H(ax,az),az,a,t*3*f,1.25,1-ss(t,5.4+f,6.2+f));
   const tx=TC.x+Math.cos(a)*r*.8,tz=TC.z+Math.sin(a)*r*1.6;thP.set(i,tx,H(tx,tz),tz,a+Math.PI,t*2*f,1,ss(t,8.6,9.4)*(1-ss(t,13.9+f*.3,14.3+f*.3)))}aadP.done();thP.done();
  hud.set(ss(t,.4,1.2)*(1-ss(t,8.6,9.2)),lerp(-48,-30,ss(t,7.2,8.8)),H(-48,6)+6+ss(t,7.2,8.8)*4,lerp(6,70,ss(t,7.2,8.8)));
  const cx=lerp(96,104,ss(t,11.6,13)),cz=4;camel.set(0,cx,H(cx,cz),cz,0,t*3*(t>11.6&&t<13?1:0),ss(t,11.3,11.9)*(1-ss(t,13.6,13.9)));camelGlow.set(.6*ss(t,11.4,12.2)*(1-ss(t,13.5,13.9)),cx,H(cx,cz)+5.5,cz);
  saleh.set(ss(t,9,9.8)*(1-ss(t,17.6,18.4)),lerp(112,90,ss(t,15.8,18)),H(112,-10)+6+ss(t,15.8,18)*5,lerp(-10,-80,ss(t,15.8,18)));
  const fk=ss(t,13.8,15.2);flash.position.set(108,H(108,0)+1.5,0);flash.scale.setScalar(2+fk*140);flash.material.opacity=(t>13.8?1-fk:0)*.8;
  dust.set(t,ex?0:Math.max(storm*.9,sc*.6),storm>sc?55:20);clouds.set(.3+.4*storm,storm*.4);
  if(!ex){const qk=(t>13.8?Math.exp(-(t-13.8)*1.6)*2.2:0)+storm*.6*Math.abs(Math.sin(t*3));cam(t,qk)}
  if(!ex){api.sbed("wind",.12+.75*storm);api.sbed("rumble",.4*storm+.5*sc);if(api.XC(5.4))api.cue("boom",null);tw.forEach((w,i)=>{if(i%3===0&&api.XC(5.6+w.f*1.6))api.cue("collapse",null)});
   if(api.XC(13.8)){api.cue("boom",null);api.cue("crash",null);api.cue("thunder",null)}if(api.XC(11.5))api.cue("bell",null);if(api.XC(.4))api.cue("bell",null);api.sloop("st","steps",t>11.6&&t<13,null,.45);api.sbed("pad",.1+.05*ss(t,15,19));api.sbed("crowd",.05*(1-storm)*(t<5||(t>9&&t<13.8)?1:0))}}})}
