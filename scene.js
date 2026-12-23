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
const CAST={ // who plays which piece: model, meshes to keep, borrowed gear, size, attack
 1:{file:'Rogue',tex:'rogue',keep:/Rogue_(?!Cape)|^Knife$/,s:.62,hit:'1H_Melee_Attack_Stab',at:.62},
 2:{file:'Knight',tex:'knight',keep:/Knight_|^1H_Sword$|Badge_Shield/,s:.72,hit:'1H_Melee_Attack_Slice_Diagonal',at:.45,leap:true},
 3:{file:'Rogue_Hooded',tex:'rogue',keep:/Rogue_|2H_Crossbow/,s:.74,hit:'2H_Ranged_Shoot',at:.12,shot:'bolt'},
 4:{file:'Barbarian',tex:'barbarian',keep:/Barbarian_(?!Round)|2H_Axe/,s:.8,hit:'2H_Melee_Attack_Chop',at:.8,idle:'2H_Melee_Idle'},
 5:{file:'Mage',tex:'mage',keep:/Mage_|2H_Staff/,s:.86,hit:'Spellcast_Shoot',at:.36,shot:'spell',color:0x7fd8ff},
 6:{file:'Knight',tex:'knight',keep:/Knight_(?!Helmet)|2H_Sword/,s:.88,hit:'2H_Melee_Attack_Chop',at:.8,crown:true,idle:'2H_Melee_Idle'},
 9:{file:'Skeleton_Minion',tex:'skeleton',keep:/Minion/,gear:[['handslot.r','Skeleton_Blade']],s:.64,hit:'1H_Melee_Attack_Chop',at:.5},
 10:{file:'Skeleton_Warrior',tex:'skeleton',keep:/Warrior_(?!Cloak)/,gear:[['handslot.r','Skeleton_Blade'],['handslot.l','Skeleton_Shield_Small_A']],s:.72,hit:'1H_Melee_Attack_Slice_Diagonal',at:.45,leap:true},
 11:{file:'Skeleton_Rogue',tex:'skeleton',keep:/Rogue/,gear:[['handslot.r','Skeleton_Crossbow']],s:.74,hit:'2H_Ranged_Shoot',at:.12,shot:'bolt'},
 12:{file:'Skeleton_Warrior',tex:'skeleton',keep:/Warrior/,gear:[['handslot.r','Skeleton_Axe'],['handslot.l','Skeleton_Shield_Large_A']],s:.82,hit:'1H_Melee_Attack_Chop',at:.5},
 13:{file:'Skeleton_Mage',tex:'skeleton',keep:/Mage/,gear:[['handslot.r','Skeleton_Staff']],s:.86,hit:'Spellcast_Shoot',at:.36,shot:'spell',color:0xff5fa8},
 14:{file:'Skeleton_Warrior',tex:'skeleton',keep:/Warrior_(?!Helmet)/,gear:[['handslot.r','Skeleton_Axe']],s:.88,hit:'1H_Melee_Attack_Chop',at:.5,crown:true}};
// The grand statues: sculpts made for this game (assets/statues.json), with their own strikes.
const GRAND={1:{s:.95,hit:'Slam',at:.5},2:{s:.86,hit:'Lance',at:.5,leap:true},3:{s:.88,hit:'Cast',at:.42,shot:'spell',color:0xffe08a},4:{s:.88,hit:'Fists',at:.62},5:{s:.92,hit:'Cast',at:.42,shot:'spell',color:0x7fd8ff},6:{s:.93,hit:'Sword',at:.66,crown:true}};
for(const k of [1,2,3,4,5,6])GRAND[k+8]={...GRAND[k]};GRAND[11].color=0xb46bff;GRAND[13].color=0xff5fa8;
for(const k in GRAND)Object.assign(GRAND[k],{statue:true,tex:k>8?'thorn':'sun'});
const ALIAS={Idle:'Idle',Idle_B:'Idle','2H_Melee_Idle':'Idle',Walking_A:'Walk',Walking_D_Skeletons:'Walk',Running_A:'Walk',Taunt:'Cheer',Jump_Full_Long:'Jump'};
const at=q=>V(((q&7)-3.5)*2,0,(3.5-(q>>4))*2);

export async function createScene(host,progress){
  const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(dpr);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;host.append(R.domElement);
  const S=new T.Scene();S.background=new T.Color(0x0e0b16);S.fog=new T.Fog(0x120d1c,40,95);
  const cam=new T.PerspectiveCamera(36,1,.5,260),ctl=new OrbitControls(cam,R.domElement);
  ctl.enableDamping=true;ctl.enablePan=false;ctl.maxPolarAngle=1.36;ctl.minPolarAngle=.02;ctl.minDistance=10;ctl.target.set(0,.4,0);
  // Moonlight fills the hall, one warm lamp pools on the board, and each house lights its own end.
  S.add(new T.HemisphereLight(0x8fa0e0,0x2a1a22,.85));
  const key=new T.SpotLight(0xffdca6,1650,60,.52,.75,1.9);key.position.set(7,25,9);key.target.position.set(0,0,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.near=12;key.shadow.camera.far=42;key.shadow.bias=-.0004;key.shadow.normalBias=.03;S.add(key,key.target);
  const moon=new T.DirectionalLight(0x7f9cff,.95);moon.position.set(-14,12,-10);S.add(moon);
  const endL=[1,-1].map(d=>{const l=new T.PointLight(d>0?0x7fb8ff:0xff5fa8,55,17,1.7);l.position.set(0,7.5,d*13.5);S.add(l);return l});
  {const e=new T.Scene(),box=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};box(0x1a1626,1,0,0,0,30,20,30);box(0xffc27a,14,6,9,4,5,.2,5);box(0x7f9cff,5,-14,4,-6,.2,7,5);for(const [x,z] of [[13,9],[13,-9],[-13,9],[-9,-14],[9,-14]])box(0xff9440,16,x,1,z,.7,1.600,.7);const g=new T.PMREMGenerator(R);S.environment=g.fromScene(e,.03).texture;S.environmentIntensity=.55;g.dispose()}
  // glow around flames, runes and spells; dropped first if a device struggles
  const comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})),bloom=new UnrealBloomPass(new T.Vector2(4,4),.42,.55,.92);comp.addPass(new RenderPass(S,cam));comp.addPass(bloom);comp.addPass(new OutputPass());let glowOn=true;
  const render=()=>glowOn?comp.render():R.render(S,cam);

  // ---- load ---- (each *_model.json is a .glb as base64, so it also loads on shared links)
  const files=[...new Set(Object.values(CAST).map(c=>c.file)),'anim_heroes','anim_skeletons','hall','arms'],texN=['knight','mage','barbarian','rogue','skeleton','dungeon','fx_magic','fx_star','fx_flame','fx_glow'];
  let done=0;const tick=()=>progress(++done/(files.length+texN.length+1));
  const gl={},tx={},GL=new GLTFLoader();
  let ST;await Promise.all([fetch('assets/statues.json').then(r=>{if(!r.ok)throw Error('statues '+r.status);return r.json()}).then(j=>{ST=j[0];tick()}),...files.map(async f=>{const r=await fetch(`assets/${f}_model.json`);if(!r.ok)throw Error(f+' '+r.status);const [{glb}]=await r.json();gl[f]=await GL.parseAsync(Uint8Array.from(atob(glb),c=>c.charCodeAt(0)).buffer,'');tick()}),
    ...texN.map(async f=>{const t=await new T.TextureLoader().loadAsync(`assets/${f}.png`);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;tx[f]=t;tick()})]);
  for(const k in tx)if(k.startsWith('fx'))tx[k].flipY=true;
  {const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.8)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);tx.fx_smoke=new T.CanvasTexture(c);tx.fx_glow=tx.fx_smoke}

  {const c=document.createElement('canvas');c.width=256;c.height=1;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,256,0);l.addColorStop(0,'#000');l.addColorStop(1,'#fff');g.fillStyle=l;g.fillRect(0,0,256,1);const t=new T.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=T.LinearFilter;tx.sun=tx.thorn=t}

  // ---- hall ----
  const prop={};gl.hall.scene.updateMatrixWorld(true);gl.hall.scene.traverse(o=>{if(o.isMesh){const g=o.geometry.clone().applyMatrix4(o.matrixWorld);for(const k in g.attributes)if(!/^(position|normal|uv)$/.test(k))g.deleteAttribute(k);const n=o.name.replace(/_\d+$/,m=>m);prop[n]=prop[n]?mergeGeometries([prop[n],g]):g}});
  const stone=new T.MeshStandardMaterial({map:tx.dungeon,roughness:.88,color:0x8d86a0});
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
  const torches=[[-11,-11],[11,-11],[-11,11],[11,11]].map(([x,z])=>{const l=new T.PointLight(0xff7a2c,120,19,1.8);l.position.set(x*1.25,4,z*1.25);S.add(l);return l});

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
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const p=new T.Mesh(new T.PlaneGeometry(34,34),new T.MeshBasicMaterial({map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.5}));p.rotation.x=-Math.PI/2;p.position.y=-.67;S.add(p);magic.ring=p;
    const sc=document.createElement('canvas');sc.width=64;sc.height=256;const h=sc.getContext('2d'),im=h.createImageData(64,256);for(let y=0;y<256;y++)for(let x=0;x<64;x++){const e=Math.sin(x/63*Math.PI)**1.6*(1-y/255)**1.3*Math.min(1,y/24);im.data.set([190,205,255,e*105],(y*64+x)*4)}h.putImageData(im,0,0);const st=new T.CanvasTexture(sc),sm=new T.MeshBasicMaterial({map:st,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
    walls.forEach(w=>{for(const x of [-8,8]){const k=new T.Mesh(new T.PlaneGeometry(3,15),sm);k.position.set(x,3.6,-H+5.6);k.rotation.x=-.92;w.add(k)}});
    const n=150,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=rand(-15,15);P[i*3+1]=rand(.5,9);P[i*3+2]=rand(-15,15)}const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(P,3));magic.motes=new T.Points(pg,new T.PointsMaterial({map:tx.fx_glow,color:0xffd9a0,size:.17,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}));S.add(magic.motes)}

  // ---- board ----
  // polished marble, painted once per colour with veins; each square shows a different patch
  const marble=(base,vein,cloud)=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,1024,1024);
    for(let i=0;i<90;i++){const x=rand(0,1024),y=rand(0,1024),R0=rand(60,240),q=g.createRadialGradient(x,y,0,x,y,R0);q.addColorStop(0,cloud);q.addColorStop(1,'transparent');g.globalAlpha=rand(.05,.2);g.fillStyle=q;g.fillRect(0,0,1024,1024)}
    g.strokeStyle=vein;for(let i=0;i<70;i++){let x=rand(-50,1074),y=rand(-50,1074),a=rand(0,6.3);g.globalAlpha=rand(.12,.6);g.lineWidth=rand(.6,3.2);g.beginPath();g.moveTo(x,y);for(let k=0;k<46;k++){a+=rand(-.42,.42);x+=Math.cos(a)*13;y+=Math.sin(a)*13;g.lineTo(x,y)}g.stroke()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
  for(const [d,t] of [[0,marble('#1d1a2b','#8d86b8','#40395e')],[1,marble('#dccfb2','#8f7650','#f6ecd4')]]){const gs=[];for(let r=0;r<8;r++)for(let f=0;f<8;f++)if((r+f)%2==d){const b=new T.BoxGeometry(1.985,.12,1.985),u=b.attributes.uv,ox=Math.random()*.75,oy=Math.random()*.75;for(let i=0;i<u.count;i++)u.setXY(i,ox+u.getX(i)*.24,oy+u.getY(i)*.24);b.translate((f-3.5)*2,-.06,(3.5-r)*2);gs.push(b)}
    const k=new T.Mesh(mergeGeometries(gs),new T.MeshStandardMaterial({map:t,roughness:.52,metalness:0}));k.receiveShadow=true;S.add(k)}
  {const m=new T.MeshStandardMaterial({color:0x3a2418,roughness:.5}),gold=new T.MeshStandardMaterial({color:0xd9a441,roughness:.35,metalness:.7});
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

  // ---- characters: each becomes one skinned mesh so 32 of them stay cheap ----
  const armG={};gl.arms.scene.updateMatrixWorld(true);gl.arms.scene.traverse(o=>{if(o.isMesh)(armG[o.name]??=[]).push(o.geometry)});
  const clips={};for(const [k,f] of [[0,'anim_heroes'],[1,'anim_skeletons']]){clips[k]={};for(const a of gl[f].animations)clips[k][a.name]=a}
  const bone=n=>T.PropertyBinding.sanitizeNodeName(n);
  // Stone look: marble or basalt worked out per pixel from the unposed position, so veins move with the statue. CRACK draws glowing fractures.
  const NOISE=`varying vec3 vSP;uniform float uCrack;uniform vec3 uA,uB,uGlow;
    float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    vec3 h33(vec3 p){return vec3(h3(p),h3(p+19.1),h3(p+47.7));}
    float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float edge(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 d=g+h33(i+g)-f;float l=length(d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return b-a;}`;
  const stoneMat=(t,dark,opt={})=>{const u={uCrack:{value:0},uA:{value:new T.Color(dark?0x64557c:0xe4dccb)},uB:{value:new T.Color(dark?0x251f31:0x75695c)},uGlow:{value:new T.Color(dark?0xff4fa0:0x59c8ff)}};
    const m=new T.MeshStandardMaterial({map:tx[t],roughness:dark?.45:.62,flatShading:!opt.statue||!!opt.shard,side:opt.shard?T.DoubleSide:T.FrontSide});if(opt.crack)m.defines={...m.defines,CRACK:1};m.userData.u=u;
    m.onBeforeCompile=k=>{Object.assign(k.uniforms,u);k.vertexShader='varying vec3 vSP;\n'+k.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSP=position;');
      k.fragmentShader=NOISE+'\n'+k.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),n1=vn(vSP*3.2)*.6+vn(vSP*8.5)*.4,ve=1.-smoothstep(0.,.055,abs(vn(vSP*2.1+n1*1.6)-.5));
        diffuseColor.rgb=mix(uB,uA,clamp(n1*.9+.25,0.,1.))*${opt.statue?'(.1+1.12*lum)':'(.42+.8*sqrt(lum))'}*(1.-ve*.38)*(.86+.2*vn(vSP*34.));
        float line=0.;
        #ifdef CRACK
        float ed=edge(vSP*2.7);line=1.-smoothstep(.0,.11*uCrack+.001,ed);diffuseColor.rgb*=1.-line*.9;
        #endif`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*line*uCrack*1.6;')};
    m.customProgramCacheKey=()=>'stone'+(opt.crack?'c':'')+(opt.statue?'s':'');return m};
  const mats={};const matFor=(t,dark)=>mats[t]??={paint:new T.MeshStandardMaterial({map:tx[t],roughness:.8,color:dark?0xb9a4d6:0xffffff}),stone:stoneMat(t,dark),crack:stoneMat(t,dark,{crack:1}),shard:stoneMat(t,dark,{shard:1})};
  for(const k of ['knight','mage','barbarian','rogue','skeleton']){const m=matFor(k,k=='skeleton'?1:0);m.paintShard=m.paint.clone();m.paintShard.side=T.DoubleSide}
  for(const k of ['sun','thorn']){const d=k=='thorn'?1:0;mats[k]={stone:stoneMat(k,d,{statue:1}),crack:stoneMat(k,d,{statue:1,crack:1}),shard:stoneMat(k,d,{statue:1,shard:1})}}
  let stoneOn=true,grand=true;const PLAIN=[0x7fd8ff,0xff5fa8],tint=[...PLAIN];
  const eye=new T.MeshBasicMaterial({color:0xff4f9a}),gold=new T.MeshStandardMaterial({color:0xffc23d,roughness:.3,metalness:.6,emissive:0x5a3300});
  const crownG=(()=>{const a=[new T.CylinderGeometry(.5,.46,.2,20,1,true)];a[0].translate(0,.1,0);const inner=a[0].clone();inner.scale(.93,1,.93);const ix=inner.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}a.push(inner);for(let i=0;i<8;i++){const c=new T.ConeGeometry(.12,.3,4);const t=i*Math.PI/4;c.translate(Math.sin(t)*.47,.32,Math.cos(t)*.47);a.push(c)}return mergeGeometries(a)})();
  const protos={};
  for(const id in CAST){const c=CAST[id],dark=id>8,root=clone(gl[c.file].scene);root.updateMatrixWorld(true);let sk=null;const ms=[];root.traverse(o=>{if(o.isMesh)ms.push(o);if(o.isSkinnedMesh)sk??=o.skeleton});
    const idx=n=>sk.bones.findIndex(b=>b.name==n),grp=[[],[],[]];
    const norm=(g,b,L)=>{g=g.clone();const n=g.attributes.position.count;for(const k in g.attributes)if(!/^(position|normal|uv|skinIndex|skinWeight)$/.test(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
      if(b!=null){g.applyMatrix4(sk.boneInverses[b].clone().invert().multiply(L));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(n*4).map((_,i)=>i%4?0:b),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(n*4).map((_,i)=>i%4?0:1),4))}
      else{g.setAttribute('skinIndex',new T.BufferAttribute(Uint16Array.from(g.attributes.skinIndex.array),4));const w=g.attributes.skinWeight,o=new Float32Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<4;j++)o[i*4+j]=w.getComponent(i,j);g.setAttribute('skinWeight',new T.BufferAttribute(o,4))}
      if(!g.index)g.setIndex([...Array(n).keys()]);const ix=g.index;g.setIndex(new T.BufferAttribute(Uint32Array.from(ix.array),1));return g};
    for(const m of ms){let nm=m.name;if(!c.keep.test(nm)&&!c.keep.test(m.parent.name))continue;const e=/Glow/.test(m.material.name)?1:0;
      if(m.isSkinnedMesh)grp[e].push(norm(m.geometry));else{let b=m.parent,L=m.matrix.clone();while(b&&!b.isBone){L.premultiply(b.matrix);b=b.parent}grp[e].push(norm(m.geometry,sk.bones.indexOf(b),L))}}
    for(const [b,n] of c.gear||[])for(const g of armG[n]||(()=>{throw Error('no gear '+n)})())grp[0].push(norm(g,idx(bone(b)),new T.Matrix4()));
    if(c.crown)grp[2].push(norm(crownG,idx('head'),new T.Matrix4().makeTranslation(0,dark?.88:.98,0)));
    for(const m of ms)m.removeFromParent();
    const use=[],mm=[matFor(c.tex,dark).stone,eye,gold],gs=[];grp.forEach((a,i)=>{if(a.length){gs.push(mergeGeometries(a));use.push(mm[i])}});
    const mesh=new T.SkinnedMesh(mergeGeometries(gs,true),use);mesh.name='body';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);mesh.bind(sk,new T.Matrix4());protos[id]=root}

  const glowM=[new T.MeshBasicMaterial({color:0x9fe6ff}),new T.MeshBasicMaterial({color:0xff5fa8})];const gProto={},gClips={};{const un=(b,C)=>new C(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer),glow=glowM,names=['body','head','armR','armL'];
    for(const id in GRAND){const d=ST[id],q=un(d.p,Uint16Array),N=q.length/3,P=new Float32Array(N*3),a=un(d.a,Uint8Array),b=un(d.b,Uint8Array),uv=new Float32Array(N*2),si=new Uint16Array(N*4),sw=new Float32Array(N*4);
      for(let i=0;i<N;i++){for(let j=0;j<3;j++)P[i*3+j]=d.lo[j]+(d.hi[j]-d.lo[j])*q[i*3+j]/65535;uv[i*2]=.002+a[i]/255*.996;uv[i*2+1]=.5;si[i*4]=b[i];sw[i*4]=1}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(un(d.n,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.setIndex(new T.BufferAttribute(un(d.i,Uint16Array),1));
      const use=[mats[GRAND[id].tex].stone,glow[id>8?1:0],gold],mm=[];let o=0;d.groups.forEach((n,i)=>{if(n){g.addGroup(o,n,mm.length);mm.push(use[i])}o+=n});
      const root=new T.Group(),bones=names.map(n=>{const k=new T.Bone();k.name=n;return k});root.add(bones[0]);for(let i=1;i<4;i++){bones[i].position.fromArray(d.pivots[names[i]]);bones[0].add(bones[i])}const look=new T.Object3D();look.name='look';look.position.copy(bones[1].position);bones[1].position.set(0,0,0);bones[0].add(look);look.add(bones[1]);root.updateMatrixWorld(true);
      const m=new T.SkinnedMesh(g,mm);m.name='body';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m);m.bind(new T.Skeleton(bones),new T.Matrix4());gProto[id]=root;GRAND[id].h=d.h;GRAND[id].piv=d.pivots}
    const D=Math.PI/180,rot=(b,t,v)=>new T.QuaternionKeyframeTrack(b+'.quaternion',t,v.flatMap(e=>new T.Quaternion().setFromEuler(new T.Euler(e[0]*D,(e[1]||0)*D,(e[2]||0)*D)).toArray())),pos=(t,v)=>new T.VectorKeyframeTrack('body.position',t,v.flat());
    const smooth=(b,t,v)=>{const T2=[],V2=[];for(let i=0;i<t.length-1;i++)for(let k=0;k<6;k++){const x=k/6,e=x*x*(3-2*x);T2.push(t[i]+(t[i+1]-t[i])*x);V2.push(v[i].map((a,j)=>a+((v[i+1][j]||0)-a)*e))}T2.push(t.at(-1));V2.push(v.at(-1));return rot(b,T2,V2.map(e=>[e[0],e[1]||0,e[2]||0]))};
    const clip=(n,...t)=>new T.AnimationClip(n,-1,t),z=[0,0,0];
    for(const id in GRAND){const k=id&7,horse=k==2,both=k==4;const C=gClips[id]={};
      C.Idle=clip('Idle',smooth('head',[0,1.6,3.4,5],[z,[horse?6:-2,7,0],[2,-7,0],z]),smooth('body',[0,2.5,5],[z,[0,0,.7],z]),smooth('armR',[0,2.5,5],[z,[k==6?0:-2,0,0],z]),smooth('armL',[0,2.5,5],[z,[both?-3:-1,0,0],z]),pos([0],[[0,0,0]]));
      C.Walk=clip('Walk',smooth('body',[0,.225,.45,.675,.9],horse?[z,[-5,0,0],z,[5,0,0],z]:[z,[2,3,4.5],[3,0,0],[2,-3,-4.5],z]),pos([0,.225,.45,.675,.9],[[0,0,0],[0,.07,0],[0,0,0],[0,.07,0],[0,0,0]]),smooth('head',[0,.45,.9],[z,[horse?9:2,0,0],z]),smooth('armR',[0,.45,.9],both?[[25,0,0],[-25,0,0],[25,0,0]]:[z,[-3,0,0],z]),smooth('armL',[0,.45,.9],both?[[-25,0,0],[25,0,0],[-25,0,0]]:[z,[-3,0,0],z]));
      C.Jump=clip('Jump',smooth('body',[0,.45,1,1.5,1.9,2.33],[z,[8,0,0],[horse?-22:-12,0,0],[horse?16:8,0,0],[4,0,0],z]),pos([0],[[0,0,0]]),smooth('head',[0,1,1.6,2.33],[z,[-10,0,0],[12,0,0],z]));
      C.Hit_A=clip('Hit_A',smooth('body',[0,.1,.5],[z,[-13,4,5],[-7,2,3]]),smooth('head',[0,.1,.5],[z,[-16,10,0],[-9,5,0]]));
      C.Death_B=clip('Death_B',smooth('body',[0,.35,.8,1.3,1.9],[z,[-9,0,6],[5,6,-8],[-6,-4,9],[4,0,-5]]),smooth('head',[0,.5,1,1.9],[z,[14,14,0],[-12,-12,0],[24,0,0]]),smooth('armR',[0,.6,1.2],[z,[-18,0,6],[-6,0,-4]]));
      const up=k==6?-125:both?-160:k==1?-14:-12;
      C.Cheer=clip('Cheer',smooth('armR',[0,.45,.9,1.5],[z,[up,0,0],[up*.8,0,0],z]),smooth('armL',[0,.45,.9,1.5],both?[z,[up,0,0],[up*.8,0,0],z]:[z,[-22,0,0],[-16,0,0],z]),smooth('body',[0,.45,.9,1.5],[z,[-4,0,2],[-3,0,-2],z]),pos([0,.3,.6,.9,1.5],[[0,0,0],[0,.09,0],[0,0,0],[0,.06,0],[0,0,0]]));
      C.Slam=clip('Slam',smooth('armR',[0,.36,.5,.8,1.2],[z,[-46,0,8],[58,0,-10],[50,0,-8],z]),smooth('body',[0,.36,.5,.8,1.2],[z,[-9,14,0],[15,-10,0],[12,-8,0],z]),pos([0],[[0,0,0]]));
      C.Lance=clip('Lance',smooth('armR',[0,.3,.5,.85,1.3],[z,[-20,0,4],[72,0,-6],[68,0,-6],z]),smooth('body',[0,.3,.5,.85,1.3],[z,[-12,0,0],[9,0,0],[6,0,0],z]),pos([0,.3,.5,.85,1.3],[[0,0,0],[0,.03,-.22],[0,0,.3],[0,0,.24],[0,0,0]]),smooth('head',[0,.3,.5,1.3],[z,[-14,0,0],[16,0,0],z]));
      C.Cast=clip('Cast',smooth('armR',[0,.28,.42,.8,1.2],k==5?[z,[34,0,0],[-24,0,0],[-18,0,0],z]:[z,[-26,0,6],[34,0,-4],[28,0,-4],z]),smooth('armL',[0,.28,.42,1.2],[z,[-8,0,-10],[-30,0,8],z]),smooth('body',[0,.28,.42,.8,1.2],[z,[-8,10,0],[9,-5,0],[7,-4,0],z]),pos([0,.28,.6,1.2],[[0,0,0],[0,.06,0],[0,.02,0],[0,0,0]]));
      C.Fists=clip('Fists',smooth('armR',[0,.44,.62,.9,1.4],[z,[-168,0,-6],[-48,0,-10],[-42,0,-8],z]),smooth('armL',[0,.44,.62,.9,1.4],[z,[-168,0,6],[-48,0,10],[-42,0,8],z]),smooth('body',[0,.44,.62,.9,1.4],[z,[-13,0,0],[19,0,0],[15,0,0],z]),pos([0,.44,.62,1.4],[[0,0,0],[0,.1,0],[0,0,.1],[0,0,0]]));
      C.Sword=clip('Sword',smooth('armR',[0,.46,.66,1,1.5],[z,[-165,0,0],[-52,0,0],[-46,0,0],z]),smooth('body',[0,.46,.66,1,1.5],[z,[-11,16,0],[14,-10,0],[11,-7,0],z]),pos([0],[[0,0,0]]))}}

  let house=null;const badge={};const badgeFor=id=>badge[id]??=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),dark=id>8;g.beginPath();g.arc(64,64,58,0,7);g.fillStyle=dark?'#3b1748':'#fbeed3';g.fill();g.lineWidth=7;g.strokeStyle=house?HOUSES[house[dark?1:0]].col:dark?'#ff7ab8':'#2c6fb0';g.stroke();g.translate(64-22.5*2.1,64-22.5*2.1);g.scale(2.1,2.1);g.fillStyle=dark?'#ffd9ec':'#1d3b66';g.fill(new Path2D(GLYPH[id&7]),'evenodd');const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.SpriteMaterial({map:t,transparent:true,toneMapped:false,fog:false})})();
  const baseG=new T.CylinderGeometry(.74,.84,.2,28),baseM=[new T.MeshStandardMaterial({color:0xf2e3c4,roughness:.5}),new T.MeshStandardMaterial({color:0x4a2160,roughness:.45})];
  const trimG=new T.TorusGeometry(.76,.045,8,32),trimM=[new T.MeshStandardMaterial({color:0x3d8fe0,emissive:0x174a80,roughness:.4}),new T.MeshStandardMaterial({color:0xff5fa8,emissive:0x8a1f55,roughness:.4})];
  const hitG=new T.CylinderGeometry(.55,.6,1,8),hitM=new T.MeshBasicMaterial({visible:false});
  const pieces=new Set();let badges=true,time=1,skip=1;
  class Piece{
    constructor(id,q){this.id=id;this.c=grand?GRAND[id]:CAST[id];this.stone=this.c.statue||stoneOn;this.dark=id>8?1:0;this.q=q;this.o=new T.Group();this.inn=new T.Group();this.o.add(this.inn);this.lift=this.hover=this.rise=this.lean=0;this.home=this.dark?0:Math.PI;
      this.k=this.c.statue?this.c.s:this.c.s*1.08;this.rig=clone((grand?gProto:protos)[id]);this.rig.scale.setScalar(this.k);this.rig.position.y=.2;this.inn.add(this.rig);this.look=this.c.statue?this.rig.getObjectByName('look'):null;this.arm=this.rig.getObjectByName('armR');this.gz=0;
      this.base=new T.Mesh(baseG,baseM[this.dark]);this.base.position.y=.1;this.base.castShadow=this.base.receiveShadow=true;const t=new T.Mesh(trimG,trimM[this.dark]);t.rotation.x=Math.PI/2;t.position.y=.1;this.base.add(t);this.inn.add(this.base);
      const h=this.c.statue?this.c.h*this.c.s:2.3*this.c.s;this.hit=new T.Mesh(hitG,hitM);this.hit.scale.y=h+.3;this.hit.position.y=(h+.3)/2;this.hit.userData.p=this;this.o.add(this.hit);
      this.tag=new T.Sprite(badgeFor(id));this.tag.scale.setScalar(view=='top'?1.25:.72);this.tag.position.y=h+(this.c.statue?.5:.72+(this.c.crown||(id&7)==5?.35:0));this.tag.visible=badges;this.inn.add(this.tag);
      this.rig.traverse(o=>{if(o.isSkinnedMesh){o.boundingSphere=new T.Sphere(V(0,1,0),3);this.mesh=o;this.skin(this.stone?'stone':'paint')}});this.mix=new T.AnimationMixer(this.rig);this.set(q);this.o.rotation.y=this.home;S.add(this.o);pieces.add(this);this.idle(0);this.mix.update(Math.random()*4)}
    skin(k){this.mesh.material=[mats[this.c.tex][k],...this.mesh.material.slice(1)]}
    set(q){this.q=q;this.o.position.copy(at(q))}
    play(n,{fade=.15,once=false,speed=1}={}){const c=this.c.statue?gClips[this.id][ALIAS[n]||n]:clips[this.dark][n];if(!c)throw Error('no clip '+n);const a=this.mix.clipAction(c);if(a===this.act&&!once)return c.duration;a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=true;a.timeScale=speed;a.play();if(this.act&&this.act!==a)this.act.crossFadeTo(a,fade,false);this.act=a;return c.duration/speed}
    idle(f=.25){this.play(this.c.idle||(this.dark&&this.id==9?'Idle_B':'Idle'),{fade:f,speed:.9})}
    face(p,d=.18){let a=Math.atan2(p.x-this.o.position.x,p.z-this.o.position.z);return this.turn(a,d)}
    turn(a,d=.18){const s=this.o.rotation.y;let k=(a-s)%(2*Math.PI);if(k>Math.PI)k-=2*Math.PI;if(k<-Math.PI)k+=2*Math.PI;return Math.abs(k)<.02?Promise.resolve():tween(d,t=>this.o.rotation.y=s+k*t)}
    // a statue doesn't walk, it grinds: leans into the start, throws dust, and rocks to a stop
    async glide(p){const s=this.o.position.clone().setY(0),d=s.distanceTo(p);if(d<.05)return;const T0=.5+d*.105,dir=p.clone().sub(s).normalize();sfx.grind(T0,.62);let sp=0;this.play('Idle',{fade:.2});
      await tween(T0,t=>{this.o.position.lerpVectors(s,p,t);const v=Math.sqrt(Math.max(0,t*(1-t)))*2;this.lean=.15*v*(1-2*t)+.02*v;const g=t*d;while(sp<g){sp+=.34;const q=this.o.position;trail(q.x-dir.x*.7+rand(-.5,.5)*dir.z,q.z-dir.z*.7+rand(-.5,.5)*dir.x,v)}});
      sfx.stomp(.7);shake(.05);puff(p,4);tween(.55,t=>{this.lean=-Math.sin(t*13)*.075*(1-t)**2},true)}
    async stomp(p){const s=this.o.position.clone().setY(0),d=s.distanceTo(p);if(d<.05)return;const n=Math.max(2,Math.round(d/1.05)),T0=n*.36;this.play('Walk',{speed:.45/.36,fade:.12});let st=0;await tween(T0,t=>{const u=t*n,k=Math.floor(u),f=u-k;this.o.position.lerpVectors(s,p,Math.min(1,(k+f*f*(3-2*f))/n));if(k>st){st=k;sfx.stomp(.95);shake(.11);puff(this.o.position,5)}},true);sfx.stomp(1);shake(.14);puff(p,7)}
    async walk(p){if(this.c.statue)return(this.id&7)==4?this.stomp(p):this.glide(p);const s=this.o.position.clone(),d=s.distanceTo(p);if(d<.05)return;const run=d>5;if(this.stone)sfx.grind(Math.max(.35,d/(run?9:5)));this.play(run?'Running_A':this.dark?'Walking_D_Skeletons':'Walking_A',{speed:run?1.2:1.5});let st=0;await tween(Math.max(.35,d/(run?9:5)),t=>{this.o.position.lerpVectors(s,p,t);const k=t*d/.9|0;if(k>st){st=k;this.stone?sfx.stomp():sfx.step()}},true)}
    async leap(p){const s=this.o.position.clone(),h=2.2+s.distanceTo(p)*.12;const big=this.c.statue;this.play('Jump_Full_Long',{once:true,speed:big?2.05:2.4});if(this.stone)sfx.grind(.25,.4);await tween(big?.26:.18,t=>{if(big)this.lift=-.0,this.lean=-.12*t});sfx.whoosh();puff(s,6);await tween(big?.72:.6,t=>{this.o.position.lerpVectors(s,p,t);this.o.position.y=Math.sin(t*Math.PI)*h;if(big)this.lean=-.12+.3*t*t},true);this.o.position.copy(p);sfx.thud();puff(p,14);ringOut(p,0xffe2b0,2.6);shake(big?.3:.12);if(big)tween(.5,t=>{this.lean=.18*Math.cos(t*12)*(1-t)**2},true)}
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
  const flashL=new T.PointLight(0xffffff,0,14,1.6);S.add(flashL);const flash=(p,c,i=260)=>{flashL.color.set(c);flashL.position.set(p.x,p.y||1.6,p.z);flashL.intensity=i};
  // light from above: a promotion, or the bishop's judgement
  const bmT=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),d=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const e=Math.sin(x/63*Math.PI)**2.2*Math.min(1,y/50);d.data.set([255,255,255,e*255],(y*64+x)*4)}g.putImageData(d,0,0);return new T.CanvasTexture(c)})();
  const beams=[0,1,2].map(i=>{const m=new T.Mesh(new T.PlaneGeometry(1,11),new T.MeshBasicMaterial({map:bmT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.rotation.y=i*Math.PI/3;m.visible=false;S.add(m);return m});
  const beam=(p,c,d=.8,w=2.4)=>{for(const m of beams){m.material.color.set(c);m.position.set(p.x,5.5,p.z);m.visible=true}return tween(d,t=>{const e=Math.min(1,t*7)*(1-Math.max(0,(t-.45)/.55))**1.4;for(const m of beams){m.scale.x=w*(.35+.65*Math.min(1,t*5));m.material.opacity=e;if(t>=1)m.visible=false}},true)};
  // broken floor where a statue died
  const scars=Array.from({length:4},()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);g.strokeStyle='#08040c';g.lineCap='round';for(let i=0;i<11;i++){let a=i/11*6.28+rand(-.2,.2),x=0,y=0,w=rand(5,9);for(let k=0;k<7;k++){g.lineWidth=w;g.beginPath();g.moveTo(x,y);a+=rand(-.5,.5);x+=Math.cos(a)*rand(9,20);y+=Math.sin(a)*rand(9,20);g.lineTo(x,y);g.stroke();w*=.72;if(Math.random()<.3){g.lineWidth=w*.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+1)*18,y+Math.sin(a+1)*18);g.stroke()}}}
    const m=new T.Mesh(new T.PlaneGeometry(3.3,3.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);return m});let sci=0;
  const scar=p=>{const m=scars[sci++%4];m.position.set(p.x,.024,p.z);m.rotation.z=rand(0,6);m.visible=true;m.material.opacity=.85;tween(7,t=>{m.material.opacity=.85*Math.min(1,(1-t)*2.5);if(t>=1)m.visible=false},true)};
  const slash=(a,c)=>{const m=new T.Mesh(new T.RingGeometry(1.0,2.15,40,1,0,2.3),new T.MeshBasicMaterial({color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));const g=new T.Group();g.position.copy(a.o.position).setY(1.5);g.rotation.y=a.o.rotation.y;m.rotation.y=-Math.PI/2;g.add(m);S.add(g);tween(.3,t=>{m.rotation.z=1.7-2.9*Math.min(1,t*1.8);m.material.opacity=.7*(1-t)**1.3;if(t>=1){S.remove(g);m.geometry.dispose()}},true)};
  const ORB={3:[.16,2.15,.4],5:[.425,1.95,.36]};
  const orbAt=a=>{const o=a.c.statue&&ORB[a.id&7];if(!o)return a.o.position.clone().setY(1.25);const pv=a.c.piv.armR;a.o.updateMatrixWorld(true);return a.arm.localToWorld(V(o[0]-pv[0],o[1]-pv[1],o[2]-pv[2]))};
  let gaze=null,freeze=0,orbit=0;
  let shk=0;const shake=a=>{shk=Math.max(shk,a)};
  const boltG=new T.CylinderGeometry(.04,.04,.9,6).rotateX(Math.PI/2),boltM=new T.MeshStandardMaterial({color:0x8a5a34});
  async function shoot(a,b){const s=orbAt(a),e=b.o.position.clone().setY(1.05),d=s.distanceTo(e);
    if(a.c.shot=='bolt'){sfx.twang();const m=new T.Mesh(boltG,boltM);S.add(m);m.lookAt(0,0,0);m.position.copy(s);m.lookAt(e);await tween(Math.max(.08,d/30),t=>m.position.lerpVectors(s,e,t),true);S.remove(m)}
    else if((a.id&7)==3&&a.c.statue){spr('fx_glow',s,V(),{life:.5,a:2.5,b:.4,color:a.c.color});flash(e,a.c.color,420);sfx.spellhit();ringOut(e,a.c.color,3.4);beam(e,a.c.color,.75,2.7);await wait(.12)}
    else{const g=new T.Sprite(new T.SpriteMaterial({map:tx.fx_glow,color:a.c.color,blending:T.AdditiveBlending,depthWrite:false})),r=new T.Sprite(new T.SpriteMaterial({map:tx.fx_magic,color:a.c.color,blending:T.AdditiveBlending,depthWrite:false}));g.scale.setScalar(2.2);r.scale.setScalar(1.3);S.add(g,r);await tween(Math.max(.34,d/14),t=>{g.position.lerpVectors(s,e,t);const sw=Math.sin(t*Math.PI)*.55;g.position.y+=sw+Math.sin(t*16)*.16*sw;g.position.x+=Math.cos(t*16)*.3*sw;r.position.copy(g.position);r.material.rotation=t*9;for(let i=0;i<2;i++)spr('fx_star',g.position,V(rand(-.6,.6),rand(-.3,.6),rand(-.6,.6)),{life:.4,a:.5,b:.05,color:a.c.color})},true);S.remove(g,r);sfx.spellhit();flash(e,a.c.color,380)}}

  // ---- clock: everything waits on this, so fights can be sped up or cancelled ----
  let epoch=0;const jobs=new Set();
  const tween=(d,f,lin)=>new Promise(res=>jobs.add({t:0,d,f,lin,res,e:epoch})),wait=d=>tween(d,()=>{});

  // ---- house duel: banners, the two wizards, and what spells look like ----
  const img=svg=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src='data:image/svg+xml,'+encodeURIComponent(svg)});
  const flags=[0,1].map(s=>{const c=document.createElement('canvas');c.width=512;c.height=640;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const g=new T.PlaneGeometry(5.6,7,14,14),m=new T.Mesh(g,new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,roughness:.95,side:T.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16}));m.position.set(0,3.300,-H+1.1);m.visible=false;walls[s?0:2].add(m);return{c,t,m,g,rest:g.attributes.position.array.slice()}});
  async function flag(s,h){const f=flags[s],H1=HOUSES[h],g=f.c.getContext('2d'),i=await img(crest(h).replace('<svg ','<svg width="300" height="360" '));if(!house||house[s]!=h)return;g.clearRect(0,0,512,640);g.beginPath();g.moveTo(0,0);g.lineTo(512,0);g.lineTo(512,540);g.lineTo(256,640);g.lineTo(0,540);g.closePath();g.fillStyle=H1.deep;g.fill();g.save();g.clip();g.fillStyle=H1.col;g.globalAlpha=.55;for(let x=0;x<512;x+=128)g.fillRect(x+64,0,64,640);g.globalAlpha=1;g.restore();g.lineWidth=16;g.strokeStyle='#d5a546';g.stroke();g.lineWidth=3;g.strokeStyle='#f6e2ae';g.beginPath();g.moveTo(22,20);g.lineTo(490,20);g.lineTo(490,526);g.lineTo(256,616);g.lineTo(22,526);g.closePath();g.stroke();g.drawImage(i,106,96,300,360);f.t.needsUpdate=true}
  const LOOK=[{id:5,k:1.75},{id:3,k:1.75},{id:2,k:1.75},{id:4,k:1.75}];
  const cloth=(t,h)=>{const m=new T.MeshStandardMaterial({map:tx[t],roughness:.8}),u={uH:{value:new T.Color(HOUSES[h].col)},uD:{value:new T.Color(HOUSES[h].deep)}};
    m.onBeforeCompile=k=>{Object.assign(k.uniforms,u);k.fragmentShader='uniform vec3 uH,uD;\n'+k.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 c=sqrt(diffuseColor.rgb);float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),d=mx-mn,s=d/max(mx,.001);float warm=step(c.b,c.g)*step(c.g,c.r)*step(.18,(c.g-c.b)/max(d,.001));float w=smoothstep(.2,.34,s)*(1.-warm);diffuseColor.rgb=mix(diffuseColor.rgb,mix(uD*.8,uH*1.15,smoothstep(.12,.75,mx)),w);}`)};m.customProgramCacheKey=()=>'cloth';return m};
  class Wizard{
    constructor(ch,s){this.s=s;this.ch=ch;const L=LOOK[ch.look];this.L=L;this.o=new T.Group();this.rig=clone(protos[L.id]);this.rig.scale.setScalar(L.k);this.rig.position.y=.34;this.o.add(this.rig);const c=CAST[L.id];this.rig.traverse(o=>{if(o.isSkinnedMesh){o.material=[cloth(c.tex,ch.house),...o.material.slice(1).filter((_,i)=>1)];this.mesh=o}});
      const d=new T.Mesh(new T.CylinderGeometry(1.250,1.45,.36,32),stageM);d.position.y=.18;d.receiveShadow=d.castShadow=true;const r=new T.Mesh(new T.TorusGeometry(1.220,.05,8,40).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(HOUSES[ch.house].col).multiplyScalar(1.7)}));r.position.y=.37;this.o.add(d,r);this.mix=new T.AnimationMixer(this.rig);this.o.position.y=-.68;S.add(this.o);this.idle();this.mix.update(Math.random()*3)}
    go(n,once){const a=this.mix.clipAction(clips[0][n]);a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=true;a.play();if(this.a&&this.a!==a)this.a.crossFadeTo(a,.2,false);this.a=a}
    idle(){this.go('Idle')}
    act(n,t){this.go(n,n!='Cheer');this.left=t}
    hand(){this.o.updateMatrixWorld(true);const b=this.rig.getObjectByName(T.PropertyBinding.sanitizeNodeName('handslot.r'))||this.rig;return b.getWorldPosition(V()).add(V(0,.7,0))}
    drop(){this.mix.stopAllAction();this.mix.uncacheRoot(this.rig);this.mesh?.skeleton.dispose();S.remove(this.o)}}
  const stageM=new T.MeshStandardMaterial({color:0x4b4458,roughness:.6});let wiz=null,heads='';
  function standAt(){if(!wiz)return;const w=host.clientWidth/Math.max(1,host.clientHeight);wiz.forEach((z,s)=>{const d=s?-1:1;z.o.position.x=w<1?d*5.6:d*11.2;z.o.position.z=w<1?d*-0+d*11.4:d*5.4;z.o.rotation.y=Math.atan2(-z.o.position.x*.6,-z.o.position.z-d*3)})}
  function setDuel(ch){const k=ch?JSON.stringify(ch.map(c=>[c.house,c.look])):'';if(k==heads)return;heads=k;wiz?.forEach(z=>z.drop());wiz=null;house=ch?ch.map(c=>c.house):null;if(house&&house[0]==house[1])house=[...house];
    for(const b in badge){badge[b].map.dispose();delete badge[b]}
    [0,1].forEach(s=>{const col=ch?new T.Color(HOUSES[ch[s].house].col):null,pale=ch?new T.Color(HOUSES[ch[s].house].pale):null;tint[s]=ch?pale.getHex():PLAIN[s];glowM[s].color.set(ch?pale:s?0xff5fa8:0x9fe6ff);if(s)eye.color.set(ch?pale:0xff4f9a);trimM[s].color.set(ch?col:s?0xff5fa8:0x3d8fe0);trimM[s].emissive.set(ch?col:s?0x8a1f55:0x174a80).multiplyScalar(ch?.7:1);baseM[s].color.set(s?0x3a2f4c:0xf2e3c4);if(ch)baseM[s].color.lerp(col,s?.35:.3);endL[s].color.set(ch?col:s?0xff5fa8:0x7fb8ff);endL[s].intensity=ch?230:90;GRAND[s*8+5].color=ch?pale.getHex():PLAIN[s];GRAND[s*8+3].color=ch?pale.getHex():s?0xb46bff:0xffe08a;
      for(const t of s?['thorn','skeleton']:['sun','knight','mage','barbarian','rogue'])for(const m of [mats[t].stone,mats[t].crack,mats[t].shard]){const u=m.userData.u;u.uGlow.value.set(tint[s]);u.uA.value.set(s?0x64557c:0xe4dccb);u.uB.value.set(s?0x251f31:0x75695c);if(ch){u.uA.value.lerp(col,s?.42:.12);u.uB.value.lerp(new T.Color(HOUSES[ch[s].house].deep),s?.5:.55)}}
      flags[s].m.visible=!!ch;if(ch)flag(s,ch[s].house).catch(()=>{})});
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
      else if(k=='break'&&p){p.gone=true;await p.face(at(q).add(V(0,0,p.dark?1:-1)),.05);await kill(p,at(q).add(V(0,0,p.dark?1:-1)),false,'smash')}
      else if(k=='swap'){const r=find(to);if(!p||!r)continue;sfx.whoosh();const A=at(q),B=at(to);await tween(.95,t=>{p.o.position.lerpVectors(A,B,t);r.o.position.lerpVectors(B,A,t);p.o.position.y=Math.sin(t*Math.PI)*2.6;r.o.position.y=Math.sin(t*Math.PI)*1.2;for(const x of [p,r])if(Math.random()<.6)spr('fx_star',x.o.position.clone().setY(x.o.position.y+.4),V(0,-.6,0),{life:.5,a:.4,b:.05,color:col})});p.set(to);r.set(q);sfx.thud();shake(.12);puff(A,8);puff(B,8)}
      else if(k=='new'){if(p){sfx.spellhit();p.gone=true;await tween(.35,t=>{p.inn.scale.setScalar(1-t);p.inn.rotation.y=t*7});p.drop()}const n=new Piece(b[q],q);n.rise=-3.2;sfx.rise();beam(at(q),col,1.3,2.8);await tween(.9,t=>{n.rise=-3.2*(1-t);if(Math.random()<.5)trail(at(q).x+rand(-.7,.7),at(q).z+rand(-.7,.7),1)});sfx.stomp(.9);shake(.12)}
      else if(k=='move'&&p){const A=at(q),B=at(to);if(ev.id=='blink'){sfx.whoosh();await tween(.28,t=>p.inn.scale.set(1-t,1+t*.8,1-t));p.o.position.copy(B);flash(B.clone().setY(1.2),col,260);ringOut(B,col,2.2);await tween(.28,t=>p.inn.scale.set(t,1.8-.8*t,t));p.inn.scale.setScalar(1)}else if(ev.id=='shove'||ev.id=='lure'){sfx.clang();shake(.12);const d=B.clone().sub(A);await tween(.42,t=>{p.o.position.lerpVectors(A,B,1-(1-t)**2);p.lean=.28*Math.sin(t*Math.PI)*(d.z*(p.dark?1:-1)>0?1:-1);trail(p.o.position.x,p.o.position.z,1)},true);p.lean=0;sfx.stomp(.8)}else if(p.c.leap)await p.leap(B);else{await p.face(B);await p.walk(B)}p.set(to);p.idle();await p.turn(p.home)}
      if(e!=epoch)return}
    status(ev.fx);if(mv.some(m=>m[0]=='new'))for(const p of pieces)p.tag.visible=badges&&!p.gone;await wait(.15)}
  // a small picture of a wizard for the page
  const pics={};function portrait(ch){const key=ch.house+ch.look;if(pics[key])return pics[key];const N=200,sc=new T.Scene(),c=new T.PerspectiveCamera(26,1,.1,30),L=LOOK[ch.look],rig=clone(protos[L.id]);rig.traverse(o=>{if(o.isSkinnedMesh)o.material=[cloth(CAST[L.id].tex,ch.house),...o.material.slice(1)]});rig.rotation.y=.35;sc.add(rig,new T.HemisphereLight(0xfff3dc,0x5a4030,2.2));const l=new T.DirectionalLight(0xffe0b0,2.6);l.position.set(2,3,4);sc.add(l);const m=new T.AnimationMixer(rig);m.clipAction(clips[0].Idle).play();m.update(.6);c.position.set(0,1.75,4.9);c.lookAt(0,1.38,0);
    const rt=new T.WebGLRenderTarget(N,N,{samples:4}),col=new T.Color(),al=R.getClearAlpha();R.getClearColor(col);const sh=R.shadowMap.enabled;R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(sc,c);const px=new Uint8Array(N*N*4);R.readRenderTargetPixels(rt,0,0,N,N,px);R.setRenderTarget(null);R.setClearColor(col,al);const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),d=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,j=((N-1-y)*N+x)*4;for(let k=0;k<3;k++)d.data[i+k]=255*Math.min(1,(px[j+k]/255))**(1/2.2);d.data[i+3]=px[j+3]}g.putImageData(d,0,0);rt.dispose();m.stopAllAction();return pics[key]=cv.toDataURL()}
  // ---- camera ----
  let home={r:30,polar:.8},focus=null,side=0,view='tilt',cine=true;const camT=V(),camP=V();
  const fit=()=>{const w=host.clientWidth||1,h=host.clientHeight||1;R.setSize(w,h);comp.setPixelRatio(dpr);comp.setSize(w,h);standAt();cam.aspect=w/h;cam.updateProjectionMatrix();const v=T.MathUtils.degToRad(cam.fov)/2,hh=Math.atan(Math.tan(v)*cam.aspect);const tall=cam.aspect<1;home.polar=view=='top'?.03:tall?.55:.97;home.r=Math.max((view=='top'?9.6:tall?9.4:9.5)/Math.tan(hh)+(view=='top'?1:tall?5:6.5),(view=='top'?9.8:8)/Math.tan(v)+(view=='top'?1:2));ctl.maxDistance=home.r*1.5;S.fog.near=home.r+14;S.fog.far=home.r+75;cam.far=home.r+140;cam.updateProjectionMatrix()};
  const homePos=()=>V().setFromSphericalCoords(home.r,home.polar,side?Math.PI:0);
  const goHome=(snap)=>{fit();const z=view=='top'?0:cam.aspect<1?.2:.9;const t=V(0,.2,side?-z:z),p=homePos();if(snap){cam.position.copy(p);ctl.target.copy(t);ctl.update();return Promise.resolve()}ctl.enabled=false;const a=new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),b=new T.Spherical().setFromVector3(p),t0=ctl.target.clone();let dt=b.theta-a.theta;while(dt>Math.PI+.01)dt-=2*Math.PI;while(dt<-Math.PI)dt+=2*Math.PI;
    return tween(.9,k=>{ctl.target.lerpVectors(t0,t,k);cam.position.setFromSphericalCoords(a.radius+(b.radius-a.radius)*k,a.phi+(b.phi-a.phi)*k,a.theta+dt*k).add(ctl.target);cam.lookAt(ctl.target)}).then(()=>{ctl.enabled=true})};
  async function zoomIn(a,b){if(!cine||view=='top')return null;const save={p:cam.position.clone(),t:ctl.target.clone()};ctl.enabled=false;for(const p of pieces)p.tag.visible=false;const mid=a.clone().add(b).multiplyScalar(.5).setY(.9),dir=b.clone().sub(a).setY(0).normalize(),sd=V(-dir.z,0,dir.x);if(sd.dot(cam.position)<0)sd.negate();const L=a.distanceTo(b),r=(6.2+L*.75)*(cam.aspect<1?1.35:1);const p=mid.clone().addScaledVector(sd,r*.8).addScaledVector(dir,-r*.25).setY(r*.52+.6);
    await tween(.55,k=>{cam.position.lerpVectors(save.p,p,k);ctl.target.lerpVectors(save.t,mid,k);cam.lookAt(ctl.target)});return save}
  const zoomOut=s=>{if(!s)return Promise.resolve();const p=cam.position.clone(),t=ctl.target.clone();return tween(.6,k=>{cam.position.lerpVectors(p,s.p,k);ctl.target.lerpVectors(t,s.t,k);cam.lookAt(ctl.target)}).then(()=>{ctl.enabled=true;api.setBadges(badges)})};

  // Cut the statue, exactly as posed, into chunks that fly, bounce, and settle as rubble.
  const shards=[];let patter=0;const tA=V(),tB=V(),tC=V(),nn=V();
  function breakUp(v,dir,power=1){
    const m=v.mesh,g=m.geometry,ix=g.index.array,pos=g.attributes.position,uv=g.attributes.uv,N=pos.count,W=new Float32Array(N*3);v.o.updateMatrixWorld(true);m.skeleton.update();
    for(let i=0;i<N;i++){tA.fromBufferAttribute(pos,i);m.applyBoneTransform(i,tA);tA.applyMatrix4(m.matrixWorld);W[i*3]=tA.x;W[i*3+1]=tA.y;W[i*3+2]=tA.z}
    const seeds=Array.from({length:v.c.statue?34:24},()=>{const i=(Math.random()*N|0)*3;return V(W[i],W[i+1],W[i+2])}),cells=seeds.map(()=>[[],[]]),crown=[[],[]];
    const near=(x,y,z)=>{let b=0,d=1e9;for(let k=0;k<seeds.length;k++){const q=seeds[k],e=(q.x-x)**2+(q.y-y)**2+(q.z-z)**2;if(e<d){d=e;b=k}}return b};
    for(const G of g.groups){const mat=m.material[G.materialIndex];if(mat.isMeshBasicMaterial)continue;for(let t=G.start;t<G.start+G.count;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];const o=mat===gold?crown:cells[near((W[a*3]+W[b*3]+W[c*3])/3,(W[a*3+1]+W[b*3+1]+W[c*3+1])/3,(W[a*3+2]+W[b*3+2]+W[c*3+2])/3)];for(const q of [a,b,c]){o[0].push(W[q*3],W[q*3+1],W[q*3+2]);o[1].push(uv.getX(q),uv.getY(q))}}}
    const body=mats[v.c.tex][v.stone?'shard':'paintShard'],p0=v.o.position;
    const spawn=(P,U,mat,whole)=>{if(P.length<27)return;const c=V();for(let i=0;i<P.length;i+=3){c.x+=P[i];c.y+=P[i+1];c.z+=P[i+2]}c.multiplyScalar(3/P.length);let rad=0;for(let i=0;i<P.length;i+=3){P[i]-=c.x;P[i+1]-=c.y;P[i+2]-=c.z;rad+=Math.hypot(P[i],P[i+1],P[i+2])}rad=rad*3/P.length;
      if(!whole){const k=new T.IcosahedronGeometry(rad*.72,0).attributes.position;for(let i=0;i<k.count;i++){P.push(k.getX(i)*rand(.8,1),k.getY(i),k.getZ(i));U.push(U[0],U[1])}}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.computeVertexNormals();const o=new T.Mesh(q,mat);o.castShadow=true;o.position.copy(c);S.add(o);
      const out=c.clone().sub(p0).setY(0);shards.push({o,r:Math.max(.08,rad*.6),v:V(out.x*rand(2,4)+dir.x*rand(1,4.5),rand(1,3.5)+c.y*1.3,out.z*rand(2,4)+dir.z*rand(1,4.5)).multiplyScalar(power),w:V(rand(-8,8),rand(-8,8),rand(-8,8)),t:0,life:rand(2.6,3.6),gold:whole})};
    for(const [P,U] of cells)spawn(P,U,body);spawn(crown[0],crown[1],gold,true);
    v.o.visible=false}
  const settle=dt=>{patter-=dt;for(let i=shards.length;i--;){const s=shards[i],p=s.o.position;s.t+=dt;if(s.t>s.life){p.y-=dt*.9;if(s.t>s.life+.9){S.remove(s.o);s.o.geometry.dispose();shards.splice(i,1)}continue}
      s.v.y-=15*dt;p.addScaledVector(s.v,dt);const fl=(Math.abs(p.x)<9.3&&Math.abs(p.z)<9.3?0:-.75)+s.r;if(p.y<fl){p.y=fl;if(s.v.y<-1.2&&patter<=0){s.gold?sfx.ting():sfx.bit(Math.min(1,-s.v.y/7),s.r);patter=.03}s.v.y*=-.32;if(Math.abs(s.v.y)<.5)s.v.y=0;s.v.x*=.62;s.v.z*=.62;s.w.multiplyScalar(.5)}
      s.o.rotation.x+=s.w.x*dt;s.o.rotation.y+=s.w.y*dt;s.o.rotation.z+=s.w.z*dt}};
  let slowmo=1;
  async function kill(v,from,big,how){v.tag.visible=false;v.hit.removeFromParent();const s=v.o.position.clone(),dir=s.clone().sub(from).setY(0).normalize(),st=v.c.statue,glowC=tint[v.dark];
    if(!big)v.play('Hit_A',{fade:.05,once:true});shake(big?.12:.2);if(!big)freeze=.07;
    const back=big||how=='lift'?0:.34;if(back){sfx.grind(.3,.4);tween(.26,t=>{v.o.position.copy(s).addScaledVector(dir,back*(1-(1-t)**2));v.lean=-.2*Math.sin(Math.min(1,t*1.4)*Math.PI*.6)})}
    await wait(.16);v.act.paused=true;
    if(v.stone)v.skin('crack');const u=mats[v.c.tex].crack?.userData.u.uCrack||{};sfx.crack(big);const lift=how=='lift'?1.25:0,b=v.o.position.clone(),T0=big?.95:.5+lift*.12;let ch=0;
    await tween(T0,t=>{u.value=t;v.o.position.x=b.x+rand(-.035,.035)*t;v.o.position.z=b.z+rand(-.035,.035)*t;if(lift){v.rise=lift*(1-(1-t)**2);v.inn.rotation.y=t*t*5;spr('fx_star',V(b.x+rand(-.7,.7),v.rise+rand(0,2),b.z+rand(-.7,.7)),V(0,1.2,0),{life:.4,a:.4,b:.05,color:0xffd0f0})}
      if(t>ch){ch+=.09;const q=ci++%CH,c=cs[q];c.p.set(b.x+rand(-.4,.4),v.rise+rand(.8,2),b.z+rand(-.4,.4));c.v.set(rand(-1,1),rand(0,1),rand(-1,1));c.w.set(rand(-6,6),rand(-6,6),0);c.l=1.4;c.s=rand(.15,.5);chunk.setColorAt(q,new T.Color(v.dark?0x43365a:0xb5a893));chunk.instanceColor.needsUpdate=true}},true);
    v.o.position.x=b.x;v.o.position.z=b.z;u.value=0;flash(b.clone().setY(1.4+v.rise),glowC,big?700:420);spr('fx_glow',b.clone().setY(1.3+v.rise),V(),{life:.35,a:2,b:big?9:6,color:glowC,o:.9});breakUp(v,dir,big?1.35:how=='smash'?1.25:1);shatter(b,v.dark,big?60:how=='smash'?44:30);sfx.crash(big);shake(big?.6:how=='smash'?.5:.36);ringOut(b,0xfff0d8,big?5:3.4);scar(b);puff(b,big?24:16);
    if(cine){slowmo=.2;orbit=1}await wait(big?.14:.1);slowmo=.55;await wait(.12);slowmo=1;
    wait(.1).then(()=>v.drop());await wait(big?1.5:.5);orbit=0}
  const find=q=>{for(const p of pieces)if(p.q==q&&!p.gone)return p};
  const api={
    setDuel,cast,status,portrait,
    pieces,tween,wait,canvas:R.domElement,
    sync(b){epoch++;for(const j of [...jobs])jobs.delete(j);ctl.enabled=true;for(const p of [...pieces])p.drop();for(let q=0;q<120;q++)if(!(q&0x88)&&b[q])new Piece(b[q],q);for(const x of sp){x.s.visible=false;x.l=0}for(const x of shards){S.remove(x.o);x.o.geometry.dispose()}shards.length=0;for(const k in mats)mats[k].crack.userData.u.uCrack.value=0;slowmo=skip=1;clearSpells();gaze=null;freeze=orbit=0;for(const m of [...rings,...beams,...scars])m.visible=false},
    async move({from,to,cap,capAt,castle,promo}){const a=find(from),dst=at(to);if(!a)return;gaze=a.o.position;sfx.pan(dst.x/14*(side?-1:1));const e=epoch;
      if(castle){const r=find(castle[0]);await Promise.all([a.c.statue?a.walk(dst):a.leap(dst),(async()=>{await r.face(at(castle[1]));await(r.c.statue?r.leap(at(castle[1])):r.walk(at(castle[1])));r.q=castle[1];r.idle();await r.turn(r.home)})()]);a.q=to;a.idle();return}
      let save=null;
      if(cap){const v=find(capAt);v.gone=true;const p=v.o.position,d=a.o.position.distanceTo(p);const dir=p.clone().sub(a.o.position).setY(0).normalize();const stop=a.c.shot?Math.min(d,6):1.55;const spot=p.clone().addScaledVector(dir,-stop);
        const camW=zoomIn(d>stop+3?spot:a.o.position.clone(),p);await a.face(p);if(a.c.leap){save=await camW;await a.leap(spot)}else if(d>stop+.1){await a.walk(spot);save=await camW}else save=await camW;
        v.face(a.o.position);const spd=a.c.statue?1.05:1.25,kd=a.id&7,L=a.play(a.c.hit,{once:true,fade:.1,speed:spd}),tHit=a.c.at/spd;if(a.c.shot=='spell')sfx.magic();else if(a.c.statue)sfx.whoosh();
        if(a.c.shot=='spell'&&a.c.statue){const g=new T.Sprite(new T.SpriteMaterial({map:tx.fx_glow,color:a.c.color,blending:T.AdditiveBlending,depthWrite:false}));S.add(g);await tween(tHit+.25,t=>{g.position.copy(orbAt(a));g.scale.setScalar(.3+2.4*t*t);for(let i=0;i<2;i++){const o=V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(1.1);spr('fx_star',g.position.clone().add(o),o.multiplyScalar(-3),{life:.3,a:.3,b:.05,color:a.c.color})}},true);S.remove(g)}else await wait(tHit);
        if(a.c.shot)await shoot(a,v);else{sfx.clang();if(a.c.statue){if(kd==6)slash(a,0xffe6b0);if(kd==4||kd==1)ringOut(p,0xffd9a0,kd==4?4.2:2.4);flash(p.clone().setY(1.3),0xffc890,220)}}
        sparks(p.clone().setY(1.1),a.c.color||0xffd28a);await kill(v,a.o.position,false,a.c.statue?{4:'smash',5:'lift'}[kd]:null)}
      else if(!a.c.leap)await a.face(dst);
      if(a.c.leap&&!cap){await a.face(dst);await a.leap(dst)}else await a.walk(dst);
      a.set(to);if(promo){const pos=dst.clone().setY(1);sparks(pos,0xffe27a,26);spr('fx_magic',pos,V(),{life:.9,a:1,b:6,color:0xffe27a});sfx.promote();a.drop();const n=new Piece(promo,to);n.rise=-3.2;beam(pos,0xffe2a0,2,3.6);ringOut(pos,0xffe2a0,5);flash(pos,0xffe2a0,500);await tween(1.1,t=>{n.rise=-3.2*(1-t);if(Math.random()<.6)trail(pos.x+rand(-.8,.8),pos.z+rand(-.8,.8),1)});sfx.stomp(1);shake(.2);n.play(n.dark?'Taunt':'Cheer',{once:true});await wait(1);n.idle();await zoomOut(save);return}
      a.idle();await Promise.all([a.turn(a.home),zoomOut(save)])},
    intro(){if(!grand)return;sfx.rise();const e=[...pieces];for(const p of e){const d=(p.dark?p.q>>4==7?1:0:p.q>>4==0?1:0)*.45+Math.abs((p.q&7)-3.5)*.1;p.rise=-3.2;p.tag.visible=false;wait(.05+d).then(()=>tween(1.25,t=>{p.rise=-3.2*(1-t);if(Math.random()<.12)trail(p.o.position.x+rand(-.8,.8),p.o.position.z+rand(-.8,.8),1);if(t>=1){p.tag.visible=badges;shake(.03);puff(p.o.position,2)}}))}tween(2,t=>{shake(.035*Math.sin(t*Math.PI))})},
    async finale(win,kq){const k=find(kq);if(k&&win>=0){const s=await zoomIn(k.o.position.clone().add(V(0,0,1)),k.o.position);for(const p of pieces)if(p.dark==win)p.play('Cheer',{speed:rand(.85,1.15)});if(wiz){wiz[win].act('Cheer',3);wiz[win^1].act('Hit_A',1)}k.gone=true;wait(2.6).then(()=>{for(const p of pieces)if(p.dark!=win&&p!==k)wait(rand(0,.9)).then(()=>{sfx.stomp(.35);tween(.7,t=>{p.lean=.3*t;p.rise=-.22*t})})});const d=k.play('Death_B',{once:true});await wait(Math.min(d,1.05));await kill(k,k.o.position.clone().add(V(0,0,k.dark?-1:1)),true);await wait(.6);await zoomOut(s)}},
    marks({last,sel,check,hint,moves=[],aim}={}){capM.color.set(aim?0xe0a020:0xe8261c);moveM.color.set(aim?0xe0a020:0x0c9c69);const put=(m,q)=>{m.visible=q!=null&&q>=0;if(m.visible){const p=at(q);m.position.x=p.x;m.position.z=p.z}};for(const p of pieces)if(!p.gone){if(p.q===sel){if(!p.lift){p.lift=.42;const q=p.o.position;gaze=q;spr('fx_glow',V(q.x,1.6,q.z),V(),{life:.5,a:1.2,b:3.4,color:tint[p.dark],o:.7});for(let i=0;i<6;i++)trail(q.x+rand(-.7,.7),q.z+rand(-.7,.7),.8)}}else p.lift=0}put(mk.from,last?.[0]);put(mk.to,last?.[1]);put(mk.sel,sel);put(mk.check,check);put(mk.hintA,hint?.[0]);put(mk.hintB,hint?.[1]);let d=0,c=0;for(const [q,x] of moves)put(x?caps[c++]:dots[d++],q);for(;d<dots.length;d++)dots[d].visible=false;for(;c<caps.length;c++)caps[c].visible=false},
    pick(x,y,good){const b=R.domElement.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera({x:(x-b.left)/b.width*2-1,y:1-(y-b.top)/b.height*2},cam);for(const h of r.intersectObjects([...pieces].filter(p=>!p.gone).map(p=>p.hit))){const q=h.object.userData.p.q;if(good(q))return q}const v=r.ray.intersectPlane(new T.Plane(V(0,1,0),0),V());if(!v)return-1;const f=Math.floor(v.x/2+4),k=Math.floor(4-v.z/2);return f<0||f>7||k<0||k>7?-1:k*16+f},
    setSide(s,snap){side=s;return goHome(snap)},setView(v){view=v;for(const p of pieces)p.tag.scale.setScalar(v=='top'?1.25:.72);return goHome()},get view(){return view},setBadges(b){badges=b;for(const p of pieces)p.tag.visible=b&&!p.gone},setCine(b){cine=b},setStone(b){stoneOn=b;for(const p of pieces)if(!p.c.statue){p.stone=b;p.skin(b?'stone':'paint')}},setGrand(b){grand=b},get grand(){return grand},setSpeed(s){time=s},hurry(){skip=4},calm(){skip=1},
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
    fl.forEach((s,i)=>{const f=Math.sin(clock*11+i*2)*.1+Math.sin(clock*23+i)*.07;const k=s.userData.k;s.scale.set((1.5+f)*k,(2+f*2.5)*k,1)});torches.forEach((l,i)=>l.intensity=120+Math.sin(clock*9+i*3)*12+Math.sin(clock*21+i)*9);
    magic.ring.rotation.z+=dt*.03;magic.ring.material.opacity=.36+Math.sin(clock*.9)*.1;{const a=magic.motes.geometry.attributes.position;for(let i=0;i<a.count;i++){a.array[i*3+1]+=dt*(.12+(i%5)*.04);a.array[i*3]+=Math.sin(clock*.4+i)*dt*.15;if(a.array[i*3+1]>9.500)a.array[i*3+1]=.2}a.needsUpdate=true}
    capM.opacity=.65+Math.sin(clock*5)*.2;mk.hintA.material.opacity=mk.hintB.material.opacity=capM.opacity;
    if(ctl.enabled)ctl.update();
    walls.forEach((g,i)=>{wp.set(0,0,-1).applyAxisAngle(V(0,1,0),g.rotation.y);g.visible=cam.position.dot(wp)<10&&view!='top'||cam.position.dot(wp)<2});
    if(!draw)return;let ox=0,oy=0;if(shk>.005){ox=rand(-shk,shk);oy=rand(-shk,shk);shk*=Math.pow(.02,raw);cam.position.x+=ox;cam.position.y+=oy}render();cam.position.x-=ox;cam.position.y-=oy}
  let prev=0,slow=0,n=0,lvl=0;api.loop=true;
  const frame=t=>{requestAnimationFrame(frame);if(!api.loop)return;const raw=(t-prev)/1000;prev=t;step(Math.min(.06,Math.max(0,raw)));
    if(raw<.5){slow+=raw;if(++n==90){if(slow/n>.034&&lvl<3){lvl++;if(lvl==1){dpr=Math.min(1,dpr);R.setPixelRatio(dpr);fit()}else if(lvl==2)glowOn=false;else{R.shadowMap.enabled=false;key.castShadow=false;S.traverse(o=>{if(o.material)for(const m of [].concat(o.material))m.needsUpdate=true})}}slow=n=0}}};
  // build the crack and rubble shaders now, so the first capture doesn't stutter
  {const w=[1,9].map(i=>new Piece(i,0));for(const p of w)p.skin('crack');const b=[0,1].map(i=>{const m=new T.Mesh(baseG,mats[i?'thorn':'sun'].shard);S.add(m);return m});R.compile(S,cam);for(const p of w)p.drop();for(const m of b)S.remove(m)}
  goHome(true);requestAnimationFrame(frame);return api}
