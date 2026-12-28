// Shared 3D core for the prophets timeline scenes (Three.js).
import * as THREE from "../vendor/three.min.js";
export {THREE};
export const cl=x=>x<0?0:x>1?1:x, ss=(t,a,b)=>{const x=cl((t-a)/(b-a));return x*x*(3-2*x)}, lerp=(a,b,k)=>a+(b-a)*k, sm=(a,b,x)=>ss(x,a,b);
let _s=1;export const seed=v=>{_s=v};export const rnd=()=>{_s=(_s*16807)%2147483647;return _s/2147483647};
export function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
export function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return lerp(lerp(a,b,u),lerp(c,d,u),v)*2-1}
export function fbm(x,y,o=5){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*vn(x*f,y*f);f*=2.03;a*=.5}return s}
export function rdg(x,y,o=5){let s=0,a=.5,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(vn(x*f,y*f));n*=n;s+=a*n*w;w=Math.min(1,n*2);f*=2.07;a*=.5}return s}
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// ---------- single renderer per canvas
let RR=null;
function renderer(canvas){if(RR&&RR.domElement===canvas)return RR;
 RR=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
 const coarse=matchMedia("(pointer:coarse)").matches;RR.setPixelRatio(Math.min(window.devicePixelRatio||1,coarse?1.25:1.75));RR._coarse=coarse;RR.toneMapping=THREE.ACESFilmicToneMapping;RR.outputColorSpace=THREE.SRGBColorSpace;
 RR.shadowMap.enabled=true;RR.shadowMap.type=THREE.PCFShadowMap;return RR}

// ---------- looks (lighting presets)
export const LOOKS={
 day:{top:0x6fa3c8,hor:0xe7dfc8,sun:[-.55,.62,.45],scol:0xfff0d6,si:2.7,hsky:0xdfe9f0,hgnd:0x6b5a40,hi:1.05,fog:0xd6dcd6,fd:.0032,exp:1,sunA:1},
 morning:{top:0x7fb1d6,hor:0xf1e2c4,sun:[.8,.35,.3],scol:0xffe2b0,si:2.4,hsky:0xe6eef2,hgnd:0x6b5a40,hi:1,fog:0xe3e0d0,fd:.003,exp:1,sunA:1},
 noon:{top:0x5f98c8,hor:0xece3cc,sun:[-.2,.9,.3],scol:0xfff6e6,si:2.9,hsky:0xe8eef2,hgnd:0x7a6448,hi:1.05,fog:0xe0ddd2,fd:.0028,exp:.98,sunA:.9},
 afternoon:{top:0x6896c0,hor:0xf0d9b0,sun:[-.75,.38,.3],scol:0xffd9a0,si:2.6,hsky:0xf0e4cc,hgnd:0x6a5640,hi:1,fog:0xe6d8bc,fd:.003,exp:1,sunA:1.1},
 dusk:{top:0x3f5a86,hor:0xf09a5c,sun:[-.95,.1,.2],scol:0xff9a55,si:2.2,hsky:0xe7b48c,hgnd:0x4a3a2e,hi:.8,fog:0xd8946a,fd:.0035,exp:1.1,sunA:1.4},
 night:{top:0x070c1a,hor:0x1d2840,sun:[.3,.7,-.4],scol:0x9fb6ff,si:.55,hsky:0x3a4a70,hgnd:0x14141a,hi:.45,fog:0x141c2e,fd:.004,exp:1.25,sunA:.25},
 storm:{top:0x323a45,hor:0x5f6770,sun:[-.55,.62,.45],scol:0x9aa6b4,si:.35,hsky:0x8f9aa8,hgnd:0x3a3a36,hi:.75,fog:0x59616a,fd:.0105,exp:1.05,sunA:0},
 sand:{top:0x8a6a48,hor:0xc99a62,sun:[-.5,.5,.4],scol:0xd9a46a,si:.9,hsky:0xd8a878,hgnd:0x6a4a2a,hi:.9,fog:0xb98a56,fd:.016,exp:1.05,sunA:.15},
 after:{top:0x5f8fbf,hor:0xf3d5a6,sun:[.85,.2,.12],scol:0xffc98a,si:2.9,hsky:0xf4dfc0,hgnd:0x6a5440,hi:1,fog:0xe9d2ae,fd:.0028,exp:1.05,sunA:1.25},
 blood:{top:0x3b1d18,hor:0xb4502a,sun:[-.6,.3,.3],scol:0xff7a40,si:1.4,hsky:0xc8603a,hgnd:0x3a2018,hi:.7,fog:0x8a3a22,fd:.007,exp:1.1,sunA:.6}};
export const TOD=[["الصباح","morning"],["الظهر","day"],["العصر","afternoon"],["الغروب","dusk"],["الليل","night"]];

// ---------- textures
function canvasTex(w,h,draw,srgb=true){const cv=document.createElement("canvas");cv.width=w;cv.height=h;draw(cv.getContext("2d"),w,h);const t=new THREE.CanvasTexture(cv);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
let _glow,_cloud,_wood,_mud;
export const glowTex=()=>_glow||(_glow=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,"rgba(255,251,230,1)");gr.addColorStop(.25,"rgba(255,233,160,.85)");gr.addColorStop(1,"rgba(255,215,106,0)");g.fillStyle=gr;g.fillRect(0,0,128,128)}));
const cloudTex=()=>_cloud||(_cloud=canvasTex(256,256,(g)=>{for(let i=0;i<30;i++){const a=Math.random()*6.28,d=Math.random()*46,x=128+Math.cos(a)*d*1.3,y=136+Math.sin(a)*d*.6,r=26+Math.random()*30,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(255,255,255,.5)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,256,256)}}));
export const woodTex=()=>_wood||(_wood=(()=>{const t=canvasTex(256,256,(g)=>{g.fillStyle="#7a5432";g.fillRect(0,0,256,256);for(let y=0;y<256;y+=16){g.fillStyle=`hsl(28,${35+Math.random()*12}%,${24+Math.random()*10}%)`;g.fillRect(0,y,256,14);g.fillStyle="rgba(0,0,0,.35)";g.fillRect(0,y+14,256,2);for(let k=0;k<6;k++){g.fillStyle="rgba(0,0,0,.18)";g.fillRect(Math.random()*256,y+2,1.5,10)}}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t})());
export const mudTex=()=>_mud||(_mud=(()=>{const t=canvasTex(128,128,(g)=>{g.fillStyle="#bfa07a";g.fillRect(0,0,128,128);for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()>.5?80:255},${Math.random()>.5?60:240},40,${Math.random()*.08})`;g.fillRect(Math.random()*128,Math.random()*128,2+Math.random()*3,1+Math.random()*2)}
  g.strokeStyle="rgba(60,40,20,.12)";for(let y=8;y<128;y+=12){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})());

// ---------- the world
export function world(canvas,api,opts={}){
 const R=renderer(canvas),S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,2,.5,1600);S.fog=new THREE.FogExp2(0xd6dcd6,.0032);
 const W={THREE,R,S,cam,api,U:{t:{value:0},amp:{value:.25},wet:{value:0},green:{value:0},wl:{value:0}},upd:[],disposeList:[]};
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),v3=new THREE.Vector3(),sc=new THREE.Vector3(),eu=new THREE.Euler(),c=new THREE.Color();W.tmp={m4,q,v3,sc,eu,c};
 // sky
 const SKY={top:new THREE.Color(),hor:new THREE.Color(),sunDir:new THREE.Vector3(),sunCol:new THREE.Color(),sunA:{value:1}};W.SKY=SKY;
 const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:SKY.top},hor:{value:SKY.hor},sunDir:{value:SKY.sunDir},sunCol:{value:SKY.sunCol},sunA:SKY.sunA},
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform vec3 top,hor,sunDir,sunCol;uniform float sunA;varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);float h=max(d.y,0.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(d,normalize(sunDir)),0.);
   c+=sunCol*(pow(s,900.)*4.+pow(s,10.)*.45+pow(s,3.)*.12)*sunA;c=mix(c,hor*.85,smoothstep(0.,-.25,d.y));gl_FragColor=vec4(c,1.);}`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1200,32,16),skyMat);S.add(sky);W.sky=sky;
 const hemi=new THREE.HemisphereLight(0xdfe9f0,0x6b5a40,1.1),sun=new THREE.DirectionalLight(0xfff0d6,2.6);sun.castShadow=true;sun.shadow.mapSize.set(R._coarse?1024:2048,R._coarse?1024:2048);
 Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;S.add(hemi,sun,sun.target);W.sun=sun;W.hemi=hemi;
 const flashL=new THREE.PointLight(0xdfeeff,0,0,1.1);S.add(flashL);W.flashL=flashL;
 // env maps per look (cached)
 const pm=new THREE.PMREMGenerator(R),envC={};
 W.env=name=>{if(envC[name])return envC[name];const L=LOOKS[name];SKY.top.set(L.top);SKY.hor.set(L.hor);SKY.sunDir.set(...L.sun).normalize();SKY.sunCol.set(L.scol);SKY.sunA.value=L.sunA;const es=new THREE.Scene();es.add(new THREE.Mesh(sky.geometry,skyMat));return envC[name]=pm.fromScene(es,.02).texture};
 const tA=new THREE.Color(),tB=new THREE.Color(),sv=new THREE.Vector3(),sv2=new THREE.Vector3();
 W.look=(a,b,k=0)=>{a=LOOKS[a]||a;b=LOOKS[b]||b;const mc=(x,y,o)=>o.copy(tA.set(x)).lerp(tB.set(y),k);
  mc(a.top,b.top,SKY.top);mc(a.hor,b.hor,SKY.hor);mc(a.scol,b.scol,SKY.sunCol);SKY.sunDir.copy(sv.set(...a.sun).normalize().lerp(sv2.set(...b.sun).normalize(),k)).normalize();SKY.sunA.value=lerp(a.sunA,b.sunA,k);
  mc(a.scol,b.scol,sun.color);sun.intensity=lerp(a.si,b.si,k);mc(a.hsky,b.hsky,hemi.color);mc(a.hgnd,b.hgnd,hemi.groundColor);hemi.intensity=lerp(a.hi,b.hi,k);
  mc(a.fog,b.fog,S.fog.color);S.fog.density=lerp(a.fd,b.fd,k);R.toneMappingExposure=lerp(a.exp,b.exp,k)};
 // sequence of looks: [[t,"name"],...] → blends
 W.lookSeq=(t,seq)=>{let i=0;while(i<seq.length-1&&t>seq[i+1][0])i++;if(i>=seq.length-1){W.look(seq[i][1],seq[i][1],0);return seq[i][1]}
  const[a,an]=seq[i],[b,bn]=seq[i+1],dur=seq[i+1][2]||1.6;const k=ss(t,b-dur,b);W.look(an,bn,k);return k>.5?bn:an};

 // ---------- terrain
 W.terrain=(H,colorFn,b={x0:-200,x1:200,z0:-170,z1:170,nx:260,nz:220})=>{const g=new THREE.PlaneGeometry(b.x1-b.x0,b.z1-b.z0,b.nx,b.nz);g.rotateX(-Math.PI/2);g.translate((b.x0+b.x1)/2,0,(b.z0+b.z1)/2);
  const P=g.attributes.position,cols=new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),y=H(x,z);P.setY(i,y);const sl=Math.hypot(H(x+1.5,z)-H(x-1.5,z),H(x,z+1.5)-H(x,z-1.5))/3,n=fbm(x*.08,z*.08,3)*.5+.5;
   colorFn(c,x,y,z,sl,n);c.multiplyScalar(.92+.16*hash(x*3.1,z*2.7));cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b}
  g.setAttribute("color",new THREE.BufferAttribute(cols,3));g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0});
  mat.onBeforeCompile=sh=>{sh.uniforms.uWet=W.U.wet;sh.uniforms.uGreen=W.U.green;sh.uniforms.uWL=W.U.wl;
   sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWP;").replace("#include <worldpos_vertex>","#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;");
   sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWP;uniform float uWet,uGreen,uWL;").replace("#include <color_fragment>",`#include <color_fragment>
    float under=smoothstep(uWL+.4,uWL-1.5,vWP.y);diffuseColor.rgb*=1.-.32*uWet*under;float g=uGreen*smoothstep(uWL,uWL-25.,vWP.y)*(.55+.45*sin(vWP.x*.31+sin(vWP.z*.27)*2.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.48,.2),clamp(g,0.,1.)*.55);`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,uWet*smoothstep(uWL+.4,uWL-1.5,vWP.y));")};
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;S.add(m);W.H=H;return m};

 // ---------- water (shader-displaced plane)
 W.water=(o={})=>{const sz=o.size||[700,600],g=new THREE.PlaneGeometry(sz[0],sz[1],o.seg?.[0]||200,o.seg?.[1]||160);
  const mat=new THREE.MeshStandardMaterial({color:o.color??0x2b6886,roughness:.14,metalness:.05,transparent:true,opacity:o.opacity??.94,envMapIntensity:2});
  mat.onBeforeCompile=sh=>{sh.uniforms.uT=W.U.t;sh.uniforms.uA=W.U.amp;
   const WV=`uniform float uT,uA;varying float vH;vec3 wv(vec2 p){vec4 A=vec4(.9,.6,.36,.2)*uA;vec4 K=vec4(.06,.11,.23,.47);vec4 Sp=vec4(1.1,1.6,2.3,3.4);
    vec2 D0=normalize(vec2(1.,.3)),D1=normalize(vec2(.7,-.6)),D2=normalize(vec2(-.2,1.)),D3=normalize(vec2(.9,.9));
    float p0=dot(D0,p)*K.x+uT*Sp.x,p1=dot(D1,p)*K.y+uT*Sp.y,p2=dot(D2,p)*K.z+uT*Sp.z,p3=dot(D3,p)*K.w+uT*Sp.w;
    float h=A.x*sin(p0)+A.y*sin(p1)+A.z*sin(p2)+A.w*sin(p3);
    float dx=A.x*K.x*D0.x*cos(p0)+A.y*K.y*D1.x*cos(p1)+A.z*K.z*D2.x*cos(p2)+A.w*K.w*D3.x*cos(p3);
    float dy=A.x*K.x*D0.y*cos(p0)+A.y*K.y*D1.y*cos(p1)+A.z*K.z*D2.y*cos(p2)+A.w*K.w*D3.y*cos(p3);return vec3(h,dx,dy);}`;
   sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+WV).replace("#include <beginnormal_vertex>","vec3 WV=wv(position.xy);vec3 objectNormal=normalize(vec3(-WV.y,-WV.z,1.));vH=WV.x;").replace("#include <begin_vertex>","vec3 transformed=vec3(position.xy,WV.x);");
   sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uA;varying float vH;").replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,.94),smoothstep(.55,1.35,vH)*clamp(uA,0.,1.)*.85);")};
  const m=new THREE.Mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.set(...(o.pos||[0,0,0]));m.receiveShadow=true;S.add(m);return m};

 // ---------- clouds
 W.clouds=(n=120,b=[-300,300,-250,250],y=[58,86])=>{const mat=new THREE.SpriteMaterial({map:cloudTex(),color:0xffffff,transparent:true,opacity:.4,depthWrite:false});const list=[];seed(21);
  for(let i=0;i<n;i++){const s=new THREE.Sprite(mat);s.position.set(lerp(b[0],b[1],rnd()),lerp(y[0],y[1],rnd()),lerp(b[2],b[3],rnd()));const k=50+rnd()*70;s.scale.set(k,k*.55,1);s.userData.v=rnd();S.add(s);list.push(s)}
  return{mat,set(op,storm){mat.opacity=op;mat.color.lerpColors(tA.set(0xffffff),tB.set(0x4a515b),storm);list.forEach(s=>{s.position.x+=.02+.04*s.userData.v})}}};
 // ---------- rain (follows camera)
 W.rain=(N=2600)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(N*6),r0=new Float32Array(N*3);seed(5);for(let i=0;i<N;i++){r0[i*3]=(rnd()-.5)*90;r0[i*3+1]=rnd()*60;r0[i*3+2]=(rnd()-.5)*90}
  g.setAttribute("position",new THREE.BufferAttribute(p,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xc6d7e2,transparent:true,opacity:0,depthWrite:false}));m.frustumCulled=false;S.add(m);
  return{m,set(t,op,col){m.material.opacity=op;if(col!=null)m.material.color.set(col);if(op<=0)return;for(let i=0;i<N;i++){const y=((r0[i*3+1]-t*38)%60+60)%60,x=r0[i*3]+cam.position.x-y*.18,z=r0[i*3+2]+cam.position.z,yy=y+cam.position.y-28;
   p[i*6]=x;p[i*6+1]=yy;p[i*6+2]=z;p[i*6+3]=x+.25;p[i*6+4]=yy+1.5;p[i*6+5]=z}g.attributes.position.needsUpdate=true}}};
 // ---------- fire rain (stones of baked clay): glowing streaks
 W.fireRain=(N=700)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(N*6),r0=new Float32Array(N*3);seed(55);for(let i=0;i<N;i++){r0[i*3]=(rnd()-.5)*140;r0[i*3+1]=rnd()*80;r0[i*3+2]=(rnd()-.5)*140}
  g.setAttribute("position",new THREE.BufferAttribute(p,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xffa45a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));m.frustumCulled=false;S.add(m);
  return{m,set(t,op,center){m.material.opacity=op;if(op<=0)return;for(let i=0;i<N;i++){const y=((r0[i*3+1]-t*48)%80+80)%80,x=r0[i*3]+center.x-y*.5,z=r0[i*3+2]+center.z,yy=y+center.y-6;p[i*6]=x;p[i*6+1]=yy;p[i*6+2]=z;p[i*6+3]=x+1.4;p[i*6+4]=yy+3.2;p[i*6+5]=z}g.attributes.position.needsUpdate=true}}};
 // ---------- dust / sandstorm particles (follow camera)
 W.dust=(N=2200,col=0xe8c48e)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(N*3),r0=new Float32Array(N*3);seed(9);for(let i=0;i<N;i++){r0[i*3]=(rnd()-.5)*120;r0[i*3+1]=rnd()*40;r0[i*3+2]=(rnd()-.5)*120}
  g.setAttribute("position",new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:col,size:.9,map:glowTex(),transparent:true,opacity:0,depthWrite:false}));m.frustumCulled=false;S.add(m);
  return{m,set(t,op,speed=40){m.material.opacity=op;if(op<=0)return;for(let i=0;i<N;i++){const x=((r0[i*3]+t*speed*(.7+.3*hash(i,1)))%120+180)%120-60;p[i*3]=x+cam.position.x;p[i*3+1]=r0[i*3+1]+cam.position.y-22+Math.sin(t*3+i)*.4;p[i*3+2]=r0[i*3+2]+cam.position.z}g.attributes.position.needsUpdate=true}}};
 // ---------- stars
 W.stars=(N=1500)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(N*3);seed(77);for(let i=0;i<N;i++){const th=rnd()*6.28,ph=Math.asin(.05+rnd()*.95),r=1000;p[i*3]=r*Math.cos(ph)*Math.cos(th);p[i*3+1]=r*Math.sin(ph);p[i*3+2]=r*Math.cos(ph)*Math.sin(th)}
  g.setAttribute("position",new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));m.frustumCulled=false;S.add(m);
  return{m,set(op){m.material.opacity=op;m.position.copy(cam.position)}}};
 // ---------- lightning bolts
 W.bolts=(defs)=>defs.map(([tb,pos],j)=>{seed(101+j*37);const pts=[];let p=V(0,80,0);pts.push(p.clone());while(p.y>4){p=p.clone().add(V((rnd()-.5)*9,-(5+rnd()*6),(rnd()-.5)*9));pts.push(p)}
  const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0xeaf4ff,fog:false,toneMapped:false,transparent:true});g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.32,4,false),mat));
  for(let b=0;b<3;b++){const i0=2+Math.floor(rnd()*(pts.length-4));let q2=pts[i0].clone();const bp=[q2.clone()];for(let k=0;k<4;k++){q2=q2.clone().add(V((rnd()-.4)*7,-(3+rnd()*4),(rnd()-.5)*7));bp.push(q2)}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp),20,.16,3,false),mat))}
  g.visible=false;g.position.set(...pos);S.add(g);return{g,tb,mat}});
 W.boltsSet=(bolts,t,ex)=>{let fl=0;bolts.forEach(b=>{const v=ex?0:ss(t,b.tb,b.tb+.03)*(1-ss(t,b.tb+.1,b.tb+.38));b.g.visible=v>.02;b.mat.opacity=v;if(v>fl){fl=v;flashL.position.copy(b.g.position).add(v3.set(0,60,0))}});const fk=api.reduce?.25:1;flashL.intensity=fl*9000*fk;hemi.intensity+=fl*2.2*fk;return fl};
 // ---------- birds
 W.birds=(n=9,col=0x2b2621)=>{const bm=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}),list=[];for(let i=0;i<n;i++){const g=new THREE.Group();[1,-1].forEach(s=>{const wg=new THREE.BufferGeometry();wg.setAttribute("position",new THREE.BufferAttribute(new Float32Array([0,0,0,s*1.1,0,.35,s*1.1,0,-.25]),3));const w=new THREE.Mesh(wg,bm);w.userData.s=s;g.add(w)});g.visible=false;S.add(g);list.push(g)}
  return{list,set(t,k0,k1,from,dir){list.forEach((b,i)=>{const kk=ss(t,k0+i*.12,k1);b.visible=kk>0&&kk<1;if(!b.visible)return;b.position.set(from.x+kk*dir.x*(1+i*.1),from.y+kk*dir.y*(1+i*.08)+Math.sin(i*2)*2,from.z+(i-n/2)*2.2*kk+kk*dir.z);b.lookAt(b.position.x+dir.x,b.position.y+dir.y*.1,b.position.z+dir.z);b.children.forEach(w=>w.rotation.z=w.userData.s*Math.sin(t*14+i)*.6)})}}};
 // ---------- light orb (marks a prophet: no figure)
 W.orb=(size=7,col=0xffd98a)=>{const g=new THREE.Group(),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));sp.scale.set(size,size,1);const L=new THREE.PointLight(col,40,40,1.4);g.add(sp,L);S.add(g);
  return{g,set(op,x,y,z){sp.material.opacity=op;L.intensity=40*op;g.visible=op>.01;if(x!=null)g.position.set(x,y,z)}}};
 // ---------- instanced helper
 W.inst=(geo,mat,n,{shadow=true}={})=>{const m=new THREE.InstancedMesh(geo,mat,Math.max(1,n));m.castShadow=m.receiveShadow=shadow;m.count=n;S.add(m);return m};
 W.put=(m,i,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{m4.compose(v3.set(x,y,z),q.setFromEuler(eu.set(rx,ry,rz)),sc.set(sx,sy,sz));m.setMatrixAt(i,m4)};
 // mud houses: list of {x,z,w,d,h,yaw} → {set(i,k) collapse 0..1, done()}
 const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);W.box=box;
 W.houses=(list,o={})=>{const H=W.H;const walls=W.inst(box,new THREE.MeshStandardMaterial({map:mudTex(),roughness:.95}),list.length),roofs=W.inst(box,new THREE.MeshStandardMaterial({color:o.roof??0x7d5f42,roughness:1}),list.length),doors=W.inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x2a1d12}),list.length,{shadow:false});
  const lit=o.lit?W.inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffc870,toneMapped:false}),list.length,{shadow:false}):null;
  list.forEach((h,i)=>{h.y=h.y??H(h.x,h.z)-.2;walls.setColorAt(i,c.setHSL(.08+hash(i,5)*.025,.32+hash(i,6)*.12,(o.light??.62)+hash(i,7)*.1))});
  const api2={walls,roofs,doors,set(i,k=0,vis=1){const h=list[i];const hh=h.h*(1-k*.85)*vis+.001,yy=h.y-k*.6;q.setFromEuler(eu.set(k*.25*hash(i,9),h.yaw||0,k*.2*hash(i,4)));
   m4.compose(v3.set(h.x,yy,h.z),q,sc.set(h.w*(vis>0?1:.001),hh,h.d));walls.setMatrixAt(i,m4);m4.compose(v3.set(h.x,yy+hh,h.z),q,sc.set((h.w+.25)*(vis>0?1:.001),.22*vis+.001,h.d+.25));roofs.setMatrixAt(i,m4);
   const dv=new THREE.Vector3(0,0,h.d/2+.02).applyQuaternion(q);m4.compose(v3.set(h.x+dv.x,yy+.55*(1-k),h.z+dv.z),q,sc.set(.7*vis+.001,1.1*(1-k*.9)*vis+.001,.05));doors.setMatrixAt(i,m4);
   if(lit){const wv=new THREE.Vector3(h.w*.25,0,h.d/2+.03).applyQuaternion(q);m4.compose(v3.set(h.x+wv.x,yy+hh*.62,h.z+wv.z),q,sc.set(.5*vis+.001,.45*vis+.001,.04));lit.setMatrixAt(i,m4)}},
   litOp(v){if(lit){lit.visible=v>.02;lit.material.color.setRGB(1*v,.78*v,.44*v)}},
   done(){walls.instanceMatrix.needsUpdate=roofs.instanceMatrix.needsUpdate=doors.instanceMatrix.needsUpdate=true;if(lit)lit.instanceMatrix.needsUpdate=true}};
  list.forEach((h,i)=>api2.set(i));api2.done();return api2};
 // bedouin tents (black goat hair): list {x,z,w,d,h,yaw}
 W.tents=(list)=>{const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(-.42,.75);sh.lineTo(-.15,1);sh.lineTo(.15,1);sh.lineTo(.42,.75);sh.lineTo(.5,0);sh.lineTo(-.5,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);const m=W.inst(g,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),list.length),poles=W.inst(new THREE.CylinderGeometry(.05,.05,1,4).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x5b4630}),list.length*2);
  list.forEach((t,i)=>m.setColorAt(i,c.setHSL(.06,.15,.1+hash(i,4)*.06)));
  const api2={set(i,vis=1){const t=list[i],y=W.H(t.x,t.z)-.05;W.put(m,i,t.x,y,t.z,t.d*vis+.001,t.h*vis+.001,t.w*vis+.001,0,t.yaw||0);
   for(let k=0;k<2;k++){const dv=new THREE.Vector3((k?1:-1)*t.w*.55,0,t.d*.55).applyAxisAngle(new THREE.Vector3(0,1,0),t.yaw||0);W.put(poles,i*2+k,t.x+dv.x,y,t.z+dv.z,vis+.001,t.h*.8*vis+.001,vis+.001)}},
   done(){m.instanceMatrix.needsUpdate=poles.instanceMatrix.needsUpdate=true}};list.forEach((_,i)=>api2.set(i));api2.done();return api2};
 // palms
 const crownG=(()=>{const pos=[],col=[],N=10,SEG=7;for(let f=0;f<N;f++){const a=f/N*Math.PI*2+(f%2)*.2,up=f%3===0?.35:0,ca=Math.cos(a),sa=Math.sin(a),sh=.85+.3*((f*7)%5)/5;
  for(let k=0;k<SEG;k++){const P=(u)=>[u,(up+.15)*u*1.2-u*u*.95];const u0=k/SEG,u1=(k+1)/SEG,[r0,y0]=P(u0),[r1,y1]=P(u1),w0=.26*Math.sin(Math.PI*Math.min(1,u0*1.1+.08)),w1=.26*Math.sin(Math.PI*Math.min(1,u1*1.1+.08));
   const qq=(r,y,w)=>[ca*r-sa*w,y,sa*r+ca*w];const A=qq(r0,y0,-w0),B=qq(r0,y0,w0),C2=qq(r1,y1,-w1),D=qq(r1,y1,w1);pos.push(...A,...B,...C2,...B,...D,...C2);for(let v=0;v<6;v++)col.push(.75*sh,.95*sh,.62*sh)}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g})();
 W.palms=(list)=>{const tr=W.inst(new THREE.CylinderGeometry(.16,.26,1,6).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x6b4a2b,roughness:1}),list.length),cr=W.inst(crownG,new THREE.MeshStandardMaterial({color:0x4a7a32,roughness:.85,side:THREE.DoubleSide,vertexColors:true}),list.length);
  const api2={set(i,k=0,vis=1){const[x,z,ht,yaw,lean]=list[i],y=W.H(x,z)-.1,tilt=lean+k*1.1;q.setFromEuler(eu.set(tilt,yaw,0));m4.compose(v3.set(x,y,z),q,sc.set(vis,ht*(1-k*.3)*vis+.001,vis));tr.setMatrixAt(i,m4);
   const top=new THREE.Vector3(0,ht*(1-k*.3)*vis,0).applyQuaternion(q).add(v3.set(x,y,z));m4.compose(top,q.setFromEuler(eu.set(tilt*.7,yaw,0)),sc.set(3.4*(1-k*.6)*vis+.001,3.4*(1-k*.5)*vis+.001,3.4*(1-k*.6)*vis+.001));cr.setMatrixAt(i,m4)},
   done(){tr.instanceMatrix.needsUpdate=cr.instanceMatrix.needsUpdate=true}};list.forEach((_,i)=>api2.set(i));api2.done();return api2};
 W.acacias=(list)=>{const t=W.inst(new THREE.CylinderGeometry(.12,.18,1,5).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x5b4630,roughness:1}),list.length),cr=W.inst(new THREE.SphereGeometry(1,8,5),new THREE.MeshLambertMaterial({color:0x6f7f45,flatShading:true}),list.length);
  list.forEach(([x,z,k,a],i)=>{const y=W.H(x,z)-.1;W.put(t,i,x,y,z,k,2.4*k,k,0,a);W.put(cr,i,x,y+2.5*k,z,2.6*k,.6*k,2.2*k,0,a)});t.instanceMatrix.needsUpdate=cr.instanceMatrix.needsUpdate=true;return{t,cr}};
 W.rocks=(list,col=0x8f6e4e)=>{const m=W.inst(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:col,roughness:1,flatShading:true}),list.length);
  list.forEach(([x,z,k,a],i)=>{W.put(m,i,x,W.H(x,z)+k*.2,z,k*1.3,k*.7,k,a,a*2,a*.5);m.setColorAt(i,c.setHSL(.07,.3,.32+hash(i,1)*.12))});m.instanceMatrix.needsUpdate=true;return m};
 // people: simple robed figures (body cone + head), instanced; no faces
 const bodyG=new THREE.ConeGeometry(.34,1.35,7).translate(0,.675,0),headG=new THREE.SphereGeometry(.17,8,6).translate(0,1.5,0);
 W.people=(n,cols=[0x6b5540,0x8a6a48,0x4e4436,0xa07c55,0x5a4a3a])=>{const b=W.inst(bodyG,new THREE.MeshStandardMaterial({roughness:1}),n),h=W.inst(headG,new THREE.MeshStandardMaterial({color:0x3a2e24,roughness:1}),n);
  for(let i=0;i<n;i++)b.setColorAt(i,c.set(cols[i%cols.length]).multiplyScalar(.85+.3*hash(i,3)));
  return{n,set(i,x,y,z,yaw=0,walk=0,s=1,vis=1){const bob=Math.abs(Math.sin(walk))*.08;W.put(b,i,x,y+bob,z,s*vis+.001,s*vis+.001,s*vis+.001,0,yaw,Math.sin(walk)*.05);W.put(h,i,x,y+bob,z,s*vis+.001,s*vis+.001,s*vis+.001,0,yaw)},
   done(){b.instanceMatrix.needsUpdate=h.instanceMatrix.needsUpdate=true}}};
 // camels (stylized, animals are fine)
 W.camels=(n,col=0x9a7448)=>{const g=new THREE.Group(),parts=[],mat=new THREE.MeshStandardMaterial({color:col,roughness:1});
  const body=new THREE.SphereGeometry(1,10,8).scale(1.5,.75,.6),hump=new THREE.SphereGeometry(.55,8,6),neck=new THREE.CylinderGeometry(.18,.26,1.5,6),head=new THREE.BoxGeometry(.7,.3,.3),leg=new THREE.CylinderGeometry(.09,.07,1.9,5);
  const mk=()=>{const c2=new THREE.Group();const add=(geo,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;c2.add(m);return m};
   add(body,0,2.3,0);add(hump,0,3.05,0);add(neck,1.55,3.1,0,-.6);add(head,2.15,3.75,0);const legs=[[.9,.25],[.9,-.25],[-.9,.25],[-.9,-.25]].map(([x,z])=>{const l=add(leg,x,1.0,z);return l});c2.userData.legs=legs;return c2};
  for(let i=0;i<n;i++){const c2=mk();S.add(c2);parts.push(c2)}
  return{list:parts,set(i,x,y,z,yaw,walk,vis=1){const c2=parts[i];c2.visible=vis>.01;c2.position.set(x,y,z);c2.rotation.y=yaw;c2.userData.legs.forEach((l,k)=>{l.rotation.z=Math.sin(walk+(k%2?Math.PI:0)+(k>1?.6:0))*.35})}}};

 // ---------- camera path
 W.path=(keys)=>{const K=keys.map(([t,p,g])=>[t,p.isVector3?p:V(...p),g.isVector3?g:V(...g)]);const cP=new THREE.CatmullRomCurve3(K.map(k=>k[1]),false,"centripetal"),cT=new THREE.CatmullRomCurve3(K.map(k=>k[2]),false,"centripetal");
  const uAt=t=>{if(t<=K[0][0])return 0;for(let i=0;i<K.length-1;i++){const a=K[i][0],b=K[i+1][0];if(t<=b){const f=(t-a)/(b-a);return(i+f*f*(3-2*f)*.35+f*.65)/(K.length-1)}}return 1};
  const tg=new THREE.Vector3();return(t,shake=0)=>{const u=uAt(t);cP.getPoint(u,cam.position);cT.getPoint(u,tg);if(!api.reduce){cam.position.x+=Math.sin(t*61)*.35*shake;cam.position.y+=Math.sin(t*47)*.25*shake}cam.lookAt(tg);return tg}};

 // ---------- runtime: explore, still, resize
 const EXP={on:false,tgt:new THREE.Vector3(),r:60,th:0,ph:.35,raf:0,tod:-1};let lastT=0,build=null;
 const dirTmp=new THREE.Vector3();
 function frame(t,ex){W.ex=ex;W.t=t;if(!ex)W.U.t.value=t;S.environmentIntensity=.5;
  build.update(t,ex,EXP.tod>=0?TOD[EXP.tod][1]:null);
  if(ex&&EXP.tod>=0){W.look(TOD[EXP.tod][1],TOD[EXP.tod][1],0);S.environment=W.env(TOD[EXP.tod][1])}
  sky.position.copy(cam.position);cam.getWorldDirection(dirTmp);const foc=cam.position.clone().addScaledVector(dirTmp,55);foc.y=Math.max(0,foc.y);sun.target.position.copy(foc);sun.position.copy(foc).addScaledVector(SKY.sunDir,240);
  R.render(S,cam)}
 function exRender(){cam.position.set(EXP.tgt.x+EXP.r*Math.cos(EXP.ph)*Math.cos(EXP.th),EXP.tgt.y+EXP.r*Math.sin(EXP.ph),EXP.tgt.z+EXP.r*Math.cos(EXP.ph)*Math.sin(EXP.th));cam.lookAt(EXP.tgt);frame(lastT,true)}
 function exLoop(){EXP.raf=0;if(!EXP.on)return;W.U.t.value+=1/60;exRender();EXP.raf=requestAnimationFrame(exLoop)}
 const ptrs=new Map();let pinch0=0;
 const onDown=e=>{if(!EXP.on||!W.active)return;EXP.armed=true;canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a[0]-b[0],a[1]-b[1])}};
 const onMove=e=>{if(!EXP.on||!W.active||!ptrs.has(e.pointerId))return;const pr=ptrs.get(e.pointerId);if(ptrs.size===1){EXP.th+=(e.clientX-pr[0])*.006;EXP.ph=Math.max(.05,Math.min(1.35,EXP.ph+(e.clientY-pr[1])*.004))}
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch0)EXP.r=Math.max(14,Math.min(300,EXP.r*pinch0/d));pinch0=d}};
 const onUp=e=>{ptrs.delete(e.pointerId);pinch0=0};const onWheel=e=>{if(!EXP.on||!W.active||!(EXP.armed||e.ctrlKey))return;e.preventDefault();EXP.r=Math.max(14,Math.min(300,EXP.r*(1+Math.sign(e.deltaY)*.1)))};
 canvas.addEventListener("pointerdown",onDown);canvas.addEventListener("pointermove",onMove);canvas.addEventListener("pointerup",onUp);canvas.addEventListener("pointercancel",onUp);canvas.addEventListener("wheel",onWheel,{passive:false});const onLeave=()=>{EXP.armed=false};canvas.addEventListener("pointerleave",onLeave);
 let _rw=0,_rh=0;function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||(w===_rw&&h===_rh&&R.domElement.width>0&&W._sized))return;_rw=w;_rh=h;W._sized=true;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1.4?52:42;cam.updateProjectionMatrix()}
 W.finish=(b)=>{build=b;W.active=true;W._sized=false;resize();
  return{
   upd(t){if(!W.active){W.active=true;W._sized=false}if(EXP.on)return;lastT=t;resize();frame(t,false)},resize,
   explore(on){EXP.on=on;if(on){EXP.tgt.copy(build.focus?build.focus():V(0,5,0));const d=cam.position.clone().sub(EXP.tgt);EXP.r=Math.min(220,d.length());EXP.ph=Math.asin(Math.max(-1,Math.min(1,d.y/EXP.r)));EXP.th=Math.atan2(d.z,d.x);if(!EXP.raf)EXP.raf=requestAnimationFrame(exLoop)}else{cancelAnimationFrame(EXP.raf);EXP.raf=0;EXP.tod=-1}},
   cycleTod(){EXP.tod=(EXP.tod+1)%TOD.length;return TOD[EXP.tod][0]},
   still(scale=2){const w=canvas.clientWidth,h=canvas.clientHeight,pr=R.getPixelRatio();R.setPixelRatio(pr*scale);R.setSize(w,h,false);if(EXP.on)exRender();else frame(lastT,false);const url=canvas.toDataURL("image/png");R.setPixelRatio(pr);R.setSize(w,h,false);if(EXP.on)exRender();else frame(lastT,false);return url},
   sleep(){EXP.on=false;cancelAnimationFrame(EXP.raf);EXP.raf=0;W.active=false},
   dispose(){this.sleep();canvas.removeEventListener("pointerdown",onDown);canvas.removeEventListener("pointermove",onMove);canvas.removeEventListener("pointerup",onUp);canvas.removeEventListener("pointercancel",onUp);canvas.removeEventListener("wheel",onWheel);
    S.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});Object.values(envC).forEach(t=>t.dispose());pm.dispose();S.traverse(o=>{const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{["map","alphaMap"].forEach(k=>x[k]&&x[k].dispose&&x[k].dispose())})})},
   _dbg:{W}}};
 return W}

// ---------- standard terrain colouring
export const COL={grass:new THREE.Color(0x6e8443),grass2:new THREE.Color(0x8a9454),rock:new THREE.Color(0x8b6a4c),rock2:new THREE.Color(0x6f5640),sand:new THREE.Color(0xd2b27a),sand2:new THREE.Color(0xc39e68),
 st1:new THREE.Color(0xa8714a),st2:new THREE.Color(0xd4a26e),top:new THREE.Color(0xb48c62),dark:new THREE.Color(0x5e4a38),lush:new THREE.Color(0x4f7a32),lush2:new THREE.Color(0x6c9a3e)};
const _c2=new THREE.Color();
export function desertColor(c,x,y,z,sl,n,{green=0,greenY=6}={}){if(sl>.7)c.copy(COL.rock).lerp(COL.rock2,n);else{c.copy(COL.sand).lerp(COL.sand2,n);if(green>0){_c2.copy(COL.grass).lerp(COL.grass2,n);c.lerp(_c2,green*sm(greenY+4,greenY-2,y))}_c2.copy(COL.rock).lerp(COL.rock2,n);c.lerp(_c2,sm(.3,.7,sl))}}
