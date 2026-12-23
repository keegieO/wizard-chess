// Every sound here was made for this game: layered stone and metal, and a small orchestra playing original music
// (FluidR3 soundfont by Frank Wen, MIT). Files are fetched early and decoded on the first tap.
let ac,out,mus,duck,on=true,musicOn=true,src=null,pan=0;const buf={},raw={},last={};
const N=['stomp0','stomp1','stomp2','grind','whoosh0','whoosh1','clang0','clang1','clang2','crack0','crack1','crackbig','crash0','crash1','crash2','crashbig','bit0','bit1','bit2','bit3','bit4','bit5','ting','magic0','magic1','spellhit','rise','select','no','good','joined','check','promote','win','lose','page','tap','card','reveal','frost','ward','sorted','burn','petrify','shatter','poof','croak','hop','vortex','birds','zap','robe','dice','crit','fizzle'];
const LEN={hall:87.272727,menu:77.142857,duel:71.111111,room:24};let want='menu',playing=null;
const get=n=>raw[n]??=fetch(`sfx/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null);
export const preload=()=>N.forEach(get);
const load=async n=>{const b=await get(n);if(b)buf[n]=await new Promise((y,x)=>{const p=ac.decodeAudioData(b.slice(0),y,x);p?.catch?.(()=>{})}).catch(()=>null)};
export function wake(){if(ac){if(ac.state!='running')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=6;lim.connect(ac.destination);out=ac.createGain();out.gain.value=on?.9:0;out.connect(lim);duck=ac.createGain();duck.connect(lim);mus=ac.createGain();mus.gain.value=0;mus.connect(duck);
  N.forEach(load);load('room').then(()=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf.room;s.loop=true;s.loopStart=.06;s.loopEnd=.06+LEN.room;g.gain.value=1;s.connect(g);g.connect(out);buf.room&&s.start(0,.06)});track(want);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ac.suspend();else ac.resume()})}
export function mute(m){on=!m;if(out)out.gain.value=on?.9:0;music(musicOn)}
export function music(m){musicOn=m;if(!ac)return;const t=ac.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(on&&m?.3:0,t,on&&m?1.2:.25)}
// One tune at a time, fading across: the menu waltz, the hall for plain chess, the duel for house games.
export async function track(n){want=n;if(!ac||playing==n)return;if(!buf[n])await load(n);if(want!=n||playing==n||!buf[n])return;playing=n;const t=ac.currentTime;if(src){src.g.gain.cancelScheduledValues(t);src.g.gain.setTargetAtTime(0,t,.7);src.s.stop(t+4)}
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.06;s.loopEnd=.06+LEN[n];g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(1,t+.3,.8);s.connect(g);g.connect(mus);s.start(t,.06);src={s,g};music(musicOn)}
const dip=(v,d)=>{if(!ac)return;const t=ac.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(v,t,.05);duck.gain.setTargetAtTime(1,t+d,.7)};
const play=(n,v=1,r=1,loop=0)=>{if(!ac||!on||ac.state!='running'||!buf[n])return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=r;g.gain.value=v;let e=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);e=p}s.connect(g);e.connect(out);
  if(loop){const t=ac.currentTime;s.loop=true;s.loopStart=.1;s.loopEnd=2.1;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.18,loop*.3));g.gain.setValueAtTime(v,t+loop*.62);g.gain.linearRampToValueAtTime(.0001,t+loop+.06);s.start(t,.1+Math.random()*1.5);s.stop(t+loop+.1)}else s.start();return s};
const rnd=(a,b)=>a+Math.random()*(b-a),any=(n,k)=>{let i;do i=Math.random()*k|0;while(k>1&&i==last[n]);last[n]=i;return n+i};
export const sfx={pan:x=>pan=Math.max(-.7,Math.min(.7,x)),select:()=>play('select',.55),no:()=>play('no',.6),good:()=>play('good',.6),joined:()=>{dip(.4,2);play('joined',.8)},check:()=>{dip(.4,1.6);play('check',.85)},
  step:()=>play(any('stomp',3),.25,1.5),stomp:(v=.6)=>play(any('stomp',3),v,rnd(.9,1.1)),thud:()=>play(any('stomp',3),1,.8),whoosh:()=>play(any('whoosh',2),.8,rnd(.9,1.1)),grind:(d,v=.5)=>play('grind',v,rnd(.92,1.08),d),
  clang:()=>play(any('clang',3),.85,rnd(.94,1.06)),crack:b=>play(b?'crackbig':any('crack',2),1,rnd(.96,1.05)),crash:b=>{dip(b?.12:.35,b?2.6:1);play(b?'crashbig':any('crash',3),1,b?1:rnd(.94,1.06))},
  bit:(v,r)=>play('bit'+Math.max(0,Math.min(5,5-(r*16|0)+(Math.random()*2|0))),.15+.45*v,rnd(.85,1.2)),ting:()=>play('ting',.6,rnd(.95,1.05)),twang:()=>play('whoosh1',.7,1.7),magic:()=>play(any('magic',2),.8,rnd(.97,1.04)),spellhit:()=>play('spellhit',.8),
  page:()=>play('page',.7,rnd(.94,1.08)),tap:()=>play('tap',.6,rnd(.92,1.1)),card:()=>play('card',.7,rnd(.98,1.03)),reveal:()=>{dip(.5,1.4);play('reveal',.6)},frost:()=>play('frost',.6),ward:()=>{dip(.5,1.4);play('ward',.55)},sorted:()=>{dip(.05,3.6);play('sorted',.85)},
  dice:()=>play('dice',.85,rnd(.95,1.06)),crit:()=>{dip(.4,1.6);play('crit',.8)},fizzle:()=>play('fizzle',.75,rnd(.92,1.08)),
  burn:()=>{dip(.4,1.6);play('burn',.8)},petrify:()=>play('petrify',.8),shatter:()=>play('shatter',.85,rnd(.94,1.06)),poof:()=>play('poof',.8,rnd(.95,1.05)),croak:()=>play('croak',.6,rnd(.9,1.12)),hop:()=>play('hop',.5,rnd(.9,1.15)),vortex:()=>{dip(.35,1.8);play('vortex',.8)},birds:()=>{dip(.45,1.8);play('birds',.75)},zap:()=>play('zap',.75,rnd(.95,1.05)),robe:()=>play('robe',.55,rnd(.9,1.1)),
  rise:()=>play('rise',.85),promote:()=>{dip(.3,2.4);play('promote',.9)},win:()=>{dip(.05,4.6);play('win',.95)},lose:()=>{dip(.05,5.4);play('lose',.95)}};
