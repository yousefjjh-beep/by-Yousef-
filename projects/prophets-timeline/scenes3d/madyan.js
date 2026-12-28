// Madyan: a town between village and city; the measure and the scale; great roads (sirat) lined by the Ayka thicket; the bandits; the earthquake.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
function H(x,z){return 3+1.6*fbm(x*.025,z*.025,4)+sm(120,190,Math.hypot(x,z*1.2))*(18+28*rdg(x*.016,z*.016,4))}
function colorFn(c,x,y,z,sl,n){desertColor(c,x,y,z,sl,n,{green:.45,greenY:4})}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-220,x1:220,z0:-190,z1:190,nx:250,nz:220});
 const roads=[[V(-210,0,40),V(210,0,-30)],[V(10,0,-200),V(-20,0,200)]];const rp=[];
 roads.forEach(([a,b])=>{const pts=[];for(let k=0;k<=40;k++){const u=k/40,x=lerp(a.x,b.x,u),z=lerp(a.z,b.z,u);pts.push(V(x,H(x,z)+.35,z))}rp.push(pts);const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,3,4,false);g.scale(1,.04,1);
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0xa89478}));m.receiveShadow=true;S.add(m)});
 seed(41);const trees=[];for(let i=0;i<340;i++){const u=rnd(),r=rp[i%2],p=r[Math.floor(u*40)],side=rnd()>.5?1:-1,off=6+rnd()*16;const dir=i%2?V(1,0,0):V(0,0,1);const x=p.x+dir.x*side*off,z=p.z+dir.z*side*off;if(Math.hypot(x,z)<34)continue;trees.push([x,z,.7+rnd()*.6,rnd()*6])}
 const tT=W.inst(new THREE.CylinderGeometry(.16,.24,1,6).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x4a3a22}),trees.length),tC=W.inst(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({flatShading:true}),trees.length);
 trees.forEach(([x,z,k,a],i)=>tC.setColorAt(i,new THREE.Color().setHSL(.27+hash(i,1)*.05,.42,.22+hash(i,2)*.08)));
 const town=[];for(let i=0;i<50;i++){const a=rnd()*6.28,r=6+rnd()*24,x=Math.cos(a)*r*1.2,z=Math.sin(a)*r;if(Math.abs(z-(-x*.17+5))<5||Math.abs(x+z*.075-0)<5)continue;town.push({x,z,w:3+rnd()*1.6,d:3+rnd()*1.6,h:2.4+rnd()*1.8,yaw:Math.round(rnd()*4)*Math.PI/2})}
 const T=W.houses(town,{light:.55});
 const scale=new THREE.Group();S.add(scale);const sm2=new THREE.MeshStandardMaterial({color:0x5b4630}),gm=new THREE.MeshStandardMaterial({color:0xc9a03a,metalness:.6,roughness:.35});
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,9,8),sm2);post.position.y=4.5;const beam=new THREE.Group();beam.position.y=9;const bar=new THREE.Mesh(new THREE.BoxGeometry(10,.3,.3),sm2);beam.add(bar);
 const pans=[-1,1].map(s=>{const g=new THREE.Group();g.position.x=s*4.8;const pan=new THREE.Mesh(new THREE.CylinderGeometry(1.4,.8,.4,14),gm);pan.position.y=-3.6;g.add(pan);[0,1,2].forEach(k=>{const r=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,3.6,3),sm2);const a=k*2.09;r.position.set(Math.cos(a)*.7,-1.8,Math.sin(a)*.7);g.add(r)});beam.add(g);return g});
 scale.add(post,beam);scale.traverse(o=>{if(o.isMesh)o.castShadow=true});scale.position.set(0,H(0,0),0);
 const car=W.camels(4),band=W.people(6,[0x231914,0x2b1d16]),folk=W.people(40);const fd=[];for(let i=0;i<40;i++)fd.push([rnd()*6.28,5+rnd()*24,rnd(),Math.floor(rnd()*4)]);
 const shu=W.orb(6),dust=W.dust(1500,0xb8a080);
 const cam=W.path([[0,[-90,50,80],[0,4,0]],[2.8,[-18,10,22],[0,7,0]],[5.6,[60,34,60],[20,2,0]],[8.8,[66,12,24],[44,2,-4]],[11,[-20,28,60],[0,4,0]],[12.8,[30,20,34],[0,4,0]],[15.8,[60,50,70],[0,2,0]],[18,[90,80,110],[0,2,0]]]);
 return W.finish({focus:()=>V(0,6,0),update(t,ex){const q=ss(t,12.8,13)*(1-ss(t,14.8,15.8));W.lookSeq(t,[[0,"morning"],[5,"day",2],[12.6,"storm",.4],[15.6,"storm"],[17,"morning",2]]);S.environment=W.env(q>.3?"storm":"day");
  beam.rotation.z=Math.sin(t*1.6)*.12*(1-ss(t,5,7));pans.forEach(p=>p.rotation.z=-beam.rotation.z);scale.visible=ss(t,2.4,3)>.01;scale.scale.setScalar(ss(t,2.4,3.2)+.001);
  trees.forEach(([x,z,k,a],i)=>{const g=ss(t,5.4+(i%40)*.02,6.2+(i%40)*.02),f=ss(t,13+(i%30)*.03,14+(i%30)*.03)*(hash(i,9)>.5?1:.3),y=H(x,z)-.1;W.put(tT,i,x,y,z,k*g+.001,3.2*k*g+.001,k*g+.001,f*1.2,a);W.put(tC,i,x+Math.sin(a)*f*3*k,y+(3.6-f*2)*k*g,z+Math.cos(a)*f*3*k,2.3*k*g+.001,1.9*k*g+.001,2.3*k*g+.001,0,a)});tT.instanceMatrix.needsUpdate=tC.instanceMatrix.needsUpdate=true;
  town.forEach((h,i)=>T.set(i,ss(t,13.3+i*.02,14.2+i*.02)));T.done();
  const tc=Math.min(t,9.6);for(let i=0;i<4;i++){const u=cl((tc-1-i*.5)/14),p=rp[0][Math.floor(u*39)],nx=rp[0][Math.floor(u*39)+1];car.set(i,p.x,p.y,p.z,Math.atan2(-(nx.z-p.z),nx.x-p.x),t<9.6?t*5:0,1-ss(t,13.4,14))}
  const bp=rp[0][Math.floor(cl((9.6-1)/14)*39)+2];for(let i=0;i<6;i++)band.set(i,bp.x+4+i*1.2,bp.y,bp.z+(i%2?2:-2),Math.PI/2,0,1.1,ss(t,8.8,9.6)*(1-ss(t,13.2,14)));band.done();
  for(let i=0;i<40;i++){const[a,r,f,d]=fd[i];const out=ss(t,15.8,18)*(30+f*40),dirs=[[1,0],[-1,0],[0,1],[0,-1]][d];const x=Math.cos(a)*r*1.2+dirs[0]*out,z=Math.sin(a)*r+dirs[1]*out;
   folk.set(i,x,H(x,z),z,-a,t*(t>15.8?6:2)*f,1,(1-ss(t,12.9+f*.2,13.4+f*.2))+(i<12?ss(t,15.6,16.2):0))}folk.done();
  shu.set(ss(t,.3,1.2)*(1-ss(t,12.3,12.6)),lerp(4,90,ss(t,11.2,12.6)),H(4,0)+6+ss(t,11.2,12.6)*8,lerp(-4,-60,ss(t,11.2,12.6)));dust.set(t,ex?0:q*.7,14);
  if(!ex)cam(t,q*3.2);if(!ex){api.sbed("wind",.1+.2*q);api.sbed("rumble",.6*q);if(api.XC(12.9)){api.cue("boom",null);api.cue("collapse",null)}api.sloop("cm","hoof",t>1&&t<9.6,null,.7);api.sbed("crowd",.06*(1-ss(t,12.8,13.2)));api.sbed("pad",.12);api.sloop("bird","bird",t>16,null,1.2)}}})}
