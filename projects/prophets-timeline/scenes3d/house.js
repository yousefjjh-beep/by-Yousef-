// The blessed land: a barren valley between dark mountains; raising the foundations of the House; Lut arrives; one family.
import {world,THREE,ss,lerp,sm,cl,fbm,rdg,hash,seed,rnd,V,COL,desertColor} from "./core.js";
function H(x,z){const vz=z-10*Math.sin(x*.012);const d=Math.abs(vz);let h=3+.8*fbm(x*.04,z*.04,3)+sm(34,90,d)*(30+40*rdg(x*.02+1,z*.02,5))+sm(150,200,Math.abs(x))*30;return h}
const G1=new THREE.Color(0x4a4038),G2=new THREE.Color(0x6a5a4a),S1=new THREE.Color(0xd9c49a),S2=new THREE.Color(0xc9ae80);
function colorFn(c,x,y,z,sl,n){if(sl>.45||y>12)c.copy(G1).lerp(G2,n);else c.copy(S1).lerp(S2,n)}
export function create(canvas,api){const W=world(canvas,api),{S}=W;
 W.terrain(H,colorFn,{x0:-220,x1:220,z0:-170,z1:170,nx:260,nz:210});
 const K=V(0,H(0,0)-.1,0);
 const kaaba=new THREE.Group();S.add(kaaba);kaaba.position.copy(K);const km=new THREE.MeshStandardMaterial({color:0x5a5148,roughness:.95}),stone=new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:1});
 const base=new THREE.Mesh(new THREE.BoxGeometry(12.5,1,10.5),stone);base.position.y=.5;const body=new THREE.Mesh(new THREE.BoxGeometry(12,1,10),km);body.geometry.translate(0,.5,0);body.position.y=1;
 const band=new THREE.Mesh(new THREE.BoxGeometry(12.05,.8,10.05),new THREE.MeshStandardMaterial({color:0xc8a04a,metalness:.6,roughness:.35}));kaaba.add(base,body);kaaba.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
 const courses=W.inst(new THREE.BoxGeometry(1.6,.8,.9),stone,140);
 const ib=W.orb(6),is=W.orb(5),lut=W.orb(5.5);const fam=W.people(24);const fd=[];seed(8);for(let i=0;i<24;i++)fd.push([rnd()*6.28,9+rnd()*8,rnd()]);
 const tents=[];for(let i=0;i<10;i++){const a=rnd()*6.28,r=18+rnd()*14;tents.push({x:Math.cos(a)*r*1.4,z:Math.sin(a)*r*.6,w:4+rnd()*2,d:3,h:1.8+rnd()*.5,yaw:a,born:6.2+i*.18})}
 const T=W.tents(tents);const birds=W.birds(10),clouds=W.clouds(50);
 const zz=W.water({size:[3,3],seg:[2,2],pos:[16,H(16,-8)+.15,-8],color:0x3b8aa5});zz.scale.set(1,1,1);
 const cam=W.path([[0,[-160,80,40],[0,4,0]],[2.5,[-40,18,26],[0,4,0]],[4.6,[24,10,22],[0,4,0]],[6,[40,26,-30],[0,4,0]],[8.6,[-90,30,-10],[-20,6,0]],[11.6,[30,20,40],[0,4,0]],[16,[60,46,70],[0,4,0]]]);
 return W.finish({focus:()=>K.clone().add(V(0,5,0)),update(t,ex){W.lookSeq(t,[[0,"noon"],[6,"day",2],[11,"afternoon",3],[16,"dusk",3]]);S.environment=W.env("day");
  const k=ss(t,2.5,5.8),h=11*k;body.scale.set(1,h+.001,1);band.position.y=1+h*.72;band.visible=k>.9;band.scale.set(1,ss(t,5.6,6.2)+.001,1);
  let ci=0;for(let lv=0;lv<5;lv++)for(let s=0;s<28;s++){const side=s/7|0,u=(s%7)/6-.5,x=side<2?u*12:(side===2?6.4:-6.4),z=side<2?(side?5.4:-5.4):u*10,yy=K.y+1+lv*.8+.4,vis=ss(t,.6+lv*.3+s*.01,1+lv*.3+s*.01)*(1-ss(t,2.6,3.2));W.put(courses,ci++,x,yy,z,vis+.001,vis+.001,vis+.001,0,side<2?0:Math.PI/2)}courses.instanceMatrix.needsUpdate=true;
  ib.set(ss(t,1.8,2.6),-8,K.y+7,9);is.set(ss(t,2,2.8),9,K.y+5.5,9);const lp=ss(t,8.6,11.2);lut.set(ss(t,8.4,9),lerp(-140,-14,lp),K.y+6+(1-lp)*8,lerp(-30,6,lp));
  tents.forEach((tt,i)=>T.set(i,ss(t,tt.born,tt.born+.6)));T.done();
  for(let i=0;i<24;i++){const[a,r,f]=fd[i],x=Math.cos(a+t*.05)*r*1.3,z=Math.sin(a+t*.05)*r;fam.set(i,x,H(x,z),z,-a,Math.sin(t+f)*.4,1,ss(t,11.6+f*1.5,12.2+f*1.5))}fam.done();
  birds.set(t,6,12,V(-30,26,0),V(80,10,10));clouds.set(.3,0);if(!ex)cam(t);
  if(!ex){api.sbed("wind",.1);api.sloop("st","stone",t>.6&&t<5.8,null,.5);if(api.XC(2))api.cue("bell",null);if(api.XC(9))api.cue("bell",null);api.sbed("pad",.14);api.sloop("bird","bird",t>6&&t<12,null,1)}}})}
