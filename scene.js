// The hall, the board, and the living pieces. No chess rules in here.
import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {clone} from './vendor/SkeletonUtils.js';
import {EffectComposer} from './vendor/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/postprocessing/OutputPass.js';
import {sfx} from './sound.js';
import {HOUSES,CARDS} from './duel.js';
import {crest,cardArt,SUIT} from './art.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
export const GLYPH={ // 45x45 silhouettes, also used by the page
1:'M22.5 7a5.6 5.6 0 0 1 3.6 9.9c3.4 1.8 5 5 4.1 8.6h-3.4c.4 5 2.6 8.300 6.200 10.500V39H12v-3c3.600-2.200 5.800-5.500 6.200-10.500h-3.400c-.9-3.600.7-6.800 4.100-8.600A5.600 5.600 0 0 1 22.500 7z',
2:'M13 39c-.6-8 3-12 7.500-16.500-3.500.6-5.500 2-8 5L8.500 25c.5-6 3.500-11.500 9-15L17 6l5 2.500C31 9 36 16 36 27v12z',
3:'M22.500 5a3 3 0 0 1 2.200 5c5 3.500 7.300 7.500 7.300 11.500 0 3-1.500 5.500-3.700 7.200L30 34h4v5H11v-5h4l1.700-5.300C14.500 27 13 24.500 13 21.500c0-4 2.300-8 7.300-11.500A3 3 0 0 1 22.500 5zm-1.300 10v3h-3v2.600h3V26h2.600v-5.400h3V18h-3v-3z',
4:'M11 8h5v4h4V8h5v4h4V8h5v10l-4 3v11l4 2v5H11v-5l4-2V21l-4-3z',
5:'M22.500 5.500a2.700 2.700 0 0 1 1.300 5l4 10.500 5.700-8.500a2.600 2.600 0 1 1 2.300.8L33.500 32 34 39H11l.5-7-2.300-18.700a2.600 2.600 0 1 1 2.300-.8l5.700 8.500 4-10.500a2.700 2.700 0 0 1 1.300-5z',
6:'M21 4h3v3h3v3h-3v4c8-1 13 2.500 13 8 0 4-2.500 7-4.500 10v7h-20v-7C10.500 29 8 26 8 22c0-5.500 5-9 13-8v-4h-3V7h3z'};
// The wizards, sculpted and painted for this game (assets/wizards.json). shot: how each one attacks.
const GRAND={1:{s:.93,hit:'Cast',at:.42,shot:'spell'},2:{s:.86,hit:'Lance',at:.5,leap:true},3:{s:.84,hit:'Cast',at:.42,shot:'beam'},4:{s:.84,hit:'Fists',at:.62},5:{s:.86,hit:'Cast',at:.42,shot:'spell'},6:{s:.86,hit:'Cast',at:.42,shot:'zap'}};
for(const k of [1,2,3,4,5,6])GRAND[k+8]={...GRAND[k]};GRAND[7]={s:1};
for(const k in GRAND)Object.assign(GRAND[k],{statue:true,tex:k>8?'thorn':'sun'});
const ALIAS={Walking_A:'Walk',Taunt:'Cheer',Jump_Full_Long:'Jump'};
// paint rows: robe, cloak, skin, beard, gold, wood, leather, cloth, stone, horse, toad, belly, black, hair
const PAINT=(dark,h)=>{const H=h&&HOUSES[h],m=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();return dark?[H?m(H.col,H.deep,.62):'#4f2c7c',H?m('#17121f',H.deep,.25):'#1c1430','#cfa88e','#c9c4d4','#c9973c','#4a2f22','#3b2230',H?m(H.col,'#ff5a7a',.12):'#b0355f','#5b5270','#3a3350','#5d8a3a','#cfd58a','#120c18','#7a1f3a']
  :[H?m(H.col,'#ffffff',.06):'#2f6fb5',H?m('#f3e8d0',H.pale,.18):'#f1e6cc','#f0c3a0','#f4f1ea','#e0a93f','#7a4d2c','#6d3f2a',H?m('#fbf5e6',H.pale,.4):'#fbf5e6','#c9bda6','#f3ece0','#5d8a3a','#cfd58a','#1b1420','#8a4a22']};
const dye=(t,L)=>{const c=t.image,g=c.getContext('2d'),d=g.createImageData(256,16),k=new T.Color();for(let y=0;y<16;y++){k.set(L[Math.min(y,L.length-1)]);for(let x=0;x<256;x++){const f=.12+.95*x/255,i=(y*256+x)*4;for(let j=0;j<3;j++){const v=Math.min(1,k.toArray()[j]*f);d.data[i+j]=255*(v<.0031308?v*12.92:1.055*v**(1/2.4)-.055)}d.data[i+3]=255}}g.putImageData(d,0,0);t.needsUpdate=true};
const dyeTex=L=>{const c=document.createElement('canvas');c.width=256;c.height=16;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.NearestFilter;dye(t,L);return t};
const at=q=>V(((q&7)-3.5)*2,0,(3.5-(q>>4))*2);

export async function createScene(host,progress){
  const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(dpr);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;host.append(R.domElement);
  const S=new T.Scene();S.background=new T.Color(0x21152b);S.fog=new T.Fog(0x21152b,40,95);
  const cam=new T.PerspectiveCamera(36,1,.5,260),ctl=new OrbitControls(cam,R.domElement);
  ctl.enableDamping=true;ctl.enablePan=false;ctl.maxPolarAngle=1.36;ctl.minPolarAngle=.02;ctl.minDistance=10;ctl.target.set(0,.4,0);
  S.add(new T.HemisphereLight(0xb9b2e8,0x4a2c30,1.25));
  const key=new T.DirectionalLight(0xffe2b8,2.5);key.position.set(9,22,12);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:5,far:50});key.shadow.bias=-.0006;key.shadow.normalBias=.03;S.add(key);
  const endL=[1,-1].map(d=>{const l=new T.PointLight(d>0?0x7fb8ff:0xff5fa8,55,17,1.7);l.position.set(0,7.5,d*13.5);S.add(l);return l});
  {const e=new T.Scene(),box=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};box(0x1a1626,1,0,0,0,30,20,30);box(0xffc27a,14,6,9,4,5,.2,5);box(0x7f9cff,5,-14,4,-6,.2,7,5);for(const [x,z] of [[13,9],[13,-9],[-13,9],[-9,-14],[9,-14]])box(0xff9440,16,x,1,z,.7,1.600,.7);const g=new T.PMREMGenerator(R);S.environment=g.fromScene(e,.03).texture;S.environmentIntensity=.3;g.dispose()}
  // glow around flames, runes and spells; dropped first if a device struggles
  const comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})),bloom=new UnrealBloomPass(new T.Vector2(4,4),.34,.5,1.9);comp.addPass(new RenderPass(S,cam));comp.addPass(bloom);comp.addPass(new OutputPass());let glowOn=true;
  const render=()=>glowOn?comp.render():R.render(S,cam);

  // ---- load ---- (each *_model.json is a .glb as base64, so it also loads on shared links)
  const files=['hall'],texN=['dungeon','fx_magic','fx_star','fx_flame','fx_glow'];
  let done=0;const tick=()=>progress(++done/(files.length+texN.length+1));
  const gl={},tx={},GL=new GLTFLoader();
  let ST;await Promise.all([fetch('assets/wizards.json').then(r=>{if(!r.ok)throw Error('wizards '+r.status);return r.json()}).then(j=>{ST=j[0];tick()}),...files.map(async f=>{const r=await fetch(`assets/${f}_model.json`);if(!r.ok)throw Error(f+' '+r.status);const [{glb}]=await r.json();gl[f]=await GL.parseAsync(Uint8Array.from(atob(glb),c=>c.charCodeAt(0)).buffer,'');tick()}),
    ...texN.map(async f=>{const t=await new T.TextureLoader().loadAsync(`assets/${f}.png`);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;tx[f]=t;tick()})]);
  for(const k in tx)if(k.startsWith('fx'))tx[k].flipY=true;
  {const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.8)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);tx.fx_smoke=new T.CanvasTexture(c);tx.fx_glow=tx.fx_smoke}

  tx.sun=dyeTex(PAINT(0));tx.thorn=dyeTex(PAINT(1));

  // ---- hall ----
  const prop={};gl.hall.scene.updateMatrixWorld(true);gl.hall.scene.traverse(o=>{if(o.isMesh){const g=o.geometry.clone().applyMatrix4(o.matrixWorld);for(const k in g.attributes)if(!/^(position|normal|uv)$/.test(k))g.deleteAttribute(k);const n=o.name.replace(/_\d+$/,m=>m);prop[n]=prop[n]?mergeGeometries([prop[n],g]):g}});
  const stone=new T.MeshStandardMaterial({map:tx.dungeon,roughness:.88,color:0x7a6d92});
  const place=(n,x,y,z,ry=0,s=1)=>{if(!prop[n])throw Error('no prop '+n);return prop[n].clone().applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),V(s,s,s)))};
  const hall=new T.Group();hall.position.y=-.75;S.add(hall);const add=(gs,par=hall,m=stone)=>{const k=new T.Mesh(mergeGeometries(gs),m);k.receiveShadow=true;par.add(k);return k};
  const H=18;{const f=[];for(let x=-H+2;x<H;x+=4)for(let z=-H+2;z<H;z+=4)f.push(place('floor_tile_large',x,0,z,(Math.random()*4|0)*Math.PI/2));add(f)}
  const walls=[],flames=[];
  for(let i=0;i<4;i++){const g=new T.Group();g.rotation.y=i*Math.PI/2;hall.add(g);const a=[],good=i==2,evil=i==0;
    for(let k=0;k<9;k++){const x=-16+k*4;a.push(place(k%4==0?'wall':k%4==2?'wall_archedwindow_gated':k==5?'wall_cracked':'wall',x,0,-H),place(k%2?'wall_arched':'wall',x,4,-H))}
    for(const x of [-14,-6,6,14])a.push(place('pillar_decorated',x,0,-H+1),place('pillar',x,4,-H+1));
    const c=evil?'red':good?'blue':null;
    a.push(place(c?'banner_triple_'+c:'banner_patternA_blue',c?0:-2,3.4,-H+.1,0,1.15));if(c)a.push(place('banner_shield_'+c,-10,3.6,-H+.1),place('banner_shield_'+c,10,3.6,-H+.1));else a.push(place('banner_patternB_red',2,3.4,-H+.1,0,1.15));
    for(const x of [-4,4]){a.push(place('torch_mounted',x,2.6,-H+.5));flames.push([g,x,3.500,-H+.95])}
    a.push(place('chest_gold',-12,0,-H+2.2,.2),place('trunk_large_A',10,0,-H+2.2,-.2),place('barrel_large_decorated',12.6,0,-H+2.4),place('barrel_small_stack',-9,0,-H+2.4,.4),place('candle_triple',-7.6,0,-H+2.2));
    add(a,g);walls.push(g)}
  const torches=[[-11,-11],[11,-11],[-11,11],[11,11]].map(([x,z])=>{const l=new T.PointLight(0xff8a3c,150,26,1.9);l.position.set(x,4,z);S.add(l);return l});

  {const iron=new T.MeshStandardMaterial({color:0x2b2630,roughness:.45,metalness:.8}),wax=new T.MeshStandardMaterial({color:0xf3e6c8,roughness:.6,emissive:0xff9a40,emissiveIntensity:.22}),gi=[],gw=[];
   for(const [x,z] of [[-13.6,-7],[13.6,-7],[-13.6,7],[13.6,7],[-9,-13.6],[9,-13.6],[-9,13.6],[9,13.6]]){const c=(g,X,Y,Z,L)=>{g.translate(x+X,Y,z+Z);L.push(g)};c(new T.CylinderGeometry(.07,.1,2.9,8),0,.7,0,gi);c(new T.CylinderGeometry(.18,.62,.22,12),0,-.64,0,gi);c(new T.TorusGeometry(.62,.05,6,24).rotateX(Math.PI/2),0,2.1,0,gi);c(new T.BoxGeometry(1.240,.06,.06),0,2.1,0,gi);c(new T.BoxGeometry(.06,.06,1.240),0,2.1,0,gi);
     for(let k=0;k<5;k++){const a=k*Math.PI/2,o=k<4?.62:0,h=k<4?.42:.7,X=Math.cos(a)*o,Z=Math.sin(a)*o;c(new T.CylinderGeometry(.15,.09,.07,10),X,2.15,Z,gi);c(new T.CylinderGeometry(.085,.095,h,8),X,2.18+h/2,Z,gw);flames.push([S,x+X,2.36+h,z+Z,.42])}}
   for(const [g,m] of [[gi,iron],[gw,wax]]){const k=new T.Mesh(mergeGeometries(g.map(q=>q.index?q.toNonIndexed():q)),m);k.castShadow=true;S.add(k)}}
  const flameMat=new T.SpriteMaterial({map:tx.fx_flame,color:0xffa040,blending:T.AdditiveBlending,depthWrite:false,transparent:true}),glowMat=new T.SpriteMaterial({map:tx.fx_smoke,color:0xff7a28,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  const fl=flames.map(([g,x,y,z,k=1])=>{const s=new T.Sprite(flameMat);s.position.set(x,y,z);const o=new T.Sprite(glowMat);o.position.set(x,y,z);o.scale.setScalar(k<1?1.7:5);g.add(s,o);s.userData.k=k;return s});
  const magic={};{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.translate(512,512);g.strokeStyle='#ffcf7a';g.lineCap='round';
    const circ=(R,w)=>{g.lineWidth=w;g.beginPath();g.arc(0,0,R,0,7);g.stroke()};circ(505,4);circ(497,1.5);circ(436,3);circ(428,1.5);
    for(let i=0;i<44;i++){g.save();g.rotate(i/44*Math.PI*2);g.translate(0,-466);g.lineWidth=3.4;g.beginPath();g.moveTo(0,-19);g.lineTo(0,19);for(let k=0;k<3;k++){const a=rand(-17,8),d=pick([-1,1]);g.moveTo(0,a);g.lineTo(d*12,a+pick([-9,9,0]));if(Math.random()<.4)g.lineTo(0,a+13)}g.stroke();g.restore()}
    for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4+Math.PI/8);g.translate(0,-414);g.lineWidth=2.5;g.beginPath();g.moveTo(0,-13);g.lineTo(9,0);g.lineTo(0,13);g.lineTo(-9,0);g.closePath();g.stroke();g.restore()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const p=new T.Mesh(new T.PlaneGeometry(34,34),new T.MeshBasicMaterial({map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.75}));p.rotation.x=-Math.PI/2;p.position.y=-.67;S.add(p);magic.ring=p;
    const sc=document.createElement('canvas');sc.width=64;sc.height=256;const h=sc.getContext('2d'),im=h.createImageData(64,256);for(let y=0;y<256;y++)for(let x=0;x<64;x++){const e=Math.sin(x/63*Math.PI)**1.6*(1-y/255)**1.3*Math.min(1,y/24);im.data.set([190,205,255,e*105],(y*64+x)*4)}h.putImageData(im,0,0);const st=new T.CanvasTexture(sc),sm=new T.MeshBasicMaterial({map:st,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
    walls.forEach(w=>{for(const x of [-8,8]){const k=new T.Mesh(new T.PlaneGeometry(3,15),sm);k.position.set(x,3.6,-H+5.6);k.rotation.x=-.92;w.add(k)}});
    const n=150,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=rand(-15,15);P[i*3+1]=rand(.5,9);P[i*3+2]=rand(-15,15)}const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(P,3));magic.motes=new T.Points(pg,new T.PointsMaterial({map:tx.fx_glow,color:0xffd9a0,size:.17,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}));S.add(magic.motes)}

  // ---- board ----
  // polished marble, painted once per colour with veins; each square shows a different patch
  const marble=(base,vein,cloud)=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,1024,1024);
    for(let i=0;i<90;i++){const x=rand(0,1024),y=rand(0,1024),R0=rand(60,240),q=g.createRadialGradient(x,y,0,x,y,R0);q.addColorStop(0,cloud);q.addColorStop(1,'transparent');g.globalAlpha=rand(.05,.2);g.fillStyle=q;g.fillRect(0,0,1024,1024)}
    g.strokeStyle=vein;for(let i=0;i<70;i++){let x=rand(-50,1074),y=rand(-50,1074),a=rand(0,6.3);g.globalAlpha=rand(.12,.6);g.lineWidth=rand(.6,3.2);g.beginPath();g.moveTo(x,y);for(let k=0;k<46;k++){a+=rand(-.42,.42);x+=Math.cos(a)*13;y+=Math.sin(a)*13;g.lineTo(x,y)}g.stroke()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
  for(const [d,t] of [[0,marble('#3a2450','#b98ad8','#6d4a90')],[1,marble('#e9dcc3','#9a7f5c','#fff6e2')]]){const gs=[];for(let r=0;r<8;r++)for(let f=0;f<8;f++)if((r+f)%2==d){const b=new T.BoxGeometry(1.985,.12,1.985),u=b.attributes.uv,ox=Math.random()*.75,oy=Math.random()*.75;for(let i=0;i<u.count;i++)u.setXY(i,ox+u.getX(i)*.24,oy+u.getY(i)*.24);b.translate((f-3.5)*2,-.06,(3.5-r)*2);gs.push(b)}
    const k=new T.Mesh(mergeGeometries(gs),new T.MeshStandardMaterial({map:t,roughness:.46,metalness:.02}));k.receiveShadow=true;S.add(k)}
  {const m=new T.MeshStandardMaterial({color:0x5d3b2a,roughness:.65}),gold=new T.MeshStandardMaterial({color:0xd9a441,roughness:.55,metalness:.6});
   const slab=new T.Mesh(new T.BoxGeometry(18.6,.7,18.6),m);slab.position.y=-.42;slab.receiveShadow=true;S.add(slab);
   for(let i=0;i<4;i++){const b=new T.Mesh(new T.BoxGeometry(16.3,.12,.12),gold);b.position.set(i<2?0:(i-2.5)*32.3/2,-.02,i<2?(i-.5)*32.3/2:0);if(i>1)b.rotation.y=Math.PI/2;S.add(b)}
   const lab=(t,x,z,ry)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#f3cf86';g.font='600 46px Alegreya Sans,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,32,34);const k=new T.CanvasTexture(c);k.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(.8,.8),new T.MeshBasicMaterial({map:k,transparent:true}));p.rotation.set(-Math.PI/2,0,ry);p.position.set(x,-.055,z);S.add(p)};
   // carved rune band: made-up letters, cut in gold
   {const rune=(g,x,y,z)=>{g.beginPath();g.moveTo(x,y-z);g.lineTo(x,y+z);for(let i=0;i<3;i++){const a=rand(-z,z*.6),d=pick([-1,1]);g.moveTo(x,y+a);g.lineTo(x+d*z*.7,y+a+pick([-.5,.5,0])*z);if(Math.random()<.35)g.lineTo(x,y+a+z*.7)}g.stroke()};for(let e=0;e<4;e++){const c=document.createElement('canvas');c.width=2048;c.height=48;const g=c.getContext('2d');g.strokeStyle='#e9b04c';g.lineWidth=4;g.lineCap='round';for(let i=0;i<62;i++)rune(g,20+i*33,24,15);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const p=new T.Mesh(new T.PlaneGeometry(18.4,.42),new T.MeshBasicMaterial({map:t,transparent:true}));const a=e*Math.PI/2;p.rotation.y=a;p.position.set(Math.sin(a)*9.31,-.4,Math.cos(a)*9.31);S.add(p)}}
   for(let i=0;i<8;i++){lab('abcdefgh'[i],(i-3.5)*2,8.72,0);lab('abcdefgh'[i],(i-3.5)*2,-8.72,Math.PI);lab(''+(i+1),-8.72,(3.5-i)*2,0);lab(''+(i+1),8.72,(3.5-i)*2,Math.PI)}}
  const plane=(m,s=1.9)=>{const p=new T.Mesh(new T.PlaneGeometry(s,s),m);p.rotation.x=-Math.PI/2;p.position.y=.03;p.visible=false;S.add(p);return p};
  const flat=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const lastM=flat(0x5fe0b0,.26),mk={from:plane(lastM,1.98),to:plane(lastM,1.98),sel:plane(flat(0x12b57c,.8),1.98),check:plane(flat(0xe8261c,.75),1.98),hintA:plane(flat(0xf0a800,.8),1.98),hintB:plane(flat(0xf0a800,.8),1.98)};
  const moveM=flat(0x0c9c69,.9),capM=flat(0xe8261c,.7),dots=Array.from({length:32},()=>{const d=new T.Mesh(new T.CircleGeometry(.36,24),moveM);d.rotation.x=-Math.PI/2;d.position.y=.05;d.visible=false;S.add(d);return d}),caps=Array.from({length:16},()=>plane(capM,1.98));

  // ---- characters ----
  // Cloth, skin and gold come from a paint strip. The spell version can also turn a wizard to stone or ice, crack it with light, or burn it away.
  const NOISE=`varying vec3 vSP;uniform float uCrack,uCut,uPet,uRise;uniform vec3 uA,uB,uGlow;
    float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    vec3 h33(vec3 p){return vec3(h3(p),h3(p+19.1),h3(p+47.7));}
    float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float edge(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 d=g+h33(i+g)-f;float l=length(d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return b-a;}`;
  const robeMat=(map,opt={})=>{const u={uCrack:{value:0},uCut:{value:0},uPet:{value:0},uRise:{value:0},uA:{value:new T.Color(0xffffff)},uB:{value:new T.Color(0x555555)},uGlow:{value:new T.Color(0x59c8ff)}};
    const m=new T.MeshStandardMaterial({map,roughness:.72,flatShading:!!opt.shard,side:opt.shard||opt.fx||opt.two?T.DoubleSide:T.FrontSide});if(opt.fx)m.defines={...m.defines,FX:1};if(opt.shard)m.defines={...m.defines,SHARD:1};m.userData.u=u;
    m.onBeforeCompile=k=>{Object.assign(k.uniforms,u);k.vertexShader='varying vec3 vSP;\n'+k.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSP=position;');
      k.fragmentShader=NOISE+'\n'+k.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),row=floor(vMapUv.y*16.),line=0.;
        #ifndef SHARD
        if(row<.5){vec2 g=vec2(atan(vSP.x,vSP.z)*2.6,vSP.y*4.6);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=abs(fract(g)-.5+.25*(h3(vec3(c,3.))-.5));float st=(1.-smoothstep(.0,.0045,f.x*f.y))*(1.-smoothstep(.1,.19,f.x+f.y))*step(.45,h3(vec3(c,9.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.66,.2),st*.85);}
        if(row<1.5||row==7.)diffuseColor.rgb*=.86+.2*vn(vSP*46.);
        #endif
        #if defined(FX)||defined(SHARD)
        float n1=vn(vSP*3.2)*.6+vn(vSP*8.5)*.4,pe=clamp((uPet*3.9-vSP.y-n1*.5)*5.,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(uB,uA,clamp(n1*.9+.2,0.,1.))*(.35+.75*sqrt(lum)),pe);
        #endif
        #ifdef FX
        line+=pe*(1.-pe)*4.*step(uPet,1.);
        float ed=edge(vSP*2.7);line+=(1.-smoothstep(.0,.13*uCrack+.001,ed))*uCrack;
        if(uCut>0.){float c=vn(vSP*6.)*.62+vn(vSP*15.)*.38;c=mix(c,c*.32+clamp(vSP.y/3.2,0.,1.)*.75,uRise);float th=uCut*1.12-.02;if(c<th)discard;line+=1.-smoothstep(0.,.1,c-th);}
        #endif`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*min(line,1.4)*2.4;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(row==4.)roughnessFactor=.3;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(row==4.)metalnessFactor=.65;')};
    m.customProgramCacheKey=()=>'robe'+(opt.fx?'f':'')+(opt.shard?'s':'');return m};
  const mats={};for(const k of ['sun','thorn'])mats[k]={stone:robeMat(tx[k]),crack:robeMat(tx[k],{fx:1}),shard:robeMat(tx[k],{shard:1}),hat:robeMat(tx[k],{two:1})};
  const PLAIN=[0x7fd8ff,0xff5fa8],tint=[...PLAIN];
  const glowM=[new T.MeshBasicMaterial({color:0x9fe6ff}),new T.MeshBasicMaterial({color:0xff5fa8})];const gProto={},gClips={};{const un=(b,C)=>new C(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer),glow=glowM,names=['body','head','armR','armL'];
    for(const id in GRAND){const d=ST[id],q=un(d.p,Uint16Array),N=q.length/3,P=new Float32Array(N*3),a=un(d.a,Uint8Array),pc=un(d.c,Uint8Array),b=un(d.b,Uint8Array),uv=new Float32Array(N*2),si=new Uint16Array(N*4),sw=new Float32Array(N*4);
      for(let i=0;i<N;i++){for(let j=0;j<3;j++)P[i*3+j]=d.lo[j]+(d.hi[j]-d.lo[j])*q[i*3+j]/65535;uv[i*2]=.002+a[i]/255*.996;uv[i*2+1]=(pc[i]+.5)/16;si[i*4]=b[i];sw[i*4]=1}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(un(d.n,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.setIndex(new T.BufferAttribute(un(d.i,Uint16Array),1));
      const use=[mats[GRAND[id].tex].stone,glow[id>8?1:0]],mm=[];let o=0;d.groups.forEach((n,i)=>{if(n){g.addGroup(o,n,mm.length);mm.push(use[i])}o+=n});
      const root=new T.Group(),bones=names.map(n=>{const k=new T.Bone();k.name=n;return k});root.add(bones[0]);for(let i=1;i<4;i++){bones[i].position.fromArray(d.pivots[names[i]]);bones[0].add(bones[i])}const look=new T.Object3D();look.name='look';look.position.copy(bones[1].position);bones[1].position.set(0,0,0);bones[0].add(look);look.add(bones[1]);root.updateMatrixWorld(true);
      const m=new T.SkinnedMesh(g,mm);m.name='body';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m);m.bind(new T.Skeleton(bones),new T.Matrix4());gProto[id]=root;g.userData.hat=d.hat;GRAND[id].h=d.h;GRAND[id].orb=d.orb;GRAND[id].piv=d.pivots}
    const D=Math.PI/180,rot=(b,t,v)=>new T.QuaternionKeyframeTrack(b+'.quaternion',t,v.flatMap(e=>new T.Quaternion().setFromEuler(new T.Euler(e[0]*D,(e[1]||0)*D,(e[2]||0)*D)).toArray())),pos=(t,v)=>new T.VectorKeyframeTrack('body.position',t,v.flat());
    const smooth=(b,t,v)=>{const T2=[],V2=[];for(let i=0;i<t.length-1;i++)for(let k=0;k<6;k++){const x=k/6,e=x*x*(3-2*x);T2.push(t[i]+(t[i+1]-t[i])*x);V2.push(v[i].map((a,j)=>a+((v[i+1][j]||0)-a)*e))}T2.push(t.at(-1));V2.push(v.at(-1));return rot(b,T2,V2.map(e=>[e[0],e[1]||0,e[2]||0]))};
    const clip=(n,...t)=>new T.AnimationClip(n,-1,t),z=[0,0,0];
    for(const id in GRAND){const k=id&7,horse=k==2,both=k==4;const C=gClips[id]={};
      C.Idle=clip('Idle',smooth('head',[0,1.6,3.4,5],[z,[horse?6:-2,7,0],[2,-7,0],z]),smooth('body',[0,2.5,5],[z,[0,0,.7],z]),smooth('armR',[0,2.5,5],[z,[k==6?0:-2,0,0],z]),smooth('armL',[0,2.5,5],[z,[both?-3:-1,0,0],z]),pos([0],[[0,0,0]]));
      C.Walk=clip('Walk',smooth('body',[0,.225,.45,.675,.9],horse?[z,[-5,0,0],z,[5,0,0],z]:[z,[2,3,4.5],[3,0,0],[2,-3,-4.5],z]),pos([0,.225,.45,.675,.9],[[0,0,0],[0,.07,0],[0,0,0],[0,.07,0],[0,0,0]]),smooth('head',[0,.45,.9],[z,[horse?9:2,0,0],z]),smooth('armR',[0,.45,.9],both?[[25,0,0],[-25,0,0],[25,0,0]]:[z,[-3,0,0],z]),smooth('armL',[0,.45,.9],both?[[-25,0,0],[25,0,0],[-25,0,0]]:[z,[-3,0,0],z]));
      C.Jump=clip('Jump',smooth('body',[0,.45,1,1.5,1.9,2.33],[z,[8,0,0],[horse?-22:-12,0,0],[horse?16:8,0,0],[4,0,0],z]),pos([0],[[0,0,0]]),smooth('head',[0,1,1.6,2.33],[z,[-10,0,0],[12,0,0],z]));
      C.Hit_A=clip('Hit_A',smooth('body',[0,.1,.5],[z,[-13,4,5],[-7,2,3]]),smooth('head',[0,.1,.5],[z,[-16,10,0],[-9,5,0]]));
      C.Death_B=clip('Death_B',smooth('body',[0,.35,.8,1.3,1.9],[z,[-9,0,6],[5,6,-8],[-6,-4,9],[4,0,-5]]),smooth('head',[0,.5,1,1.9],[z,[14,14,0],[-12,-12,0],[24,0,0]]),smooth('armR',[0,.6,1.2],[z,[-18,0,6],[-6,0,-4]]));
      const up=both?-160:k==1?-70:-16;
      C.Cheer=clip('Cheer',smooth('armR',[0,.45,.9,1.5],[z,[up,0,0],[up*.8,0,0],z]),smooth('armL',[0,.45,.9,1.5],both?[z,[up,0,0],[up*.8,0,0],z]:[z,[-22,0,0],[-16,0,0],z]),smooth('body',[0,.45,.9,1.5],[z,[-4,0,2],[-3,0,-2],z]),pos([0,.3,.6,.9,1.5],[[0,0,0],[0,.09,0],[0,0,0],[0,.06,0],[0,0,0]]));
      C.Slam=clip('Slam',smooth('armR',[0,.36,.5,.8,1.2],[z,[-46,0,8],[58,0,-10],[50,0,-8],z]),smooth('body',[0,.36,.5,.8,1.2],[z,[-9,14,0],[15,-10,0],[12,-8,0],z]),pos([0],[[0,0,0]]));
      C.Lance=clip('Lance',smooth('armR',[0,.3,.5,.85,1.3],[z,[-20,0,4],[72,0,-6],[68,0,-6],z]),smooth('body',[0,.3,.5,.85,1.3],[z,[-12,0,0],[9,0,0],[6,0,0],z]),pos([0,.3,.5,.85,1.3],[[0,0,0],[0,.03,-.22],[0,0,.3],[0,0,.24],[0,0,0]]),smooth('head',[0,.3,.5,1.3],[z,[-14,0,0],[16,0,0],z]));
      C.Cast=clip('Cast',smooth('armR',[0,.28,.42,.8,1.2],k==5?[z,[34,0,0],[-24,0,0],[-18,0,0],z]:[z,[-26,0,6],[34,0,-4],[28,0,-4],z]),smooth('armL',[0,.28,.42,1.2],[z,[-8,0,-10],[-30,0,8],z]),smooth('body',[0,.28,.42,.8,1.2],[z,[-8,10,0],[9,-5,0],[7,-4,0],z]),pos([0,.28,.6,1.2],[[0,0,0],[0,.06,0],[0,.02,0],[0,0,0]]));
      C.Fists=clip('Fists',smooth('armR',[0,.44,.62,.9,1.4],[z,[-168,0,-6],[-48,0,-10],[-42,0,-8],z]),smooth('armL',[0,.44,.62,.9,1.4],[z,[-168,0,6],[-48,0,10],[-42,0,8],z]),smooth('body',[0,.44,.62,.9,1.4],[z,[-13,0,0],[19,0,0],[15,0,0],z]),pos([0,.44,.62,1.4],[[0,0,0],[0,.1,0],[0,0,.1],[0,0,0]]));
      C.Sword=clip('Sword',smooth('armR',[0,.46,.66,1,1.5],[z,[-165,0,0],[-52,0,0],[-46,0,0],z]),smooth('body',[0,.46,.66,1,1.5],[z,[-11,16,0],[14,-10,0],[11,-7,0],z]),pos([0],[[0,0,0]]))}}

  let house=null;const badge={};const badgeFor=id=>badge[id]??=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),dark=id>8;g.beginPath();g.arc(64,64,58,0,7);g.fillStyle=dark?'#3b1748':'#fbeed3';g.fill();g.lineWidth=7;g.strokeStyle=house?HOUSES[house[dark?1:0]].col:dark?'#ff7ab8':'#2c6fb0';g.stroke();g.translate(64-22.5*2.1,64-22.5*2.1);g.scale(2.1,2.1);g.fillStyle=dark?'#ffd9ec':'#1d3b66';g.fill(new Path2D(GLYPH[id&7]),'evenodd');const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.SpriteMaterial({map:t,transparent:true,toneMapped:false,fog:false})})();
  const baseG=new T.CylinderGeometry(.76,.84,.12,36),baseM=[new T.MeshStandardMaterial({color:0xf2e3c4,roughness:.5}),new T.MeshStandardMaterial({color:0x4a2160,roughness:.45})];
  const trimG=new T.TorusGeometry(.8,.035,8,40),trimM=[new T.MeshStandardMaterial({color:0x3d8fe0,emissive:0x174a80,roughness:.4}),new T.MeshStandardMaterial({color:0xff5fa8,emissive:0x8a1f55,roughness:.4})];
  const hitG=new T.CylinderGeometry(.55,.6,1,8),hitM=new T.MeshBasicMaterial({visible:false});
  const pieces=new Set();let badges=true,time=1,skip=1;
  class Piece{
    constructor(id,q){this.id=id;this.c=GRAND[id];this.dark=id>8?1:0;this.q=q;this.o=new T.Group();this.inn=new T.Group();this.o.add(this.inn);this.lift=this.hover=this.rise=this.lean=0;this.home=this.dark?0:Math.PI;
      this.k=this.c.s;this.rig=clone(gProto[id]);this.rig.scale.setScalar(this.k);this.rig.position.y=.12;this.inn.add(this.rig);this.look=this.c.statue?this.rig.getObjectByName('look'):null;this.arm=this.rig.getObjectByName('armR');this.gz=0;
      this.base=new T.Mesh(baseG,baseM[this.dark]);this.base.position.y=.06;this.base.castShadow=this.base.receiveShadow=true;const t=new T.Mesh(trimG,trimM[this.dark]);t.rotation.x=Math.PI/2;t.position.y=.03;this.base.add(t);this.inn.add(this.base);
      const h=this.c.statue?this.c.h*this.c.s:2.3*this.c.s;this.hit=new T.Mesh(hitG,hitM);this.hit.scale.y=h+.3;this.hit.position.y=(h+.3)/2;this.hit.userData.p=this;this.o.add(this.hit);
      this.tag=new T.Sprite(badgeFor(id));this.tag.scale.setScalar(view=='top'?1.25:.72);this.tag.position.y=h+(this.c.statue?.5:.72+(this.c.crown||(id&7)==5?.35:0));this.tag.visible=badges;this.inn.add(this.tag);
      this.rig.traverse(o=>{if(o.isSkinnedMesh){o.boundingSphere=new T.Sphere(V(0,1,0),3);this.mesh=o;this.skin('stone')}});this.mix=new T.AnimationMixer(this.rig);this.set(q);this.o.rotation.y=this.home;S.add(this.o);pieces.add(this);this.idle(0);this.mix.update(Math.random()*4)}
    skin(k){this.mesh.material=[mats[this.c.tex][k],...this.mesh.material.slice(1)]}
    set(q){this.q=q;this.o.position.copy(at(q))}
    play(n,{fade=.15,once=false,speed=1}={}){const c=gClips[this.id][ALIAS[n]||n];if(!c)throw Error('no clip '+n);const a=this.mix.clipAction(c);if(a===this.act&&!once)return c.duration;a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=true;a.timeScale=speed;a.play();if(this.act&&this.act!==a)this.act.crossFadeTo(a,fade,false);this.act=a;return c.duration/speed}
    idle(f=.25){this.play('Idle',{fade:f,speed:.9})}
    face(p,d=.18){let a=Math.atan2(p.x-this.o.position.x,p.z-this.o.position.z);return this.turn(a,d)}
    turn(a,d=.18){const s=this.o.rotation.y;let k=(a-s)%(2*Math.PI);if(k>Math.PI)k-=2*Math.PI;if(k<-Math.PI)k+=2*Math.PI;return Math.abs(k)<.02?Promise.resolve():tween(d,t=>this.o.rotation.y=s+k*t)}
    // robes sweep along the floor with a little bob, leaving sparks
    async glide(p){const s=this.o.position.clone().setY(0),d=s.distanceTo(p);if(d<.05)return;const T0=.42+d*.1,n=Math.max(1,Math.round(d/.95));let st=0;this.play('Walk',{fade:.12,speed:.45*n/T0});sfx.robe();await tween(T0,t=>{this.o.position.lerpVectors(s,p,t);this.lean=.1*Math.sin(t*Math.PI);const k=t*n|0;if(k>st){st=k;sfx.step()}if(Math.random()<.6){const q=this.o.position;spr('fx_star',V(q.x+rand(-.5,.5),rand(.05,.4),q.z+rand(-.5,.5)),V(0,rand(.3,1),0),{life:.6,a:.3,b:.03,color:tint[this.dark]})}});this.lean=0;sfx.step()}
    async stomp(p){const s=this.o.position.clone().setY(0),d=s.distanceTo(p);if(d<.05)return;const n=Math.max(2,Math.round(d/1.05)),T0=n*.36;this.play('Walk',{speed:.45/.36,fade:.12});let st=0;await tween(T0,t=>{const u=t*n,k=Math.floor(u),f=u-k;this.o.position.lerpVectors(s,p,Math.min(1,(k+f*f*(3-2*f))/n));if(k>st){st=k;sfx.stomp(.95);shake(.11);puff(this.o.position,5)}},true);sfx.stomp(1);shake(.14);puff(p,7)}
    walk(p){return(this.id&7)==4?this.stomp(p):this.glide(p)}
    async leap(p){const s=this.o.position.clone(),h=2.2+s.distanceTo(p)*.12;const big=this.c.statue;this.play('Jump_Full_Long',{once:true,speed:big?2.05:2.4});await tween(big?.26:.18,t=>{if(big)this.lift=-.0,this.lean=-.12*t});sfx.whoosh();puff(s,6);await tween(big?.72:.6,t=>{this.o.position.lerpVectors(s,p,t);this.o.position.y=Math.sin(t*Math.PI)*h;if(big)this.lean=-.12+.3*t*t},true);this.o.position.copy(p);sfx.thud();puff(p,14);ringOut(p,0xffe2b0,2.6);shake(big?.3:.12);if(big)tween(.5,t=>{this.lean=.18*Math.cos(t*12)*(1-t)**2},true)}
    drop(){this.mix.stopAllAction();this.mix.uncacheRoot(this.rig);this.rig.traverse(o=>o.isSkinnedMesh&&o.skeleton.dispose());S.remove(this.o);pieces.delete(this)}
  }

  // ---- effects ----
  const CH=140,chunk=new T.InstancedMesh(new T.DodecahedronGeometry(.16,0),new T.MeshStandardMaterial({roughness:.8}),CH);chunk.castShadow=true;chunk.frustumCulled=false;S.add(chunk);
  const cs=Array.from({length:CH},()=>({p:V(0,-9,0),v:V(),r:new T.Euler(),w:V(),l:0,s:0}));let ci=0;const dm=new T.Object3D();for(let i=0;i<CH;i++)chunk.setColorAt(i,new T.Color(1,1,1));
  const shatter=(p,dark,n=34)=>{for(let i=0;i<n;i++){const j=ci++%CH,c=cs[j];c.p.set(p.x+rand(-.5,.5),rand(.1,1.3),p.z+rand(-.5,.5));c.v.set(rand(-3.5,3.500),rand(2,6),rand(-3.500,3.500));c.w.set(rand(-9,9),rand(-9,9),0);c.l=rand(1.4,2.4);c.s=rand(.4,1.5);chunk.setColorAt(j,new T.Color(dark?pick([0x5a4a70,0x2f273d,0x43365a]):pick([0xe4dccb,0xb5a893,0x8c7f6e])))}chunk.instanceColor.needsUpdate=true};
  const sp=Array.from({length:150},()=>{const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));s.visible=false;S.add(s);return{s,v:V(),l:0,m:1,a:1,b:1,o:1}});let si=0;
  const spr=(map,p,v,{life=.6,a=.4,b=1,color=0xffffff,add=true,o=1}={})=>{const x=sp[si++%sp.length];x.s.material.map=tx[map];x.s.material.color.set(color);x.s.material.blending=add?T.AdditiveBlending:T.NormalBlending;x.s.material.rotation=rand(0,6);x.s.material.needsUpdate=true;x.s.position.copy(p);x.v.copy(v);x.l=x.m=life;x.a=a;x.b=b;x.o=o;x.s.visible=true;return x};
  const puff=(p,n=10)=>{for(let i=0;i<n;i++)spr('fx_smoke',V(p.x,.2,p.z),V(rand(-1.500,1.500),rand(.2,1),rand(-1.500,1.500)),{life:rand(.5,1),a:.6,b:1.9,color:0xcbb8a6,add:false,o:.5})};
  const sparks=(p,c,n=12)=>{spr('fx_glow',p,V(),{life:.22,a:.8,b:2.4,color:c});for(let i=0;i<n;i++)spr('fx_star',p,V(rand(-4,4),rand(-1,4),rand(-4,4)),{life:rand(.25,.6),a:.6,b:.1,color:c})};
  const trail=(x,z,v)=>{spr('fx_smoke',V(x,.14,z),V(rand(-.5,.5),rand(.15,.6),rand(-.5,.5)),{life:rand(.5,1.1),a:.35,b:1.5,color:0xcbb8a6,add:false,o:.38*v});if(Math.random()<.45*v)spr('fx_star',V(x,.1,z),V(rand(-1.500,1.500),rand(.5,2.2),rand(-1.500,1.500)),{life:.35,a:.22,b:.03,color:0xffb45a})};
  const rings=Array.from({length:5},()=>{const m=new T.Mesh(new T.RingGeometry(.82,1,56),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);return m});let ri=0;
  const ringOut=(p,c,R=3)=>{const m=rings[ri++%5];m.material.color.set(c);m.position.set(p.x,.09,p.z);m.visible=true;tween(.55,t=>{const e=1-(1-t)**3;m.scale.setScalar(.3+R*e);m.material.opacity=(1-t)**1.5*.85;if(t>=1)m.visible=false},true)};
  const flashL=new T.PointLight(0xffffff,0,14,1.6);S.add(flashL);const flash=(p,c,i=260)=>{flashL.color.set(c);flashL.position.set(p.x,p.y||1.6,p.z);flashL.intensity=Math.min(58,i*.13)};
  // light from above: a promotion, or the bishop's judgement
  const bmT=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),d=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const e=Math.sin(x/63*Math.PI)**2.2*Math.min(1,y/50);d.data.set([255,255,255,e*255],(y*64+x)*4)}g.putImageData(d,0,0);return new T.CanvasTexture(c)})();
  const beams=[0,1,2].map(i=>{const m=new T.Mesh(new T.PlaneGeometry(1,11),new T.MeshBasicMaterial({map:bmT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.rotation.y=i*Math.PI/3;m.visible=false;S.add(m);return m});
  const beam=(p,c,d=.8,w=2.4)=>{for(const m of beams){m.material.color.set(c);m.position.set(p.x,5.5,p.z);m.visible=true}return tween(d,t=>{const e=Math.min(1,t*7)*(1-Math.max(0,(t-.45)/.55))**1.4;for(const m of beams){m.scale.x=w*(.35+.65*Math.min(1,t*5));m.material.opacity=e;if(t>=1)m.visible=false}},true)};
  // broken floor where a statue died
  const scars=Array.from({length:4},()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);g.strokeStyle='#08040c';g.lineCap='round';for(let i=0;i<11;i++){let a=i/11*6.28+rand(-.2,.2),x=0,y=0,w=rand(5,9);for(let k=0;k<7;k++){g.lineWidth=w;g.beginPath();g.moveTo(x,y);a+=rand(-.5,.5);x+=Math.cos(a)*rand(9,20);y+=Math.sin(a)*rand(9,20);g.lineTo(x,y);g.stroke();w*=.72;if(Math.random()<.3){g.lineWidth=w*.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+1)*18,y+Math.sin(a+1)*18);g.stroke()}}}
    const m=new T.Mesh(new T.PlaneGeometry(3.3,3.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);return m});let sci=0;
  const scar=p=>{const m=scars[sci++%4];m.position.set(p.x,.024,p.z);m.rotation.z=rand(0,6);m.visible=true;m.material.opacity=.85;tween(7,t=>{m.material.opacity=.85*Math.min(1,(1-t)*2.5);if(t>=1)m.visible=false},true)};

  const orbOf=(rig,c)=>{const a=rig.getObjectByName('armR'),o=c.orb,p=c.piv.armR;rig.updateWorldMatrix(true,true);return a.localToWorld(V(o[0]-p[0],o[1]-p[1],o[2]-p[2]))},orbAt=a=>orbOf(a.rig,a.c),hue=a=>tint[a.dark];
  let gaze=null,freeze=0,orbit=0;
  let shk=0;const shake=a=>{shk=Math.max(shk,a)};
  async function shoot(a,b){const s=orbAt(a),e=b.o.position.clone().setY(1.25),d=s.distanceTo(e),c=hue(a);
    if(a.c.shot=='zap'){sfx.zap();flash(e,c,600);zap(s,e,c,.5,.16);await wait(.1);zap(V(e.x+rand(-1,1),12,e.z+rand(-1,1)),e,c,.45,.2);ringOut(e,c,3.8);shake(.3);await wait(.14)}
    else if(a.c.shot=='beam'){spr('fx_glow',s,V(),{life:.5,a:2.5,b:.4,color:c});sfx.spellhit();zap(s,e,c,.35,.07);flash(e,c,420);ringOut(e,c,3.4);beam(e,c,.75,2.7);await wait(.14)}
    else{const g=new T.Sprite(new T.SpriteMaterial({map:tx.fx_glow,color:c,blending:T.AdditiveBlending,depthWrite:false})),r=new T.Sprite(new T.SpriteMaterial({map:tx.fx_magic,color:c,blending:T.AdditiveBlending,depthWrite:false}));g.scale.setScalar(1.8);r.scale.setScalar(1.2);S.add(g,r);await tween(Math.max(.3,d/15),t=>{g.position.lerpVectors(s,e,t);const sw=Math.sin(t*Math.PI)*.55;g.position.y+=sw+Math.sin(t*16)*.16*sw;g.position.x+=Math.cos(t*16)*.3*sw;r.position.copy(g.position);r.material.rotation=t*9;for(let i=0;i<3;i++)spr('fx_star',g.position,V(rand(-.6,.6),rand(-.3,.6),rand(-.6,.6)),{life:.45,a:.5,b:.05,color:c})},true);S.remove(g,r);sfx.spellhit();flash(e,c,380);ringOut(e,c,2.6)}}

  // ---- clock: everything waits on this, so fights can be sped up or cancelled ----
  let epoch=0;const jobs=new Set();
  const tween=(d,f,lin)=>new Promise(res=>jobs.add({t:0,d,f,lin,res,e:epoch})),wait=d=>tween(d,()=>{});

  // ---- house duel: banners, the two wizards, and what spells look like ----
  const img=svg=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src='data:image/svg+xml,'+encodeURIComponent(svg)});
  const flags=[0,1].map(s=>{const c=document.createElement('canvas');c.width=512;c.height=640;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const g=new T.PlaneGeometry(5.6,7,14,14),m=new T.Mesh(g,new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,roughness:.95,side:T.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16}));m.position.set(0,3.300,-H+1.1);m.visible=false;walls[s?0:2].add(m);return{c,t,m,g,rest:g.attributes.position.array.slice()}});
  async function flag(s,h){const f=flags[s],H1=HOUSES[h],g=f.c.getContext('2d'),i=await img(crest(h).replace('<svg ','<svg width="300" height="360" '));if(!house||house[s]!=h)return;g.clearRect(0,0,512,640);g.beginPath();g.moveTo(0,0);g.lineTo(512,0);g.lineTo(512,540);g.lineTo(256,640);g.lineTo(0,540);g.closePath();g.fillStyle=H1.deep;g.fill();g.save();g.clip();g.fillStyle=H1.col;g.globalAlpha=.55;for(let x=0;x<512;x+=128)g.fillRect(x+64,0,64,640);g.globalAlpha=1;g.restore();g.lineWidth=16;g.strokeStyle='#d5a546';g.stroke();g.lineWidth=3;g.strokeStyle='#f6e2ae';g.beginPath();g.moveTo(22,20);g.lineTo(490,20);g.lineTo(490,526);g.lineTo(256,616);g.lineTo(22,526);g.closePath();g.stroke();g.drawImage(i,106,96,300,360);f.t.needsUpdate=true}
  const LOOK=[3,5,6,1],ACT={Spellcast_Raise:'Cheer',Spellcast_Shoot:'Cast'};
  class Wizard{
    constructor(ch,s){this.s=s;this.ch=ch;const id=LOOK[ch.look]+s*8;this.c=GRAND[id];this.id=id;this.o=new T.Group();this.rig=clone(gProto[id]);this.rig.scale.setScalar(ch.look==3?1.9:1.45);this.rig.position.y=.36;this.o.add(this.rig);this.rig.traverse(o=>{if(o.isSkinnedMesh)this.mesh=o});
      const d=new T.Mesh(new T.CylinderGeometry(1.250,1.45,.36,32),stageM);d.position.y=.18;d.receiveShadow=d.castShadow=true;const r=new T.Mesh(new T.TorusGeometry(1.220,.05,8,40).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(HOUSES[ch.house].col).multiplyScalar(1.7)}));r.position.y=.37;this.o.add(d,r);this.mix=new T.AnimationMixer(this.rig);this.o.position.y=-.68;S.add(this.o);this.idle();this.mix.update(Math.random()*3)}
    go(n,once){const a=this.mix.clipAction(gClips[this.id][n]);a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=true;a.play();if(this.a&&this.a!==a)this.a.crossFadeTo(a,.2,false);this.a=a}
    idle(){this.go('Idle')}
    act(n,t){this.go(ACT[n]||n,n!='Cheer');this.left=t}
    hand(){return orbOf(this.rig,this.c)}
    drop(){this.mix.stopAllAction();this.mix.uncacheRoot(this.rig);this.mesh?.skeleton.dispose();S.remove(this.o)}}
  const stageM=new T.MeshStandardMaterial({color:0x4b4458,roughness:.6});let wiz=null,heads='';
  function standAt(){if(!wiz)return;const w=host.clientWidth/Math.max(1,host.clientHeight);wiz.forEach((z,s)=>{const d=s?-1:1;z.o.position.x=w<1?d*5.6:d*11.2;z.o.position.z=w<1?d*-0+d*11.4:d*5.4;z.o.rotation.y=Math.atan2(-z.o.position.x*.6,-z.o.position.z-d*3)})}
  function setDuel(ch){const k=ch?JSON.stringify(ch.map(c=>[c.house,c.look])):'';if(k==heads)return;heads=k;wiz?.forEach(z=>z.drop());wiz=null;house=ch?ch.map(c=>c.house):null;if(house&&house[0]==house[1])house=[...house];
    for(const b in badge){badge[b].map.dispose();delete badge[b]}
    [0,1].forEach(s=>{const col=ch?new T.Color(HOUSES[ch[s].house].col):null,pale=ch?new T.Color(HOUSES[ch[s].house].pale):null;tint[s]=ch?pale.getHex():PLAIN[s];glowM[s].color.set(ch?pale:s?0xff5fa8:0x9fe6ff);trimM[s].color.set(ch?col:s?0xff5fa8:0x3d8fe0);trimM[s].emissive.set(ch?col:s?0x8a1f55:0x174a80).multiplyScalar(ch?.7:1);baseM[s].color.set(s?0x3a2f4c:0xf2e3c4);if(ch)baseM[s].color.lerp(col,s?.35:.3);endL[s].color.set(ch?col:s?0xff5fa8:0x7fb8ff);endL[s].intensity=ch?230:90;dye(tx[s?'thorn':'sun'],PAINT(s,ch?.[s].house))
;      flags[s].m.visible=!!ch;if(ch)flag(s,ch[s].house).catch(()=>{})});
    magic.ring.material.color.set(0xffffff);if(ch){wiz=ch.map((c,s)=>new Wizard(c,s));standAt()}}
  function people(dt,ck){wiz?.forEach(z=>{z.mix.update(dt);if(z.left>0&&(z.left-=dt)<=0)z.idle()});for(const f of flags)if(f.m.visible){const a=f.g.attributes.position;for(let i=0;i<a.count;i++){const x=f.rest[i*3],y=f.rest[i*3+1],k=(3.5-y)/7;a.array[i*3+2]=Math.sin(ck*1.3+x*.9+y*.7)*.16*k+Math.sin(x*2.2)*.1}a.needsUpdate=true}
    for(const m of spells.values()){m.t+=dt;const k=Math.min(1,m.t*2.4);m.g.scale.setScalar(k*(2-k));if(m.k=='ward'){m.g.children[0].rotation.y=ck*.6;m.g.children[1].material.opacity=.16+Math.sin(ck*2.4)*.05}}}
  // standing spells: ice holds a piece, a ring of light guards one
  const spells=new Map();const iceM=new T.MeshStandardMaterial({color:0xa9e2ff,roughness:.12,metalness:.1,transparent:true,opacity:.78,emissive:0x2f7fb0,emissiveIntensity:.7,flatShading:true}),wardT=(()=>{const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(0,5);g.lineTo(512,5);g.moveTo(0,59);g.lineTo(512,59);for(let i=0;i<16;i++){const x=16+i*32;g.moveTo(x,16);g.lineTo(x,48);for(let k=0;k<2;k++){const y=rand(18,38);g.moveTo(x,y);g.lineTo(x+pick([-9,9]),y+pick([-8,8]))}}g.stroke();const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;return t})();
  function status(fx){const want=new Set(fx.map(f=>f.k+f.q));for(const [k,m] of spells)if(!want.has(k)){S.remove(m.g);spells.delete(k)}
    for(const f of fx)if(!spells.has(f.k+f.q)){const g=new T.Group();g.position.copy(at(f.q));if(f.k=='frost'){for(let i=0;i<9;i++){const a=i*.7,h=rand(.6,1.7),c=new T.Mesh(new T.ConeGeometry(rand(.14,.24),h,5),iceM);c.position.set(Math.cos(a)*.72,h*.42,Math.sin(a)*.72);c.rotation.set(Math.sin(a)*.42,a,-Math.cos(a)*.42);g.add(c)}}
      else{const c=new T.Color(tint[f.on^1]),r=new T.Mesh(new T.CylinderGeometry(.93,.93,.34,40,1,true),new T.MeshBasicMaterial({map:wardT,color:c.clone().multiplyScalar(1.5),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));r.position.y=.55;const d=new T.Mesh(new T.CylinderGeometry(.9,.96,2.3,32,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));d.position.y=1.15;g.add(r,d)}
      g.scale.setScalar(.01);S.add(g);spells.set(f.k+f.q,{g,t:0,k:f.k})}}
  const clearSpells=()=>{for(const m of spells.values())S.remove(m.g);spells.clear();if(show){S.remove(show);show=null}};
  let show=null;const faces={};const face=(id,name)=>faces[id]??=img(cardArt(id,name,CARDS[id]?.suit)).then(i=>{const c=document.createElement('canvas');c.width=400;c.height=600;c.getContext('2d').drawImage(i,0,0,400,600);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t});
  const backT=(()=>{const c=document.createElement('canvas');c.width=200;c.height=300;const g=c.getContext('2d');g.fillStyle='#241433';g.fillRect(0,0,200,300);g.strokeStyle='#d5a546';g.lineWidth=5;g.strokeRect(9,9,182,282);g.lineWidth=2;g.strokeRect(17,17,166,266);g.translate(100,150);for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.beginPath();g.moveTo(0,12);g.lineTo(i%2?6:9,34);g.lineTo(0,i%2?58:80);g.lineTo(i%2?-6:-9,34);g.closePath();g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  // A spell: the wizard casts, the card turns over above the board, light flies to the target, and the board changes.
  async function cast(ev,b){const e=epoch,z=wiz?.[ev.side],col=ev.ability?tint[ev.side]:new T.Color(SUIT[CARDS[ev.id].suit]).lerp(new T.Color(0xffffff),.35).getHex(),mv=ev.out,first=ev.at[0];
    if(z){z.act('Spellcast_Raise',1.5)}sfx.card();const tex=await face(ev.id,ev.name).catch(()=>backT);if(e!=epoch)return;
    const g=new T.Group();show=g;const pl=new T.PlaneGeometry(2.8,4.2),fr=new T.Mesh(pl,new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false,depthTest:false,transparent:true})),bk=new T.Mesh(pl,new T.MeshBasicMaterial({map:backT,toneMapped:false,fog:false,depthTest:false,transparent:true}));fr.material.color.setScalar(.8);bk.rotation.y=Math.PI;fr.renderOrder=bk.renderOrder=20;g.add(fr,bk);S.add(g);
    const s0=z?z.hand():V(0,1,ev.side?-9:9),dirc=()=>cam.position.clone().sub(ctl.target).normalize(),mid=()=>ctl.target.clone().addScaledVector(dirc(),home.r*.42),k0=home.r/30;
    await tween(.62,t=>{g.position.lerpVectors(s0,mid(),t);g.position.y+=Math.sin(t*Math.PI)*1.5;g.quaternion.copy(cam.quaternion);g.rotateY(Math.PI*(1-t)*3);g.scale.setScalar((.15+.85*t)*k0);spr('fx_star',g.position,V(rand(-1,1),rand(-1,1),rand(-1,1)),{life:.5,a:.35,b:.04,color:col})});if(e!=epoch)return;sfx.reveal();await wait(.5);if(e!=epoch)return;
    const end=first!=null?at(first).setY(1.2):s0,c0=g.position.clone();if(z)z.act('Spellcast_Shoot',1.2);sfx.magic();
    await tween(.3,t=>{g.scale.setScalar(k0*(1-t));g.rotateZ(.25);g.position.copy(c0)});S.remove(g);show=null;if(e!=epoch)return;
    await tween(.34,t=>{const p=c0.clone().lerp(end,t);p.y+=Math.sin(t*Math.PI)*.8;spr('fx_glow',p,V(),{life:.3,a:1.8,b:.2,color:col});for(let i=0;i<3;i++)spr('fx_star',p,V(rand(-1,1),rand(-1,1),rand(-1,1)),{life:.45,a:.5,b:.05,color:col})},true);if(e!=epoch)return;
    flash(end,col,320);ringOut(end,col,2.8);sparks(end,col,14);if(first!=null)gaze=end;
    if(!mv.length){sfx.good();if(z)beam(z.o.position,col,.9,3);await wait(.4)}
    for(const [k,q,to] of mv){const p=find(q);if(k=='frost'){sfx.frost();status([...ev.fx]);await wait(.45)}else if(k=='ward'){sfx.ward();status([...ev.fx]);await wait(.45)}
      else if(k=='break'&&p){p.gone=true;await kill(p,at(q).add(V(0,0,p.dark?1:-1)),false,{color:col,way:'stone'})}
      else if(k=='swap'){const r=find(to);if(!p||!r)continue;sfx.whoosh();const A=at(q),B=at(to);await tween(.95,t=>{p.o.position.lerpVectors(A,B,t);r.o.position.lerpVectors(B,A,t);p.o.position.y=Math.sin(t*Math.PI)*2.6;r.o.position.y=Math.sin(t*Math.PI)*1.2;for(const x of [p,r])if(Math.random()<.6)spr('fx_star',x.o.position.clone().setY(x.o.position.y+.4),V(0,-.6,0),{life:.5,a:.4,b:.05,color:col})});p.set(to);r.set(q);sfx.thud();shake(.12);puff(A,8);puff(B,8)}
      else if(k=='new'){if(p){sfx.spellhit();p.gone=true;await tween(.35,t=>{p.inn.scale.setScalar(1-t);p.inn.rotation.y=t*7});p.drop()}const n=new Piece(b[q],q);n.rise=-3.2;sfx.rise();beam(at(q),col,1.3,2.8);await tween(.9,t=>{n.rise=-3.2*(1-t);if(Math.random()<.5)trail(at(q).x+rand(-.7,.7),at(q).z+rand(-.7,.7),1)});sfx.stomp(.9);shake(.12)}
      else if(k=='move'&&p){const A=at(q),B=at(to);if(ev.id=='blink'){sfx.whoosh();await tween(.28,t=>p.inn.scale.set(1-t,1+t*.8,1-t));p.o.position.copy(B);flash(B.clone().setY(1.2),col,260);ringOut(B,col,2.2);await tween(.28,t=>p.inn.scale.set(t,1.8-.8*t,t));p.inn.scale.setScalar(1)}else if(ev.id=='shove'||ev.id=='lure'){sfx.clang();shake(.12);const d=B.clone().sub(A);await tween(.42,t=>{p.o.position.lerpVectors(A,B,1-(1-t)**2);p.lean=.28*Math.sin(t*Math.PI)*(d.z*(p.dark?1:-1)>0?1:-1);trail(p.o.position.x,p.o.position.z,1)},true);p.lean=0;sfx.stomp(.8)}else if(p.c.leap)await p.leap(B);else{await p.face(B);await p.walk(B)}p.set(to);p.idle();await p.turn(p.home)}
      if(e!=epoch)return}
    status(ev.fx);if(mv.some(m=>m[0]=='new'))for(const p of pieces)p.tag.visible=badges&&!p.gone;await wait(.15)}
  // a small picture of a wizard for the page
  const pics={};function portrait(ch){const key=ch.house+ch.look;if(pics[key])return pics[key];const N=200,sc=new T.Scene(),id=LOOK[ch.look],G=GRAND[id],c=new T.PerspectiveCamera(24,1,.1,30),rig=clone(gProto[id]),t=dyeTex(PAINT(0,ch.house)),mt=robeMat(t);rig.traverse(o=>{if(o.isSkinnedMesh)o.material=[mt,...o.material.slice(1)]});rig.rotation.y=.3;sc.add(rig,new T.HemisphereLight(0xfff3dc,0x5a4030,2.2));const l=new T.DirectionalLight(0xffe0b0,2.8);l.position.set(-2,3,4);sc.add(l);const y=G.piv.head[1]+(ch.look==3?.34:.42),z=ch.look==3?2.9:ch.look==2?4.1:3.5;c.position.set(0,y+.1,z);c.lookAt(0,y,0);
    const rt=new T.WebGLRenderTarget(N,N,{samples:4}),col=new T.Color(),al=R.getClearAlpha();R.getClearColor(col);R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(sc,c);const px=new Uint8Array(N*N*4);R.readRenderTargetPixels(rt,0,0,N,N,px);R.setRenderTarget(null);R.setClearColor(col,al);const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),d=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,j=((N-1-y)*N+x)*4;for(let k=0;k<3;k++)d.data[i+k]=255*Math.min(1,(px[j+k]/255))**(1/2.2);d.data[i+3]=px[j+3]}g.putImageData(d,0,0);rt.dispose();t.dispose();mt.dispose();return pics[key]=cv.toDataURL()}
  // ---- camera ----
  let home={r:30,polar:.8},focus=null,side=0,view='tilt',cine=true;const camT=V(),camP=V();
  const fit=()=>{const w=host.clientWidth||1,h=host.clientHeight||1;R.setSize(w,h);comp.setPixelRatio(dpr);comp.setSize(w,h);standAt();cam.aspect=w/h;cam.updateProjectionMatrix();const v=T.MathUtils.degToRad(cam.fov)/2,hh=Math.atan(Math.tan(v)*cam.aspect);const tall=cam.aspect<1;home.polar=view=='top'?.03:tall?.5:.88;home.r=Math.max((view=='top'?9.6:tall?9.4:9.5)/Math.tan(hh)+(view=='top'?1:tall?5:6.5),(view=='top'?9.8:8)/Math.tan(v)+(view=='top'?1:2));ctl.maxDistance=home.r*1.5;S.fog.near=home.r+14;S.fog.far=home.r+75;cam.far=home.r+140;cam.updateProjectionMatrix()};
  const homePos=()=>V().setFromSphericalCoords(home.r,home.polar,side?Math.PI:0);
  const goHome=(snap)=>{fit();const z=view=='top'?0:cam.aspect<1?.2:.9;const t=V(0,.2,side?-z:z),p=homePos();if(snap){cam.position.copy(p);ctl.target.copy(t);ctl.update();return Promise.resolve()}ctl.enabled=false;const a=new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),b=new T.Spherical().setFromVector3(p),t0=ctl.target.clone();let dt=b.theta-a.theta;while(dt>Math.PI+.01)dt-=2*Math.PI;while(dt<-Math.PI)dt+=2*Math.PI;
    return tween(.9,k=>{ctl.target.lerpVectors(t0,t,k);cam.position.setFromSphericalCoords(a.radius+(b.radius-a.radius)*k,a.phi+(b.phi-a.phi)*k,a.theta+dt*k).add(ctl.target);cam.lookAt(ctl.target)}).then(()=>{ctl.enabled=true})};
  async function zoomIn(a,b){if(!cine||view=='top')return null;const save={p:cam.position.clone(),t:ctl.target.clone()};ctl.enabled=false;for(const p of pieces)p.tag.visible=false;const mid=a.clone().lerp(b,.8).setY(1.25),dir=b.clone().sub(a).setY(0).normalize(),sd=V(-dir.z,0,dir.x);if(sd.dot(cam.position)<0)sd.negate();const L=a.distanceTo(b),r=(6.8+L*.8)*(cam.aspect<1?1.35:1);const p=mid.clone().addScaledVector(sd,r*.8).addScaledVector(dir,-r*.25).setY(r*.52+.6);
    await tween(.55,k=>{cam.position.lerpVectors(save.p,p,k);ctl.target.lerpVectors(save.t,mid,k);cam.lookAt(ctl.target)});return save}
  const zoomOut=s=>{if(!s)return Promise.resolve();const p=cam.position.clone(),t=ctl.target.clone();return tween(.6,k=>{cam.position.lerpVectors(p,s.p,k);ctl.target.lerpVectors(t,s.t,k);cam.lookAt(ctl.target)}).then(()=>{ctl.enabled=true;api.setBadges(badges)})};

  // Cut the statue, exactly as posed, into chunks that fly, bounce, and settle as rubble.
  const shards=[];let patter=0;const tA=V(),tB=V(),tC=V(),nn=V();
  function breakUp(v,dir,power=1){bakeHat(v,power);
    const m=v.mesh,g=m.geometry,ix=g.index.array,pos=g.attributes.position,uv=g.attributes.uv,N=pos.count,W=new Float32Array(N*3);v.o.updateMatrixWorld(true);m.skeleton.update();
    for(let i=0;i<N;i++){tA.fromBufferAttribute(pos,i);m.applyBoneTransform(i,tA);tA.applyMatrix4(m.matrixWorld);W[i*3]=tA.x;W[i*3+1]=tA.y;W[i*3+2]=tA.z}
    const seeds=Array.from({length:v.c.statue?34:24},()=>{const i=(Math.random()*N|0)*3;return V(W[i],W[i+1],W[i+2])}),cells=seeds.map(()=>[[],[]]),crown=[[],[]];
    const near=(x,y,z)=>{let b=0,d=1e9;for(let k=0;k<seeds.length;k++){const q=seeds[k],e=(q.x-x)**2+(q.y-y)**2+(q.z-z)**2;if(e<d){d=e;b=k}}return b};
    for(const G of g.groups){const mat=m.material[G.materialIndex];if(mat.isMeshBasicMaterial)continue;for(let t=G.start;t<G.start+G.count;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];const o=cells[near((W[a*3]+W[b*3]+W[c*3])/3,(W[a*3+1]+W[b*3+1]+W[c*3+1])/3,(W[a*3+2]+W[b*3+2]+W[c*3+2])/3)];for(const q of [a,b,c]){o[0].push(W[q*3],W[q*3+1],W[q*3+2]);o[1].push(uv.getX(q),uv.getY(q))}}}
    const body=mats[v.c.tex].shard,p0=v.o.position;
    const spawn=(P,U,mat,whole)=>{if(P.length<27)return;const c=V();for(let i=0;i<P.length;i+=3){c.x+=P[i];c.y+=P[i+1];c.z+=P[i+2]}c.multiplyScalar(3/P.length);let rad=0;for(let i=0;i<P.length;i+=3){P[i]-=c.x;P[i+1]-=c.y;P[i+2]-=c.z;rad+=Math.hypot(P[i],P[i+1],P[i+2])}rad=rad*3/P.length;
      if(!whole){const k=new T.IcosahedronGeometry(rad*.72,0).attributes.position;for(let i=0;i<k.count;i++){P.push(k.getX(i)*rand(.8,1),k.getY(i),k.getZ(i));U.push(U[0],U[1])}}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.computeVertexNormals();const o=new T.Mesh(q,mat);o.castShadow=true;o.position.copy(c);S.add(o);
      const out=c.clone().sub(p0).setY(0);shards.push({o,r:Math.max(.08,rad*.6),v:V(out.x*rand(2,4)+dir.x*rand(1,4.5),rand(1,3.5)+c.y*1.3,out.z*rand(2,4)+dir.z*rand(1,4.5)).multiplyScalar(power),w:V(rand(-8,8),rand(-8,8),rand(-8,8)),t:0,life:rand(2.6,3.6),gold:whole})};
    for(const [P,U] of cells)spawn(P,U,body);
    v.o.visible=false}
  const settle=dt=>{patter-=dt;for(let i=shards.length;i--;){const s=shards[i],p=s.o.position;s.t+=dt;if(s.t>s.life){p.y-=dt*.9;if(s.t>s.life+.9){S.remove(s.o);s.o.geometry.dispose();shards.splice(i,1)}continue}
      s.v.y-=15*dt;p.addScaledVector(s.v,dt);const fl=(Math.abs(p.x)<9.3&&Math.abs(p.z)<9.3?0:-.75)+s.r;if(p.y<fl){p.y=fl;if(s.v.y<-1.2&&patter<=0){s.soft?sfx.tap():sfx.bit(Math.min(1,-s.v.y/7),s.r);patter=.03}s.v.y*=-.32;if(Math.abs(s.v.y)<.5)s.v.y=0;s.v.x*=.62;s.v.z*=.62;s.w.multiplyScalar(.5)}
      s.o.rotation.x+=s.w.x*dt;s.o.rotation.y+=s.w.y*dt;s.o.rotation.z+=s.w.z*dt}};
  let slowmo=1;
  // ---- magic deaths: a different one each time ----
  const ink=(v,o)=>{const u=mats[v.c.tex].crack.userData.u;for(const k in o)o[k]?.isColor?u[k].value.copy(o[k]):u[k].value=o[k];return u};
  const calmInk=()=>{for(const k of ['sun','thorn'])Object.assign(mats[k].crack.userData.u,{}),['uCrack','uCut','uPet','uRise'].forEach(n=>mats[k].crack.userData.u[n].value=0)};
  const bakeHat=(v,power=1)=>{const g=v.mesh.geometry,h=g.userData.hat;if(!h||v.bare)return;v.bare=true;v.o.updateMatrixWorld(true);v.mesh.skeleton.update();const ix=g.index.array,G=g.groups[0],a=G.start+G.count-h,P=[],U=[],pos=g.attributes.position,uv=g.attributes.uv,m=v.mesh,c=V();
    for(let t=a;t<a+h;t++){const i=ix[t];tA.fromBufferAttribute(pos,i);m.applyBoneTransform(i,tA);tA.applyMatrix4(m.matrixWorld);P.push(tA.x,tA.y,tA.z);U.push(uv.getX(i),uv.getY(i));c.add(tA)}c.multiplyScalar(1/h);for(let i=0;i<P.length;i+=3){P[i]-=c.x;P[i+1]-=c.y;P[i+2]-=c.z}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.computeVertexNormals();const o=new T.Mesh(q,mats[v.c.tex].hat);o.castShadow=true;o.position.copy(c);S.add(o);
    const n=new T.BufferGeometry();for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);n.setIndex(g.index);g.groups.forEach((x,i)=>n.addGroup(x.start,i?x.count:x.count-h,x.materialIndex));m.geometry=n;
    shards.push({o,r:.26,v:V(rand(-1.4,1.4),rand(4,5.5)*power,rand(-1.4,1.4)),w:V(rand(-3,3),rand(-7,7),rand(-3,3)),t:0,life:3.8,soft:true})};
  // birds of light: small paper-thin wings, one draw call
  const BN=44,birdG=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.2, 0,0,-.16, .42,.0,-.1, 0,0,.2, -.42,0,-.1, 0,0,-.16, 0,0,.3, .05,0,.1, -.05,0,.1, 0,0,-.12, .1,0,-.32, -.1,0,-.32],3));return g})(),birdU={t:{value:0}},birdM=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
  birdM.onBeforeCompile=k=>{k.uniforms.uT=birdU.t;k.vertexShader='uniform float uT;\n'+k.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=abs(position.x)*sin(uT*17.+instanceMatrix[3].x*3.+instanceMatrix[3].z*5.)*1.05;')};
  const birds=new T.InstancedMesh(birdG,birdM,BN);birds.frustumCulled=false;birds.visible=false;S.add(birds);
  const flock=(p,c)=>{const L=Array.from({length:BN},()=>({a:rand(0,6.28),r:rand(.1,.7),h:rand(.2,2.4),s:rand(.55,1.15),v:rand(1.7,3.4)*pick([1,1,-1]),u:rand(1.6,4.4),d:rand(0,.25),g:rand(1.4,3)})),m=new T.Object3D(),q=V(),n=V();birds.visible=true;birdM.color.set(c).multiplyScalar(1.7);sfx.birds();
    const w=(b,t,o)=>{const a=b.a+b.v*t*1.4,r=b.r+t*t*b.g+t*.7;return o.set(p.x+Math.cos(a)*r,p.y+b.h+b.u*t+t*t*1.2,p.z+Math.sin(a)*r)};
    tween(2.4,k=>{const t=k*2.4;birdU.t.value=t;L.forEach((b,i)=>{const s=Math.max(0,t-b.d);w(b,s,q);w(b,s+.05,n);m.position.copy(q);m.lookAt(n);m.scale.setScalar(b.s*Math.min(1,s*6)*(1-Math.max(0,k-.65)/.35));m.updateMatrix();birds.setMatrixAt(i,m.matrix)});birds.instanceMatrix.needsUpdate=true;if(Math.random()<.7)spr('fx_star',w(pick(L),t,n),V(0,-.4,0),{life:.5,a:.3,b:.03,color:c});if(k>=1)birds.visible=false},true)};
  const portal=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);for(let i=0;i<5;i++)for(let k=0;k<70;k++){const t=k/70,a=i*1.257+t*5.2,r=12+t*106;g.globalAlpha=Math.sin(t*Math.PI)*.5;g.fillStyle='#fff';g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,3+9*(1-t),0,7);g.fill()}g.globalAlpha=1;const q=g.createRadialGradient(0,0,0,0,0,60);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-64,-64,128,128);const m=new T.Mesh(new T.PlaneGeometry(4.4,4.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);return m})();
  // jagged light from the ceiling or from a staff
  const zapM=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
  const zap=(a,b,c,d=.42,w=.13)=>{const line=(a,b,w,n)=>{const P=[],L=a.distanceTo(b),side=b.clone().sub(a).cross(cam.position.clone().sub(a)).normalize(),up=side.clone().cross(b.clone().sub(a).normalize());let p0=null;for(let i=0;i<=n;i++){const t=i/n,q=a.clone().lerp(b,t),j=i&&i<n?L*.055:0;q.addScaledVector(side,rand(-j,j)).addScaledVector(up,rand(-j,j));const e=w*(1-.5*t);if(p0){const s=p0.e,A=p0.q;for(const [o,sg,ww] of [[A,1,s],[A,-1,s],[q,1,e],[A,-1,s],[q,-1,e],[q,1,e]])P.push(o.x+side.x*sg*ww,o.y+side.y*sg*ww,o.z+side.z*sg*ww)}p0={q,e};if(w>.06&&i>1&&i<n-1&&Math.random()<.35)P.push(...line(q,q.clone().add(V(rand(-1.6,1.6),rand(-1.6,.3),rand(-1.6,1.6))),w*.4,4))}return P};
    const g=new T.BufferGeometry(),m=zapM.clone(),o=new T.Mesh(g,m);m.color.set(c).lerp(new T.Color(0xffffff),.45).multiplyScalar(2);o.frustumCulled=false;S.add(o);let n=-1;const set=()=>g.setAttribute('position',new T.Float32BufferAttribute(line(a,b,w,13),3));set();return tween(d,t=>{const k=t*7|0;if(k!=n){n=k;set()}m.opacity=(1-t)**.7*(k%2?.65:1);if(t>=1){S.remove(o);g.dispose();m.dispose()}},true)};
  const STONEC=[new T.Color(0xb9b4a8),new T.Color(0x5b564e)],ICE=[new T.Color(0xe6fbff),new T.Color(0x4fa6dc)];
  const WAYS=['embers','stone','ice','toad','vortex','birds'];let bag=[];const wayFor=k=>{if(!bag.length)bag=[...WAYS].sort(()=>Math.random()-.5);const like={3:'vortex',4:'stone',5:'toad'}[k],i=bag.indexOf(like);return bag.splice(i>=0&&Math.random()<.6?i:0,1)[0]};
  const DIE={
    async embers(v,b,c){sfx.burn();const u=ink(v,{uRise:1,uGlow:new T.Color(0xff7a1a)});v.play('Death_B',{fade:.1,once:true,speed:.8});const H=v.c.h*v.k;let hat=false;await tween(1.25,t=>{u.uCut.value=t;const y=t*H;for(let i=0;i<3;i++){const a=rand(0,6.28),r=rand(.1,.55)*(1-t*.5);spr('fx_star',V(b.x+Math.cos(a)*r,y+rand(-.1,.3),b.z+Math.sin(a)*r),V(rand(-.5,.5),rand(1,3.2),rand(-.5,.5)),{life:rand(.5,1.1),a:.42,b:.04,color:pick([0xffa040,0xff6a1a,0xffd27a])})}if(Math.random()<.35)spr('fx_flame',V(b.x+rand(-.4,.4),y+.2,b.z+rand(-.4,.4)),V(0,1.4,0),{life:.4,a:.9,b:.3,color:0xffa040});flashL.color.set(0xff8a30);flashL.position.set(b.x,y+.6,b.z);flashL.intensity=26;if(t>.72&&!hat){hat=true;bakeHat(v,.5)}},true);v.o.visible=false;puff(b,7);spr('fx_glow',b.clone().setY(1.2),V(0,1.6,0),{life:1.2,a:1.2,b:.2,color:c})},
    async stone(v,b,c,dir){sfx.petrify();const u=ink(v,{uA:STONEC[0],uB:STONEC[1],uGlow:new T.Color(c)});await tween(.75,t=>{u.uPet.value=t;for(let i=0;i<2;i++)spr('fx_star',V(b.x+rand(-.5,.5),t*2.6,b.z+rand(-.5,.5)),V(0,.3,0),{life:.3,a:.35,b:.05,color:c})},true);u.uPet.value=2;await wait(.22);sfx.crack();await tween(.42,t=>{u.uCrack.value=t;v.o.position.x=b.x+rand(-.03,.03);v.o.position.z=b.z+rand(-.03,.03)},true);chips(v,STONEC,2);flash(b.clone().setY(1.3),c,360);breakUp(v,dir,1);shatter(b,0,26);sfx.crash();shake(.3);scar(b);puff(b,16)},
    async ice(v,b,c,dir){sfx.frost();const u=ink(v,{uA:ICE[0],uB:ICE[1],uGlow:new T.Color(0x9fe4ff)});await tween(.7,t=>{u.uPet.value=t;for(let i=0;i<2;i++)spr('fx_smoke',V(b.x+rand(-.7,.7),rand(0,t*2.4),b.z+rand(-.7,.7)),V(rand(-.4,.4),-.2,rand(-.4,.4)),{life:.7,a:.4,b:1.2,color:0xc6efff,add:false,o:.4})},true);u.uPet.value=2;await wait(.35);chips(v,ICE,2,true);flash(b.clone().setY(1.3),0xaee8ff,520);sparks(b.clone().setY(1.3),0xcff4ff,34);breakUp(v,dir,1.15);sfx.shatter();ringOut(b,0xaee8ff,3.8);shake(.26);puff(b,6)},
    async toad(v,b,c){sfx.magic();const u=v.inn.scale;let r=0;await tween(.5,t=>{v.inn.rotation.y=t*t*14;u.set(1+.25*Math.sin(t*20)*t,1-.35*t,1+.25*Math.cos(t*20)*t);spr('fx_star',V(b.x+rand(-.8,.8),rand(.1,2.4),b.z+rand(-.8,.8)),V(0,1,0),{life:.4,a:.5,b:.05,color:c})},true);bakeHat(v,.9);v.o.visible=false;sfx.poof();for(let i=0;i<16;i++)spr('fx_smoke',V(b.x+rand(-.5,.5),rand(.2,1.9),b.z+rand(-.5,.5)),V(rand(-1.2,1.2),rand(.2,1.4),rand(-1.2,1.2)),{life:rand(.6,1.1),a:.7,b:2.3,color:pick([0xd9f2c0,0xf2e6ff,0xffffff]),add:false,o:.6});sparks(b.clone().setY(1),c,18);
      const f=toad();f.position.copy(b);const s=b.x>=0?1:-1,e=epoch;(async()=>{await wait(.55);sfx.croak();await tween(.3,t=>f.scale.set(1.5+.2*Math.sin(t*9),1.5-.15*Math.sin(t*9),1.5));let p=b.clone();for(let i=0;p.x*s<10.2&&i<9;i++){const q=p.clone().add(V(s*rand(1.5,1.9),0,rand(-.4,.4)));if(Math.abs(q.x)>9.4)q.y=-.7;f.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);sfx.hop();await tween(.36,t=>{f.position.lerpVectors(p,q,t);f.position.y+=Math.sin(t*Math.PI)*.95;f.rotation.x=-.5+t},true);f.rotation.x=0;await tween(.13,t=>f.scale.set(1.5+.3*Math.sin(t*3.1),1.5-.4*Math.sin(t*3.1),1.5));p=q}sfx.croak();await wait(.4);for(let i=0;i<5;i++)spr('fx_smoke',f.position,V(rand(-.6,.6),rand(.2,.8),rand(-.6,.6)),{life:.6,a:.4,b:1.3,color:0xd9f2c0,add:false,o:.6});S.remove(f)})();await wait(.55)},
    async vortex(v,b,c){sfx.vortex();const m=portal;m.material.color.set(c).multiplyScalar(1.3);m.position.set(b.x,4.3,b.z);m.visible=true;v.play('Death_B',{fade:.1,once:true,speed:1.4});let hat=false;const u=ink(v,{uGlow:new T.Color(c)});await tween(1.35,t=>{const e=t*t;m.scale.setScalar(Math.min(1,t*4)*(t>.85?(1-t)/.15:1)+.001);m.rotation.z=-t*16;v.inn.rotation.y=e*22;v.rise=e*4;const k=Math.max(.02,1-e*.98);v.inn.scale.set(k,1+Math.sin(t*Math.PI)*.75-e*.6,k);if(t>.55)u.uCut.value=(t-.55)*1.3;for(let i=0;i<2;i++){const a=rand(0,6.28),r=rand(.6,2);spr('fx_star',V(b.x+Math.cos(a)*r,rand(.1,3),b.z+Math.sin(a)*r),V(-Math.cos(a)*r*1.6-Math.sin(a)*2,3,-Math.sin(a)*r*1.6+Math.cos(a)*2),{life:.5,a:.45,b:.05,color:c})}if(t>.3&&!hat){hat=true;bakeHat(v,.7)}},true);m.visible=false;v.o.visible=false;flash(V(b.x,4,b.z),c,420);spr('fx_glow',V(b.x,4.2,b.z),V(),{life:.4,a:4,b:.2,color:c});ringOut(b,c,3)},
    async birds(v,b,c){sfx.spellhit();const u=ink(v,{uGlow:new T.Color(c)});flash(b.clone().setY(1.4),c,420);await tween(.3,t=>{u.uCrack.value=t},true);bakeHat(v,.8);flock(b,c);beam(b,c,.7,2.2);ringOut(b,c,3.4);await tween(.5,t=>{u.uCut.value=t;v.rise=t*.7},true);v.o.visible=false;await wait(.5)}};
  const chips=(v,C,p,ice)=>{const s=mats[v.c.tex].shard,u=s.userData.u;u.uA.value.copy(C[0]);u.uB.value.copy(C[1]);u.uPet.value=p;s.roughness=ice?.08:.85;s.emissive.set(ice?0x1c5f8c:0)};
  const toadG=()=>gProto[7];const toad=()=>{const g=clone(toadG());g.scale.setScalar(1.5);S.add(g);loose.add(g);return g};const loose=new Set();
  async function kill(v,from,big,how){v.tag.visible=false;v.hit.removeFromParent();const s=v.o.position.clone(),dir=s.clone().sub(from).setY(0).normalize(),c=big?0xffd88a:how?.color||tint[v.dark^1];
    if(!big){v.play('Hit_A',{fade:.05,once:true});shake(.16);freeze=.06;await tween(.2,t=>{v.o.position.copy(s).addScaledVector(dir,.26*(1-(1-t)**2))})}calmInk();v.skin('crack');v.base.visible=false;const b=v.o.position.clone();let done=false;if(cine&&!big)orbit=1;
    if(big){sfx.vortex();const u=ink(v,{uGlow:new T.Color(0xffe2a0)});beam(b,0xffe2a0,2.2,3.4);await tween(1.3,t=>{v.rise=1.5*t*t*(3-2*t);v.inn.rotation.y=t*t*7;u.uCrack.value=t;for(let i=0;i<2;i++){const a=rand(0,6.28);spr('fx_star',V(b.x+Math.cos(a)*1.6,rand(0,3.5),b.z+Math.sin(a)*1.6),V(-Math.cos(a)*3,1.5,-Math.sin(a)*3),{life:.5,a:.5,b:.05,color:pick([0xffe2a0,tint[v.dark]])})}},true);zap(V(b.x+.6,13,b.z),b.clone().setY(2.6),0xffe2a0,.6,.24);sfx.zap();sfx.crash(true);shake(.6);flash(b.clone().setY(2.4),0xfff0c8,800);bakeHat(v,1.25);flock(b.clone().setY(1.2),tint[v.dark]);ringOut(b,0xfff0d8,6);if(cine){slowmo=.3;orbit=1}await tween(.45,t=>{u.uCut.value=t},true);slowmo=1;v.o.visible=false;scar(b);puff(b,18);await wait(1.7)}
    else await DIE[how?.way||wayFor(how?.by)](v,b,c,dir);
    calmInk();v.drop();if(!big)await wait(.28);orbit=0}
  const find=q=>{for(const p of pieces)if(p.q==q&&!p.gone)return p};
  const api={
    setDuel,cast,status,portrait,way(w){bag=Array(9).fill(w)},
    pieces,tween,wait,canvas:R.domElement,
    sync(b){epoch++;for(const j of [...jobs])jobs.delete(j);ctl.enabled=true;for(const p of [...pieces])p.drop();for(let q=0;q<120;q++)if(!(q&0x88)&&b[q])new Piece(b[q],q);for(const x of sp){x.s.visible=false;x.l=0}for(const x of shards){S.remove(x.o);x.o.geometry.dispose()}shards.length=0;calmInk();for(const f of loose)S.remove(f);loose.clear();birds.visible=portal.visible=false;slowmo=skip=1;clearSpells();gaze=null;freeze=orbit=0;for(const m of [...rings,...beams,...scars])m.visible=false},
    async move({from,to,cap,capAt,castle,promo}){const a=find(from),dst=at(to);if(!a)return;gaze=a.o.position;sfx.pan(dst.x/14*(side?-1:1));const e=epoch;
      if(castle){const r=find(castle[0]);await Promise.all([a.c.statue?a.walk(dst):a.leap(dst),(async()=>{await r.face(at(castle[1]));await(r.c.statue?r.leap(at(castle[1])):r.walk(at(castle[1])));r.q=castle[1];r.idle();await r.turn(r.home)})()]);a.q=to;a.idle();return}
      let save=null;
      if(cap){const v=find(capAt);v.gone=true;const p=v.o.position,d=a.o.position.distanceTo(p);const dir=p.clone().sub(a.o.position).setY(0).normalize();const stop=a.c.shot?Math.min(d,5):1.6;const spot=p.clone().addScaledVector(dir,-stop);
        const camW=zoomIn(d>stop+3?spot:a.o.position.clone(),p);await a.face(p);if(a.c.leap){save=await camW;await a.leap(spot)}else if(d>stop+.1){await a.walk(spot);save=await camW}else save=await camW;
        v.face(a.o.position);const spd=a.c.statue?1.05:1.25,kd=a.id&7,L=a.play(a.c.hit,{once:true,fade:.1,speed:spd}),tHit=a.c.at/spd;if(a.c.shot)sfx.magic();else sfx.whoosh();
        if(a.c.shot){const g=new T.Sprite(new T.SpriteMaterial({map:tx.fx_glow,color:hue(a),blending:T.AdditiveBlending,depthWrite:false}));S.add(g);await tween(tHit+.25,t=>{g.position.copy(orbAt(a));g.scale.setScalar(.3+2.4*t*t);for(let i=0;i<2;i++){const o=V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(1.1);spr('fx_star',g.position.clone().add(o),o.multiplyScalar(-3),{life:.3,a:.3,b:.05,color:hue(a)})}},true);S.remove(g)}else await wait(tHit);
        if(a.c.shot)await shoot(a,v);else{kd==4?sfx.stomp(1):sfx.spellhit();ringOut(p,hue(a),kd==4?4.4:3);flash(p.clone().setY(1.3),hue(a),320);shake(kd==4?.4:.15);if(kd==4)puff(p,14)}
        sparks(p.clone().setY(1.1),hue(a));await kill(v,a.o.position,false,{by:kd,color:hue(a)})}
      else if(!a.c.leap)await a.face(dst);
      if(a.c.leap&&!cap){await a.face(dst);await a.leap(dst)}else await a.walk(dst);
      a.set(to);if(promo){const pos=dst.clone().setY(1);sparks(pos,0xffe27a,26);spr('fx_magic',pos,V(),{life:.9,a:1,b:6,color:0xffe27a});sfx.promote();a.drop();const n=new Piece(promo,to);n.rise=-3.2;beam(pos,0xffe2a0,2,3.6);ringOut(pos,0xffe2a0,5);flash(pos,0xffe2a0,500);await tween(1.1,t=>{n.rise=-3.2*(1-t);if(Math.random()<.6)trail(pos.x+rand(-.8,.8),pos.z+rand(-.8,.8),1)});sfx.stomp(1);shake(.2);n.play(n.dark?'Taunt':'Cheer',{once:true});await wait(1);n.idle();await zoomOut(save);return}
      a.idle();await Promise.all([a.turn(a.home),zoomOut(save)])},
    intro(){sfx.rise();const e=[...pieces];for(const p of e){const d=(p.dark?p.q>>4==7?1:0:p.q>>4==0?1:0)*.45+Math.abs((p.q&7)-3.5)*.1;p.rise=-3.2;p.tag.visible=false;wait(.05+d).then(()=>tween(1.25,t=>{p.rise=-3.2*(1-t);if(Math.random()<.12)trail(p.o.position.x+rand(-.8,.8),p.o.position.z+rand(-.8,.8),1);if(t>=1){p.tag.visible=badges;shake(.03);puff(p.o.position,2)}}))}tween(2,t=>{shake(.035*Math.sin(t*Math.PI))})},
    async finale(win,kq){const k=find(kq);if(k&&win>=0){const s=await zoomIn(k.o.position.clone().add(V(0,0,1)),k.o.position);for(const p of pieces)if(p.dark==win)p.play('Cheer',{speed:rand(.85,1.15)});if(wiz){wiz[win].act('Cheer',3);wiz[win^1].act('Hit_A',1)}k.gone=true;wait(2.6).then(()=>{for(const p of pieces)if(p.dark!=win&&p!==k)wait(rand(0,.9)).then(()=>{sfx.stomp(.35);tween(.7,t=>{p.lean=.3*t;p.rise=-.22*t})})});const d=k.play('Death_B',{once:true});await wait(Math.min(d,1.05));await kill(k,k.o.position.clone().add(V(0,0,k.dark?-1:1)),true);await wait(.6);await zoomOut(s)}},
    marks({last,sel,check,hint,moves=[],aim}={}){capM.color.set(aim?0xe0a020:0xe8261c);moveM.color.set(aim?0xe0a020:0x0c9c69);const put=(m,q)=>{m.visible=q!=null&&q>=0;if(m.visible){const p=at(q);m.position.x=p.x;m.position.z=p.z}};for(const p of pieces)if(!p.gone){if(p.q===sel){if(!p.lift){p.lift=.42;const q=p.o.position;gaze=q;spr('fx_glow',V(q.x,1.6,q.z),V(),{life:.5,a:1.2,b:3.4,color:tint[p.dark],o:.7});for(let i=0;i<6;i++)trail(q.x+rand(-.7,.7),q.z+rand(-.7,.7),.8)}}else p.lift=0}put(mk.from,last?.[0]);put(mk.to,last?.[1]);put(mk.sel,sel);put(mk.check,check);put(mk.hintA,hint?.[0]);put(mk.hintB,hint?.[1]);let d=0,c=0;for(const [q,x] of moves)put(x?caps[c++]:dots[d++],q);for(;d<dots.length;d++)dots[d].visible=false;for(;c<caps.length;c++)caps[c].visible=false},
    pick(x,y,good){const b=R.domElement.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera({x:(x-b.left)/b.width*2-1,y:1-(y-b.top)/b.height*2},cam);for(const h of r.intersectObjects([...pieces].filter(p=>!p.gone).map(p=>p.hit))){const q=h.object.userData.p.q;if(good(q))return q}const v=r.ray.intersectPlane(new T.Plane(V(0,1,0),0),V());if(!v)return-1;const f=Math.floor(v.x/2+4),k=Math.floor(4-v.z/2);return f<0||f>7||k<0||k>7?-1:k*16+f},
    setSide(s,snap){side=s;return goHome(snap)},setView(v){view=v;for(const p of pieces)p.tag.scale.setScalar(v=='top'?1.25:.72);return goHome()},get view(){return view},setBadges(b){badges=b;for(const p of pieces)p.tag.visible=b&&!p.gone},setCine(b){cine=b},setSpeed(s){time=s},hurry(){skip=4},calm(){skip=1},
    get info(){return{calls:R.info.render.calls,tris:R.info.render.triangles,ctl:ctl.enabled,jobs:jobs.size}},step
  };
  new ResizeObserver(()=>{const r=cam.position.distanceTo(ctl.target)/home.r;const busy=!ctl.enabled;fit();if(!busy)cam.position.sub(ctl.target).setLength(home.r*Math.min(1.5,r)).add(ctl.target);render()}).observe(host);
  let clock=0;const wp=V();
  function step(raw,draw=true){if(freeze>0)freeze-=raw;const dt=raw*time*skip*slowmo*(freeze>0?.04:1);clock+=raw;settle(dt);
    for(const j of [...jobs]){if(j.e!=epoch){jobs.delete(j);continue}j.t+=dt;const k=Math.min(1,j.t/j.d);j.f(j.lin?k:k*k*(3-2*k));if(k>=1){jobs.delete(j);j.res()}}
    for(const p of pieces){p.mix.update(dt);p.hover+=(p.lift-p.hover)*Math.min(1,raw*9);p.inn.position.y=p.rise+p.hover+(p.hover>.05?Math.sin(clock*2.6)*.05:0);p.rig.rotation.x=p.lean;p.base.rotation.x=p.lean*.5;
      if(p.look){let w=0;if(gaze&&!p.gone){const dx=gaze.x-p.o.position.x,dz=gaze.z-p.o.position.z;if(dx*dx+dz*dz>1){w=Math.atan2(dx,dz)-p.o.rotation.y;w=((w+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const lim=(p.id&7)==2?.4:.95;w=Math.abs(w)>2.2?0:Math.max(-lim,Math.min(lim,w))}}p.gz+=(w-p.gz)*Math.min(1,raw*3.2);p.look.rotation.y=p.gz}}
    flashL.intensity*=Math.pow(.0025,raw);if(orbit&&!ctl.enabled){const q=cam.position.clone().sub(ctl.target).applyAxisAngle(V(0,1,0),raw*.16).multiplyScalar(1-raw*.05);cam.position.copy(ctl.target).add(q);cam.lookAt(ctl.target)}
    cs.forEach((c,i)=>{if(c.l>0){c.l-=dt;c.v.y-=14*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<.1&&c.v.y<0){c.p.y=.1;c.v.y*=-.35;c.v.x*=.6;c.v.z*=.6;c.w.multiplyScalar(.6)}c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;dm.position.copy(c.p);dm.rotation.copy(c.r);dm.scale.setScalar(c.s*Math.min(1,Math.max(0,c.l*3)))}else{dm.position.set(0,-9,0);dm.scale.setScalar(0)}dm.updateMatrix();chunk.setMatrixAt(i,dm.matrix)});chunk.instanceMatrix.needsUpdate=true;
    for(const x of sp)if(x.l>0){x.l-=dt;const k=1-Math.max(0,x.l)/x.m;x.s.position.addScaledVector(x.v,dt);x.v.multiplyScalar(1-2*Math.min(.4,dt));x.s.scale.setScalar(x.a+(x.b-x.a)*k);x.s.material.opacity=x.o*(1-k*k);if(x.l<=0)x.s.visible=false}
    people(dt,clock);
    fl.forEach((s,i)=>{const f=Math.sin(clock*11+i*2)*.1+Math.sin(clock*23+i)*.07;const k=s.userData.k;s.scale.set((1.5+f)*k,(2+f*2.5)*k,1)});torches.forEach((l,i)=>l.intensity=150+Math.sin(clock*9+i*3)*12+Math.sin(clock*21+i)*9);
    magic.ring.rotation.z+=dt*.03;magic.ring.material.opacity=.55+Math.sin(clock*.9)*.15;{const a=magic.motes.geometry.attributes.position;for(let i=0;i<a.count;i++){a.array[i*3+1]+=dt*(.12+(i%5)*.04);a.array[i*3]+=Math.sin(clock*.4+i)*dt*.15;if(a.array[i*3+1]>9.500)a.array[i*3+1]=.2}a.needsUpdate=true}
    capM.opacity=.65+Math.sin(clock*5)*.2;mk.hintA.material.opacity=mk.hintB.material.opacity=capM.opacity;
    if(ctl.enabled)ctl.update();
    walls.forEach((g,i)=>{wp.set(0,0,-1).applyAxisAngle(V(0,1,0),g.rotation.y);g.visible=cam.position.dot(wp)<10&&view!='top'||cam.position.dot(wp)<2});
    if(!draw)return;let ox=0,oy=0;if(shk>.005){ox=rand(-shk,shk);oy=rand(-shk,shk);shk*=Math.pow(.02,raw);cam.position.x+=ox;cam.position.y+=oy}render();cam.position.x-=ox;cam.position.y-=oy}
  let prev=0,slow=0,n=0,lvl=0;api.loop=true;
  const frame=t=>{requestAnimationFrame(frame);if(!api.loop)return;const raw=(t-prev)/1000;prev=t;step(Math.min(.06,Math.max(0,raw)));
    if(raw<.5){slow+=raw;if(++n==90){if(slow/n>.034&&lvl<3){lvl++;if(lvl==1){dpr=Math.min(1,dpr);R.setPixelRatio(dpr);fit()}else if(lvl==2)glowOn=false;else{R.shadowMap.enabled=false;key.castShadow=false;S.traverse(o=>{if(o.material)for(const m of [].concat(o.material))m.needsUpdate=true})}}slow=n=0}}};
  // build the crack and rubble shaders now, so the first capture doesn't stutter
  {const w=[1,9].map(i=>new Piece(i,0));for(const p of w)p.skin('crack');birds.visible=portal.visible=true;const b=[0,1].map(i=>{const m=new T.Mesh(baseG,mats[i?'thorn':'sun'].shard);S.add(m);return m});R.compile(S,cam);for(const p of w)p.drop();for(const m of b)S.remove(m);birds.visible=portal.visible=false}
  goHome(true);requestAnimationFrame(frame);return api}
