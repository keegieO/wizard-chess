// Every sound here was made for this game: layered foley and a small orchestra playing original music
// (FluidR3 soundfont by Frank Wen, MIT). Files are matched in loudness, so mixing happens with three sliders:
// music, effects and the room. They're fetched early and decoded on the first tap.
let ac,fx,amb,mus,duck,src=null,pan=0,hurry=false;const buf={},raw={},last={},when={},live=new Set();
let vol={m:.5,f:.8,a:.5,on:true};
const N=['step0','step1','step2','step3','robe','land','gallop','hooves','stomp0','stomp1','stomp2','slam','charge','bolt','beam','zap','impact0','impact1','push','pull','swap','blink','arrive','gather','whoosh0','whoosh1','crack0','crack1','crash0','crash1','crash2','bit0','bit1','bit2','bit3','bit4','bit5','chink0','chink1','chink2','hat','burn','petrify','frost','shatter','poof','croak','hop','vortex','birds','kingfall','ward','card','reveal','dice','crit','fizzle','select','no','good','joined','check','promote','win','lose','draw','page','tap','sorted','wandyes','spit','snuff','boxes','hum'];
const LEN={hall:87.272727,menu:77.142857,duel:71.111111,room:24};let want='menu',playing=null;
const get=n=>raw[n]??=fetch(`sfx/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null);
export const preload=()=>N.forEach(get);
const load=async n=>{const b=await get(n);if(b)buf[n]=await new Promise((y,x)=>{const p=ac.decodeAudioData(b.slice(0),y,x);p?.catch?.(()=>{})}).catch(()=>null)};
// Sliders run 0 to 1 and are squared, which is close to how loud it feels.
const gains=()=>({m:vol.on?vol.m**2*1.1:0,f:vol.on?vol.f**2*1.5:0,a:vol.on?vol.a**2*3.2:0});
const apply=(k=.06)=>{if(!ac)return;const g=gains(),t=ac.currentTime;for(const [n,v] of [[mus,g.m],[fx,g.f],[amb,g.a]]){n.gain.cancelScheduledValues(t);n.gain.setTargetAtTime(v,t,k)}};
export function levels(v){vol={...vol,...v};apply()}
export const loudness=()=>({...vol,now:ac?{m:mus.gain.value,f:fx.gain.value,a:amb.gain.value}:null,voices:live.size});
export function wake(){if(ac){if(ac.state!='running')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=.003;lim.release.value=.18;lim.connect(ac.destination);const G=to=>{const g=ac.createGain();g.gain.value=0;g.connect(to);return g};
  fx=G(lim);amb=G(lim);duck=G(lim);duck.gain.value=1;mus=G(duck);apply(.5);
  N.forEach(load);load('room').then(()=>{if(!buf.room)return;const s=ac.createBufferSource();s.buffer=buf.room;s.loop=true;s.loopStart=.06;s.loopEnd=.06+LEN.room;s.connect(amb);s.start(0,.06)});track(want);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ac.suspend();else ac.resume()})}
// One tune at a time, fading across: the menu waltz, the hall for plain chess and talking, the duel for house games.
export async function track(n){want=n;if(!ac||playing==n)return;if(!buf[n])await load(n);if(want!=n||playing==n||!buf[n])return;playing=n;const t=ac.currentTime;if(src){src.g.gain.cancelScheduledValues(t);src.g.gain.setTargetAtTime(0,t,.7);src.s.stop(t+4)}
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.06;s.loopEnd=.06+LEN[n];g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(1,t+.3,.8);s.connect(g);g.connect(mus);s.start(t,.06);src={s,g}}
// Music steps back for the big moments and comes up again after.
const dip=(v,d)=>{if(!ac)return;const t=ac.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(v,t,.06);duck.gain.setTargetAtTime(1,t+d,.7)};
const fade=(x,k)=>{const t=ac.currentTime;x.g.gain.cancelScheduledValues(t);x.g.gain.setTargetAtTime(0,t,k);try{x.s.stop(t+k*5)}catch{}};
// v trims a sound, r is speed. at: place it on the board (left or right); buttons and stings stay in the middle.
const play=(n,{v=1,r=1,at=true,gap=.045}={})=>{if(!ac||!vol.on||!vol.f||ac.state!='running'||!buf[n])return;const t=ac.currentTime,k=n.replace(/\d$/,'');if(t-(when[k]??-9)<gap)return;when[k]=t;
  if(live.size>17)fade(live.values().next().value,.03);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=r;g.gain.value=v;s.connect(g);let e=g;if(at&&pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);e=p}e.connect(fx);const x={s,g};live.add(x);s.onended=()=>live.delete(x);s.start();
  if(hurry&&buf[n].duration>.7){g.gain.setValueAtTime(v,t+.28);g.gain.setTargetAtTime(0,t+.28,.09)}};
export const hush=()=>{if(ac)for(const x of live)fade(x,.05)}; // a new board: nothing from the old one keeps ringing
export const rush=h=>{hurry=h};
const rnd=(a,b)=>a+Math.random()*(b-a),any=(n,k)=>{let i;do i=Math.random()*k|0;while(k>1&&i==last[n]);last[n]=i;return n+i},ui={at:false},big={at:false};
export const sfx={pan:x=>pan=Math.max(-.55,Math.min(.55,x)),
  // moving
  step:()=>play(any('step',4),{r:rnd(.93,1.08)}),robe:()=>play('robe',{r:rnd(.92,1.08)}),land:()=>play('land',{r:rnd(.94,1.06)}),gallop:()=>play('gallop',{r:rnd(.97,1.04)}),hooves:()=>play('hooves',{r:rnd(.95,1.05)}),stomp:(v=1)=>play(any('stomp',3),{v,r:rnd(.92,1.06)}),gather:()=>play('gather',big),arrive:()=>play('arrive'),whoosh:()=>play(any('whoosh',2),{r:rnd(.92,1.08)}),
  // attacks: the wand gathers, the spell flies, it lands
  charge:()=>play('charge',{r:rnd(.96,1.05)}),bolt:()=>play('bolt',{r:rnd(.94,1.07)}),beam:()=>play('beam'),zap:()=>play('zap',{r:rnd(.95,1.05)}),impact:()=>play(any('impact',2),{r:rnd(.93,1.07)}),slam:()=>play('slam'),
  // deaths
  crack:()=>play(any('crack',2),{r:rnd(.96,1.05)}),crash:()=>{dip(.4,1);play(any('crash',3),{r:rnd(.94,1.06)})},bit:(v,r)=>play('bit'+Math.max(0,Math.min(5,5-(r*16|0)+(Math.random()*2|0))),{v:.35+.65*v,r:rnd(.85,1.2),gap:.03}),chink:v=>play(any('chink',3),{v:.35+.65*v,r:rnd(.85,1.25),gap:.03}),hat:()=>play('hat',{r:rnd(.94,1.06)}),
  burn:()=>{dip(.45,1.3);play('burn')},petrify:()=>play('petrify'),shatter:()=>play('shatter',{r:rnd(.94,1.06)}),poof:()=>play('poof',{r:rnd(.95,1.05)}),croak:()=>play('croak',{r:rnd(.9,1.12)}),hop:()=>play('hop',{r:rnd(.9,1.15)}),vortex:()=>{dip(.4,1.6);play('vortex')},birds:()=>{dip(.45,1.6);play('birds')},kingfall:()=>{dip(.06,3.2);play('kingfall',big)},
  // cards and dice
  card:()=>play('card',{at:false,r:rnd(.98,1.03)}),reveal:()=>{dip(.55,1.2);play('reveal',ui)},dice:()=>play('dice',{at:false,r:rnd(.95,1.06)}),crit:()=>{dip(.4,1.6);play('crit',big)},fizzle:()=>play('fizzle',{r:rnd(.94,1.06)}),frost:()=>play('frost'),ward:()=>{dip(.55,1.2);play('ward')},push:()=>play('push',{r:rnd(.95,1.05)}),pull:()=>play('pull',{r:rnd(.95,1.05)}),swap:()=>play('swap'),blink:()=>play('blink'),
  // the page, and moments that matter
  select:()=>play('select',ui),no:()=>play('no',ui),good:()=>play('good',ui),tap:()=>play('tap',{at:false,r:rnd(.95,1.06)}),page:()=>play('page',{at:false,r:rnd(.94,1.08)}),joined:()=>{dip(.4,2);play('joined',big)},check:()=>{dip(.45,1.5);play('check',big)},promote:()=>{dip(.3,2.4);play('promote',big)},win:()=>{dip(.05,4.6);play('win',big)},lose:()=>{dip(.05,5.2);play('lose',big)},draw:()=>{dip(.3,1.8);play('draw',big)},
  sorted:()=>{dip(.05,3.6);play('sorted',big)},wandyes:()=>{dip(.1,3);play('wandyes',big)},spit:()=>play('spit',ui),snuff:()=>play('snuff',ui),boxes:()=>play('boxes',ui),hum:()=>play('hum',ui),frostUi:()=>play('frost',{at:false,v:.6}),glass:()=>play('shatter',{at:false,v:.7})};
