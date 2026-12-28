// The flood (Noah): a mountain valley → a high escarpment.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,vn,hash,seed,rnd,V,COL,woodTex} from "./core.js";
const EX=z=>192+6*fbm(z*.02,9.1,3);
function H(x,z){const az=Math.abs(z);const vw=16+6*fbm(x*.01,3.1,3)+sm(40,160,x)*55,side=sm(vw,vw+45,az),amp=lerp(50,10,sm(40,150,x));
 let h=1.6+side*amp*(.25+1.05*rdg(x*.016+5,z*.016))+side*2.4*fbm(x*.11,z*.11,3);h+=sm(-120,-175,x)*42*(.4+.9*rdg(x*.025,z*.025,4));
 h+=1.1*fbm(x*.05,z*.05,4)+sm(70,180,x)*1.4*Math.max(0,vn(x*.07,z*.05));const e=sm(EX(z)-5,EX(z)+3,x);return lerp(h,29.6+2.2*fbm(x*.03,z*.03,4)+.8*fbm(x*.15,z*.15,2),e)}
const _c=new THREE.Color();
function colorFn(c,x,y,z,sl,n){const ex=EX(z);
 if(x>ex-7){if(sl>.55)c.copy(COL.st1).lerp(COL.st2,Math.sin(y*1.15+fbm(x*.05,z*.05,2)*2)*.5+.5);else c.copy(COL.top).lerp(COL.sand2,n*.5)}
 else if(sl>.7)c.copy(COL.rock).lerp(COL.rock2,n);
 else{const low=sm(9,3,y)*sm(95,40,x);c.copy(COL.sand).lerp(COL.sand2,n);_c.copy(COL.grass).lerp(COL.grass2,n);c.lerp(_c,low);_c.copy(COL.rock).lerp(COL.rock2,n);c.lerp(_c,sm(.3,.7,sl))}}
const ARK0=[-50,5],WMAX=31.4;
const level=t=>lerp(lerp(-2,WMAX,ss(t,5,12.2)),-3,ss(t,15.6,19));
const arkXZ=t=>{const k=ss(t,10.5,15.5);return[lerp(ARK0[0],208,k),ARK0[1]+12*Math.sin(k*Math.PI)]};
export function makeArk(S){const ark=new THREE.Group();S.add(ark);const wood=woodTex(),w3=wood.clone();w3.repeat.set(3,1);w3.needsUpdate=true;
 const hs2=new THREE.Shape();hs2.moveTo(-11,1.2);hs2.quadraticCurveTo(-10.2,-1.6,-7,-2.4);hs2.lineTo(7,-2.4);hs2.quadraticCurveTo(10.2,-1.6,11,1.2);hs2.lineTo(-11,1.2);
 const hullG=new THREE.ExtrudeGeometry(hs2,{depth:6,bevelEnabled:true,bevelThickness:.35,bevelSize:.3,bevelSegments:2,curveSegments:10});hullG.translate(0,0,-3);
 const hull=new THREE.Mesh(hullG,new THREE.MeshStandardMaterial({map:w3,roughness:.85}));hull.position.y=2.4;ark.add(hull);
 const cab=new THREE.Mesh(new THREE.BoxGeometry(12,3,4.6),new THREE.MeshStandardMaterial({map:wood,roughness:.85}));cab.position.set(-.5,5.1,0);ark.add(cab);
 const rs=new THREE.Shape();rs.moveTo(-3,0);rs.lineTo(0,1.9);rs.lineTo(3,0);rs.lineTo(-3,0);const roofG=new THREE.ExtrudeGeometry(rs,{depth:13,bevelEnabled:false});roofG.translate(0,0,-6.5);roofG.rotateY(Math.PI/2);
 const roof=new THREE.Mesh(roofG,new THREE.MeshStandardMaterial({color:0x4e3420,roughness:.9}));roof.position.set(-.5,6.6,0);ark.add(roof);
 for(let k=-2;k<=2;k++){const w=new THREE.Mesh(new THREE.BoxGeometry(.9,.8,.1),new THREE.MeshBasicMaterial({color:0x1e140c}));w.position.set(k*2.2-.5,5.3,2.32);ark.add(w)}
 ark.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return ark}

export function create(canvas,api){
 const W=world(canvas,api);const {S}=W;
 W.terrain(H,colorFn,{x0:-210,x1:330,z0:-170,z1:170,nx:300,nz:180});W.U.wl.value=WMAX;
 seed(7);const hl=[];for(let i=0;i<46;i++){const x=lerp(-82,-28,rnd()),z=(rnd()-.5)*28;if(Math.hypot(x-ARK0[0],z-ARK0[1])<12)continue;const r=rnd();hl.push({x,z,w:2.6+r*1.8,d:2.6+hash(i,2)*1.6,h:2+(r>.8?1.8:0)+hash(i,3)*.5,yaw:hash(i,8)*.6})}
 const houses=W.houses(hl,{light:.44});
 const pl=[];for(let i=0;i<60;i++)pl.push([lerp(-96,-8,rnd()),(rnd()-.5)*36,6+rnd()*4,rnd()*6.28,(rnd()-.5)*.25]);const palms=W.palms(pl);
 seed(91);const RK=[],AC=[];for(let i=0;i<260;i++){const x=lerp(60,320,rnd()),z=(rnd()-.5)*300;if(Math.abs(x-EX(z))<9)continue;RK.push([x,z,.4+rnd()*1.6,rnd()*6])}
 for(let i=0;i<90;i++){const x=lerp(80,320,rnd()),z=(rnd()-.5)*260;if(Math.abs(x-EX(z))<10||Math.hypot(x-208,z-4)<16)continue;AC.push([x,z,.8+rnd()*.6,rnd()*6])}
 W.rocks(RK);W.acacias(AC);
 const ark=makeArk(S),orb=W.orb(7);
 const water=W.water({size:[740,540],seg:[220,140],pos:[60,-5,0]});
 const clouds=W.clouds(150,[-260,380,-200,200]),rain=W.rain(),birds=W.birds(9);
 const FL=[3.2,5.1,8.2],bolts=W.bolts([[3.2,[-40,0,-70]],[5.1,[-20,0,55]],[8.2,[-10,0,-60]]]);
 const ark3=t=>{const[x,z]=arkXZ(t);return V(x,Math.max(H(x,z)-.2,level(t)-1.2),z)};
 const cam=W.path([[0,[-150,96,118],[-55,4,0]],[3,[-118,52,70],[-55,6,0]],[6,[-90,21,36],[-53,9,2]],[8.5,[-80,27,28],ark3(8.5).add(V(0,4,0))],
  [10.5,ark3(10.5).add(V(-26,9,26)),ark3(10.5).add(V(2,3,0))],[12.6,ark3(12.6).add(V(-30,11,22)),ark3(12.6).add(V(10,3,0))],
  [14.6,ark3(14.6).add(V(-20,12,-30)),ark3(14.6).add(V(10,3,0))],[16.2,[176,44,42],[208,33,8]],[18.6,[182,42,34],[212,33,4]],[21,[172,50,16],[250,38,0]]]);
 return W.finish({focus:()=>ark.position.clone().add(V(0,4,0)),
  update(t,ex){const r=ss(t,2.6,4.2)*(1-ss(t,12.6,15)),storm=ss(t,2.2,4.6)*(1-ss(t,13.8,16.6)),aft=ss(t,14.6,18.5);
   if(aft>0)W.look("storm","after",aft);else W.look("day","storm",storm);S.environment=W.env(storm>.5?"storm":"day");S.environmentIntensity=ex?.5:lerp(.5,.25,storm);
   W.U.amp.value=ex?.25:lerp(.22,1.15,r)*(1-.6*ss(t,15.5,18));
   const L=ex&&t>=19?-3:level(t);water.position.y=L;water.visible=L>.3;W.U.wet.value=ss(t,16,19);W.U.green.value=ex?1:ss(t,18.6,21);
   const sink=ss(t,7.2,10.5)*1.6;hl.forEach((_,i)=>houses.set(i,cl(sink-i*.012)));houses.done();pl.forEach((_,i)=>palms.set(i,cl(sink-.1-i*.008)));palms.done();
   const[ax,az]=arkXZ(t),gH=H(ax,az)-.2,afl=L-1.2>gH,ay=Math.max(gH,L-1.2)+(afl?Math.sin(t*1.7)*.35*(.4+W.U.amp.value):0);
   ark.position.set(ax,ay,az);const k=ss(t,10.5,15.5),dz=12*Math.PI*Math.cos(k*Math.PI)*.02;ark.rotation.set(afl?Math.sin(t*1.3)*.05*W.U.amp.value:0,-Math.atan2(dz,1),afl?Math.sin(t*1.6+1)*.07*W.U.amp.value:0);
   orb.set(ss(t,.3,1.3),ax-.5,ay+10.6,az);
   if(!ex){const qk=FL.reduce((a,b)=>a+(t>b?Math.exp(-(t-b)*3.2):0),0);cam(Math.min(t,21),qk)}
   clouds.set(ex?.35:lerp(.35,.92,ss(t,1.8,4))*(1-.7*ss(t,13.5,17)),ex?0:storm);rain.set(t,ex?0:r*.55);W.boltsSet(bolts,t,ex);
   if(!ex)birds.set(t,17.2,21.5,V(ax+4,ay+10,az),V(75,28,0));else birds.list.forEach(b=>b.visible=false);
   if(!ex){FL.forEach(b=>{if(api.XC(b+.05))api.cue("thunder",null)});if(api.XC(16.4))api.cue("thud",null);if(api.XC(17.3))api.cue("bell",null);
    api.sbed("rain",.55*r);api.sbed("sea",.38*ss(t,5,7)*(1-ss(t,15,17.5)));api.sbed("wind",.1+.35*r);api.sbed("pad",.16*(1-ss(t,19.5,21)));api.sloop("ck","creak",t>7&&t<16,null,1.6);api.sloop("bird","bird",t>17.4,null,.9)}}});
}
