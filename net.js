// Playing a friend from another device.
// Live: both pages join a named room and each keeps its whole game in its presence, so nothing can get out of step.
// By text: the whole game is packed into a short code that travels in a link.
import {Chess} from './engine.js';
// On claude.ai the page has window.claude and uses its rooms. Anywhere else it talks through public MQTT relays.
function meta(n){return document.querySelector(`meta[name="wizard-${n}"]`)?.content}
// Claude puts everyone on a publicly shared page in a room alone, so the public copy plays by link and only the invite-only copy goes live.
export function liveHere(){return hosted()||meta('live')=='on'}
export function hosted(){return !self.claude&&!/claude|anthropic/.test(location.hostname)}
const A='0123456789abcdefghjkmnpqrstvwxyz';const app=self.WizardApp;let HOME=app?app.home():hosted()?location.origin+location.pathname:(meta('home')||'https://claude.ai/artifact/F6NwFft3QhxACmRNojzBs6');
// When the game is served by wizard-chess.mjs, that program carries the moves and knows the address a friend can open.
export const home=()=>HOME;
const local=hosted()&&!app?fetch('relay/info').then(r=>r.ok?r.json():null).then(j=>j&&j.base?(HOME=j.base+'/',j):null).catch(()=>null):Promise.resolve(null);
export const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>A[x&31]).join('');
const check=s=>{let h=7;for(const c of s)h=(h*33+c.charCodeAt(0))>>>0;return A[h&31]+A[h>>>5&31]};
export function pack(moves,gid,resigned){const g=new Chess(),st=[];for(const m of moves){const l=g.legal();st.push([l.indexOf(m),l.length+1]);g.make(m)}
  let v=1n;for(const [i,n] of st.reverse())v=v*BigInt(n)+BigInt(i);let s='';while(v){s=A[Number(v&31n)]+s;v>>=5n}s=(resigned?'x':'w')+gid+s;return s+check(s)}
export function unpack(code){try{if(!/^[xw][0-9a-z]{6,1500}$/.test(code))return null;const s=code.slice(0,-2);if(check(s)!=code.slice(-2))return null;let v=0n;for(const c of s.slice(4)){const i=A.indexOf(c);if(i<0)return null;v=v<<5n|BigInt(i)}
  const g=new Chess(),moves=[];while(v>1n){const l=g.legal(),n=BigInt(l.length+1),m=l[Number(v%n)];if(!m||moves.length>600)return null;v/=n;g.make(m);moves.push(m)}return{gid:s.slice(1,4),moves,resigned:s[0]=='x',turn:g.s}}catch{return null}}
// Typing "report" in the move box shows this: what the live connection has seen. No names or addresses in it.
const t0=Date.now();export const trace=[];const note=(...a)=>{trace.push(((Date.now()-t0)/1000).toFixed(1)+' '+a.join(' '));if(trace.length>40)trace.shift()};
// The invite link carries the whole game: code, sender's side, game number, moves. It works with or without a live connection.
export const linkFor=n=>`${HOME}#play-${n.code}-${n.side}-${n.no.toString(36)}-${n.pack}`;
// A house duel link carries the sender's wizard instead of the moves; those come live.
export const linkForDuel=n=>`${HOME}#duel-${n.code}-${n.side}-${n.no.toString(36)}-${btoa(unescape(encodeURIComponent(JSON.stringify([n.ch.name,n.ch.house,n.ch.cls,n.ch.look,n.ch.ex,n.ch.lv,n.ch.wood,n.ch.core,n.ch.book])))).replace(/\+/g,'.').replace(/\//g,'_').replace(/=/g,'')}`;
export function readCode(t){t=t.trim();if(t.includes('#'))t=t.split('#').pop();t=t.split(/\s/)[0];const d=t.match(/^duel-([0-9a-z]{5})-([01])-([0-9a-z]{1,3})-([\w.]{8,900})$/i);
  if(d)try{const [name,house,cls,look,ex,lv,wood,core,book]=JSON.parse(decodeURIComponent(escape(atob(d[4].replace(/\./g,'+').replace(/_/g,'/')))));return{duel:true,code:d[1].toLowerCase(),side:+d[2],no:parseInt(d[3],36),ch:{name,house,cls,look,ex,lv,wood,core,book}}}catch{return null}
  t=t.toLowerCase();const m=t.match(/^play-([0-9a-z]{5})-([01])-([0-9a-z]{1,3})-([0-9a-z]+)$/);
  if(m){const u=unpack(m[4]);return u?{code:m[1],side:+m[2],no:parseInt(m[3],36),...u}:null}
  t=t.replace(/^live-/,'');return/^[0-9a-z]{5}$/.test(t)?{code:t.replace(/[il]/g,'1').replace(/o/g,'0')}:null}

// connect(code, me, onPeers, onLink, onGone) -> {say(state), leave()}. Peers arrive as their last state plus `here`.
export const connect=async(...a)=>{if(!liveHere())throw Error('public copy');return !hosted()?viaRoom(...a):await local?viaLocal(...a):viaRelay(...a)};
async function viaLocal(code,me,onPeers,onLink){
  let last=null,left=false,up=true,seen='';
  const beat=async()=>{const r=await fetch('relay',{method:'POST',body:JSON.stringify({code,me,state:last,bye:left})});if(!r.ok)throw Error('relay '+r.status);const {peers,base}=await r.json();if(left)return;if(base)HOME=base+'/';if(!up){up=true;onLink(true)}const k=JSON.stringify(peers);if(k!=seen){seen=k;onPeers(peers.filter(ok))}};
  await beat();let t;const loop=async()=>{if(left)return;try{await beat()}catch{if(up){up=false;seen='';onPeers([]);onLink(false)}}t=setTimeout(loop,900)};t=setTimeout(loop,300);
  return{say:s=>{last=s;return beat().catch(()=>{})},leave:()=>{left=true;clearTimeout(t);beat().catch(()=>{})}}}
const ok=p=>p&&typeof p.k=='string'&&typeof p.c=='string'&&(p.s===0||p.s===1);
async function viaRoom(code,me,onPeers,onLink,onGone){ // everyone shares the page's one room; the code picks out who is in this game
  const room=await window.claude?.use?.('room');note('room',room?'given':'refused');if(!room)throw Error('none');let stop=false;
  const offs=[room.onPeers(({peers})=>(note('people here',peers.length,peers.map(p=>(p.sameTab?'me':p.isMe?'my other tab':p.guest?'guest':'someone')+':'+(p.presence.g||'-')).join(', ')),!stop)&&onPeers(peers.filter(p=>!p.sameTab&&p.kind=='viewer').map(p=>p.presence).filter(p=>ok(p)&&p.g===code)),e=>(note('people error',e.code),!stop)&&onGone(e.code)),room.onConnection(u=>(note('connected',u),!stop)&&onLink(u),e=>note('connection error',e.code))];
  return{say:s=>room.presence({g:code,...s}).catch(e=>note('send failed',e.code)),leave:()=>{stop=true;offs.forEach(f=>f());room.presence({g:null,k:null}).catch(()=>{})}}}

// Two relays at once, so one being down doesn't stop a game. The state is kept on the relay for three days, so a phone
// that went to sleep, or a friend who opens the link later, still finds the game. A separate "on" flag says who is here now.
export const RELAYS=self.WIZARD_RELAYS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
let lib;const loadLib=()=>lib??=new Promise((y,n)=>{const s=document.createElement('script');s.src='vendor/mqtt.min.js';s.onload=()=>y(self.mqtt);s.onerror=n;document.head.append(s)});
async function viaRelay(code,me,onPeers,onLink){
  const mqtt=await loadLib(),base='austxn-wizard-chess/1/'+code,mine=base+'/s/'+me,flag=base+'/on/'+me,keep={qos:1,retain:true,properties:{messageExpiryInterval:259200}};
  let last=null,left=false,q=Date.now();const boxes=RELAYS.map(()=>({s:new Map(),on:new Set(),up:false}));
  const push=()=>{if(left)return;const all=new Map();for(const b of boxes)for(const [c,p] of b.s){const h=all.get(c);if(!h||p.q>h.q)all.set(c,p)}onPeers([...all].filter(([c])=>c!=me).map(([c,p])=>({...p,here:boxes.some(b=>b.on.has(c))})))};
  const cl=RELAYS.map((url,i)=>{const b=boxes[i],m=mqtt.connect(url,{protocolVersion:5,clientId:'wc'+rid(14),clean:true,keepalive:20,reconnectPeriod:1000,connectTimeout:8000,will:{topic:flag,payload:'',qos:1,retain:true}});
    m.on('connect',()=>{b.up=true;b.on.clear();m.subscribe(base+'/#',{qos:1});m.publish(flag,'1',{qos:1,retain:true,properties:{messageExpiryInterval:3600}});if(last)m.publish(mine,last,keep);onLink(true)});
    m.on('close',()=>{b.up=false;b.on.clear();push();if(!boxes.some(x=>x.up))onLink(false)});m.on('error',e=>console.warn('relay',url,e.message));
    m.on('message',(t,raw)=>{const [kind,c]=t.slice(base.length+1).split('/'),x=raw.toString();if(x.length>6000||!c)return;
      if(kind=='on'){if(x)b.on.add(c);else{b.on.delete(c);if(c==me&&!left)m.publish(flag,'1',{qos:1,retain:true})}} // our own old connection timing out must not mark us gone
      else if(kind=='s'){if(!x)b.s.delete(c);else try{const p=JSON.parse(x);if(ok(p)&&p.c==c)b.s.set(c,p)}catch{}}push()});return m});
  // A phone cuts the line when you switch apps, often without telling the page. Coming back, dial again rather than trust it.
  let gone=0;const wakeUp=()=>{if(document.visibilityState!='visible'){gone=Date.now();return}const long=gone&&Date.now()-gone>5000;gone=0;cl.forEach((m,i)=>{if(left)return;if(!boxes[i].up)m.reconnect();else if(long)m.stream?.destroy?.()})};document.addEventListener('visibilitychange',wakeUp);
  const stop=()=>{left=true;document.removeEventListener('visibilitychange',wakeUp);cl.forEach((m,i)=>{if(boxes[i].up){m.publish(mine,'',{qos:1,retain:true});m.publish(flag,'',{qos:1,retain:true})}m.end()})};
  for(let i=0;i<120&&!boxes.some(b=>b.up);i++)await new Promise(r=>setTimeout(r,100));
  if(!boxes.some(b=>b.up)){stop();throw Error('relays down')}
  return{say:s=>{last=JSON.stringify({...s,q:q=Math.max(q+1,Date.now())});cl.forEach((m,i)=>boxes[i].up&&m.publish(mine,last,keep))},leave:stop}}
