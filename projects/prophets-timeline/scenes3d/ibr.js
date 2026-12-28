// Ibrahim and Lut: villages joined by roads, a gathering hall, idols, stargazing; the night journey; the rain of stones.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
function H(x,z){const r=Math.hypot(x,z*1.2);return 2+1.4*fbm(x*.03,z*.03,4)+sm(90,170,r)*(12+26*rdg(x*.016,z*.016,4))}
const _c=new THREE.Color();
function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n,{green:.55,greenY:5})}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-220,x1:220,z0:-180,z1:180,nx:260,nz:220});
 const VC=[[-52,-26],[-18,14],[20,-18],[54,20],[-8,-52],[40,56]];
 seed(31);const hl=[];VC.forEach(([cx,cz],v)=>{for(let i=0;i<14;i++){const a=rnd()*6.28,r=3+rnd()*11;hl.push({x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,w:2.6+rnd()*1.6,d:2.6+rnd()*1.4,h:2.2+rnd()*1.3,yaw:rnd()*3,v,born:.2+v*.15+i*.03})}});
 const HS=W.houses(hl,{light:.56,lit:true});
 // roads (sabil) between villages
 const roads=[];for(let i=0;i<VC.length-1;i++){const a=VC[i],b=VC[i+1];const pts=[];for(let k=0;k<=24;k++){const u=k/24,x=lerp(a[0],b[0],u)+Math.sin(u*Math.PI)*8*(i%2?1:-1),z=lerp(a[1],b[1],u);pts.push(V(x,H(x,z)+.08,z))}
  const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,1.1,4,false);g.scale(1,.06,1);const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0xc7a77a}));m.position.y=0;m.receiveShadow=true;
  const pos=g.attributes.position;for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)/.06*.06);S.add(m);g.setDrawRange(0,0);roads.push(m)}
 // nadi: colonnaded hall at the centre
 const nadi=new THREE.Group();S.add(nadi);const nm=new THREE.MeshStandardMaterial({color:0xb9946a,roughness:.9});const nb=new THREE.Mesh(new THREE.BoxGeometry(14,.6,9),nm);nb.position.y=.3;nadi.add(nb);
 for(let i=0;i<6;i++)for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.35,.4,4,8),nm);c.position.set(-6+i*2.4,2.6,s*3.8);nadi.add(c)}const roof=new THREE.Mesh(new THREE.BoxGeometry(15,.7,10),new THREE.MeshStandardMaterial({color:0x7a5a3a}));roof.position.y=4.9;nadi.add(roof);
 nadi.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});nadi.position.set(0,H(0,0),0);
 // idols
 const ID=[[-10,8],[-6,10],[8,9],[11,-8],[-12,-7]];const idM=W.inst(new THREE.CylinderGeometry(.55,.75,2.8,7).translate(0,1.4,0),new THREE.MeshStandardMaterial({color:0x9a9184,roughness:.8}),ID.length),idH=W.inst(new THREE.SphereGeometry(.6,8,6),new THREE.MeshStandardMaterial({color:0x9a9184}),ID.length);
 const crowd=W.people(46);const cd=[];for(let i=0;i<46;i++)cd.push([rnd()*6.28,7+rnd()*12,rnd()]);
 const ibr=W.orb(6),lut=W.orb(5.5),d1=W.orb(3.2),d2=W.orb(3.2);const stars=W.stars(1800),fire=W.fireRain(900),dust=W.dust(1400,0x9a5a3a);
 const pl=[];VC.forEach(([cx,cz])=>{for(let i=0;i<6;i++)pl.push([cx+(rnd()-.5)*26,cz+(rnd()-.5)*26,6+rnd()*4,rnd()*6,(rnd()-.5)*.2])});const PA=W.palms(pl);
 const LT0=V(54,0,20);
 const cam=W.path([[0,[-110,70,90],[0,2,0]],[2.5,[-60,30,60],[0,3,0]],[4,[-22,10,22],[0,3,0]],[6,[30,16,30],[0,4,0]],[8.6,[-40,30,60],[-30,8,20]],[9.6,[10,24,70],[0,30,0]],[11,[90,22,60],[60,4,24]],[12.8,[110,40,90],[50,4,20]],[15.5,[100,60,110],[30,2,10]],[18,[90,80,130],[20,2,0]]]);
 return W.finish({focus:()=>V(0,4,0),update(t,ex,tod){const n=ss(t,8,9.4)*(1-ss(t,15.6,17.5)),r=ss(t,12.6,13.2)*(1-ss(t,15,15.8));
  W.lookSeq(t,[[0,"day"],[8,"day"],[9.4,"night",1.4],[12.6,"night"],[13.2,"blood",.6],[15.4,"blood"],[17.5,"morning",2]]);S.environment=W.env(n>.5?"night":"day");
  roads.forEach((m,i)=>{const k=ss(t,.5+i*.35,1.6+i*.35);m.geometry.setDrawRange(0,Math.floor(m.geometry.index.count*k/6)*6);m.visible=(1-ss(t,14,15))>.01});
  hl.forEach((h,i)=>{const dv=h.v>=3&&h.v<=5?ss(t,13+h.v*.15+(i%14)*.04,14+h.v*.15+(i%14)*.04):0;HS.set(i,dv,ss(t,h.born,h.born+.6))});HS.done();HS.litOp(n*(1-r));
  ID.forEach(([x,z],i)=>{const k=ss(t,4+i*.25,4.6+i*.25)*(1-ss(t,14,14.6));W.put(idM,i,x,H(x,z),z,k+.001,k+.001,k+.001);W.put(idH,i,x,H(x,z)+3.3*k,z,k+.001,k+.001,k+.001)});idM.instanceMatrix.needsUpdate=idH.instanceMatrix.needsUpdate=true;
  nadi.scale.setScalar(ss(t,1.2,2)+.001);
  for(let i=0;i<46;i++){const[a,rr,f]=cd[i],x=Math.cos(a+t*.03)*rr*1.3,z=Math.sin(a+t*.03)*rr;const look=n>.3&&i%4===0;crowd.set(i,x,H(x,z),z,-a,Math.sin(t+f)*.3,1,ss(t,2,3)*(1-ss(t,12.5,13.5)))}crowd.done();
  const ip=ss(t,6.2,8.6);ibr.set(ss(t,4.6,5.4)*(1-ss(t,8.2,8.6)),lerp(-30,-120,ip),H(-30,-14)+6+ip*10,lerp(-14,60,ip));
  const lp=ss(t,10,12.4);const lx=lerp(LT0.x,170,lp),lz=lerp(LT0.z,60,lp);[lut,d1,d2].forEach((o,k)=>o.set(ss(t,9.3,10)*(1-ss(t,12.1,12.4)),lx-k*4,H(lx,lz)+(k?3.5:6),lz+k*2));
  stars.set(n*(1-r*.7));fire.set(t,ex?0:r*.9,V(54,H(54,20),20));dust.set(t,ex?0:r*.6,8);PA.done();
  if(!ex){const qk=r*1.4;cam(t,qk)}
  if(!ex){api.sbed("wind",.1+.3*r);api.sbed("fire",.5*r);api.sbed("rumble",.4*r);[12.8,13.6,14.3].forEach(b=>{if(api.XC(b)){api.cue("boom",null);api.cue("crash",null)}});if(api.XC(.3))api.cue("bell",null);if(api.XC(9.6))api.cue("bell",null);
   api.sbed("crowd",.06*ss(t,2,3)*(1-ss(t,8,9)));api.sbed("pad",.12);api.sloop("bird","bird",t<7,null,1.3);api.sloop("hm","hammer",t>4&&t<5.6,null,.3)}}})}
