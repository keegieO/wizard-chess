// Page logic: turns, menus, typed orders, clocks, saving.
import {Chess,LEVELS,think,mFrom,mTo,mPromo,mFlag,sqName,sqOf} from './engine.js';
import {createScene,GLYPH} from './scene.js';
import {pack,unpack,readCode,linkFor,linkForDuel,connect,rid,hosted,liveHere,trace} from './net.js';
import {sfx,wake,levels,loudness,preload,track} from './sound.js';
import {Duel,HOUSES,CLASSES,CARDS,STATS,CAP,QUIZ,cleanChar,statsOf,costFor,rival,seedOf,replay,packActs,readActs,cpuCard,houseFrom,WOODS,CORES,levelOf,RANK,XP,pointsFor,wandLen,feel,needsRoll,DC} from './duel.js';
import {STORY,BOOK,AFTER,PIECE,FLAVOR} from './lore.js';
import {wandPic,pic,crest,plan,SUIT,SNAME} from './art.js';
const $=i=>document.getElementById(i),KEY='wizard-chess-v1',NAMES=['','Pawn','Knight','Bishop','Rook','Queen','King'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cfg={mode:'cpu',level:1,side:'w',clock:0,badges:true,cine:!calm,fast:false,sound:true,vol:{m:.5,f:.8,a:.5},turn:true,duel:true,ch:null,ch2:null,xp:0,kind:'story',at:0,tale:0,fails:0,tips:[]};
let g=new Chess(),moves=[],sans=[],took=[],me=0,sel=-1,busy=true,over=null,hint=null,clk=[0,0],S,started=false,run=0,viewSide=0;
let sure=0,net=null,wire=null,friend=null,here=false,link='off'; // net: {code, c: my id, no: game number, resigned}; wire: live connection, if any; friend: their last live state
let D=null,notes=[],pickd=null; // D: the house duel, if this is one; notes: cards cast before each move; pickd: the card in hand being aimed {k,a}
const legal=()=>D?D.free():g.legal(),duelling=()=>D||(net&&net.duel);
const save=()=>{const j=JSON.stringify(state());for(const b of ['sessionStorage','localStorage'])try{self[b].setItem(KEY,j)}catch{}},state=()=>({cfg,moves,me,clk,over,started,net,duel:D?{chars:D.ch,seed:D.seed,acts:D.acts}:null});
const say=t=>$('say').textContent=t;
const tale=()=>!net&&cfg.kind=='story'?STORY[cfg.tale]:null,level=()=>{const t=tale();return t?Math.max(0,t.lv-(cfg.fails>>1)):cfg.level};
const glyph=p=>`<svg viewBox="0 0 45 45" aria-hidden="true"><path fill-rule="evenodd" fill="#2b1a10" d="${GLYPH[p]}"/></svg>`;
const icon=(p,dark)=>`<svg viewBox="0 0 45 45"><path fill-rule="evenodd" fill="${dark?'#c58ae0':'#fbeed3'}" d="${GLYPH[p]}"/></svg>`;
const human=()=>!(net?.duel&&!D)&&(cfg.mode=='two'||g.s==me),sideName=s=>D?D.ch[s].name:s?'Thorn Court':'Sun Court';

// ---- thinking ----
let W=null,wid=0;const pend=new Map();
try{W=new Worker('./worker.js',{type:'module'});W.onmessage=({data})=>{pend.get(data.id)?.(data.move);pend.delete(data.id)};W.onerror=()=>{W=null;for(const [id,f] of pend){pend.delete(id);f(null)}}}catch{W=null}
const duelMsg=()=>({chars:D.ch,seed:D.seed,acts:D.acts});
const ponder=async level=>{const here=()=>new Promise(r=>setTimeout(()=>{if(D){const d=replay(D.ch,D.seed,D.acts);return r(think(d.g,level,Array(20).fill('-'),d.free()))}const c=new Chess();for(const m of moves)c.make(m);r(think(c,level,sans))},40));
  if(!W)return here();const m=await new Promise(r=>{const id=++wid;pend.set(id,r);W.postMessage(D?{id,level,duel:duelMsg()}:{id,moves,sans,level})});return m??here()};
const ponderCard=level=>new Promise(r=>{if(!W)return setTimeout(()=>r(cpuCard(replay(D.ch,D.seed,D.acts),level)),40);const id=++wid;pend.set(id,r);W.postMessage({id,level,card:true,duel:duelMsg()})});

// ---- drawing the page around the board ----
function marks(){const l=moves.at(-1);S.status(D?D.fx:[]);if(pickd)return S.marks({aim:true,sel:pickd.a[0]??null,moves:D.aims(pickd.k,pickd.a).map(q=>[q,g.b[q]?1:0])});S.marks({last:l?[mFrom(l),mTo(l)]:null,sel:sel<0?null:sel,check:g.inCheck()&&!busy?g.k[g.s]:null,hint,moves:sel<0?[]:legal().filter(m=>mFrom(m)==sel&&(!mPromo(m)||mPromo(m)==5)).map(m=>[mTo(m),mFlag(m)&1])})}
function ui(){
  const V=[0,1,3,3,5,9,0],pts=[0,0];took.forEach(p=>pts[p>>3^1]+=V[p&7]);
  for(const [id,s] of [['pTop',viewSide^1],['pBot',viewSide]]){const e=$(id);e.classList.toggle('on',!over&&started&&g.s==s);const C=D?.ch[s];e.style.setProperty('--h',C?HOUSES[C.house].col:'transparent');e.querySelector('.face').hidden=!C;if(C){const u=S.portrait(C)+'';if(e.querySelector('.face img').src!=u)e.querySelector('.face img').src=u;e.querySelector('.face span').innerHTML=crest(C.house)}e.querySelector('small').textContent=C?HOUSES[C.house].name+', '+CLASSES[C.cls].name+(net?here?', here now':', away':''):'';if(C&&net&&s==me)e.querySelector('small').textContent=HOUSES[C.house].name+', '+CLASSES[C.cls].name;
    e.querySelector('.held').innerHTML=C&&(cfg.mode!='two'?s!=me:s!=g.s)?`<em title="Spell points">${D.pts[s]}</em>`+D.hand[s].map(k=>cfg.mode!='two'&&D.seen[me]?`<u title="${CARDS[k].name}" style="--c:${SUIT[CARDS[k].suit]}">${pic(k)}</u>`:'<u class="bk"></u>').join(''):'';
    e.querySelector('b').textContent=D?C.name:cfg.mode!='two'?(s==me?'You':net?here?'Friend is here':'Friend':'Computer')+', '+sideName(s):sideName(s);
    const d=pts[s]-pts[s^1];e.querySelector('.took').innerHTML=took.filter(p=>p>>3!=s).sort((a,b)=>(b&7)-(a&7)).map(p=>icon(p&7,p>>3)).join('')+(d>0?`<i>+${d}</i>`:'');
    const t=e.querySelector('time');t.hidden=!cfg.clock;const c=Math.max(0,Math.ceil(clk[s]));t.textContent=(c/60|0)+':'+String(c%60).padStart(2,'0')}
  $('moves').innerHTML=sans.map((x,i)=>(i%2?'':`<em>${i/2+1}.</em>`)+(notes[i]||[]).map(n=>`<i>${n}</i>`).join('')+`<span>${x}</span>`).join('')+(notes[sans.length]||[]).map(n=>`<i>${n}</i>`).join('')||'No moves yet';$('moves').scrollLeft=1e6;
  $('undoB').textContent=net?sure?'Sure?':'Resign':'Undo';$('undoB').disabled=net?!!over||busy:!moves.length||(cfg.mode=='cpu'&&moves.length<=me);$('hintB').textContent=net?'Invite':'Hint';$('hintB').disabled=net?false:!!over||!human()||busy;$('viewB').textContent=S?.view=='top'?'Hall view':'Top view';hand()}
function status(){if(over)return say(over.text);const c=g.inCheck();if(net?.duel&&!D)return say('Waiting for your friend’s wizard');if(D&&cfg.mode=='cpu'&&!human())return say((c?'Check. ':'')+sideName(g.s)+' is thinking');if(net&&g.s!=me)return say(here?'Your friend is thinking':link=='on'?'Waiting for your friend':link=='wait'?'Connecting':'Not connected live');if(cfg.mode=='cpu'&&!human())return say((c?'Check. ':'')+'The computer is thinking');
  say((c?'Check. ':'')+(cfg.mode!='two'?c?'Save your king':D&&!D.did&&D.hand[me].some((_,i)=>D.can(i))?'Your move, or cast a card first':'Your move':sideName(g.s)+' to move'))}

// ---- playing ----
// ---- cards: one a turn, before your move ----
function hand(){coach();const H=$('hand'),s=D?cfg.mode=='two'?g.s:me:0;document.body.classList.toggle('duel',!!duelling()&&started);H.hidden=!D;$('aim').hidden=!pickd;document.body.classList.toggle('aiming',!!pickd);if(!D)return;const mine=g.s==s&&human()&&!busy&&!over,C=D.ch[s],A=CLASSES[C.cls];
  const one=(k,id,name,cost,col,ok)=>`<button class="cl${ok?'':' off'}${pickd&&pickd.k===k?' up':''}" data-c="${k}" style="--c:${col}" aria-label="${name}${cost==null?', your class ability':', costs '+cost}">${pic(id)}<b>${name}</b>${cost==null?'<i>1×</i>':`<i>${cost}</i>`}</button>`;
  H.innerHTML=`<div class="pts" role="img" aria-label="${D.pts[s]} spell points of ${CAP}"><b>${D.pts[s]}</b><span>spell points</span></div>`+[...D.hand[s]].map((id,i)=>one(i,id,CARDS[id].name,D.cost(s,i),SUIT[CARDS[id].suit],mine&&D.can(i))).join('')+one('a',C.cls,A.ab,null,'#8a6420',mine&&D.can('a'));
  if(pickd){const id=pickd.k=='a'?C.cls:D.hand[s][pickd.k],c=pickd.k=='a'?A:CARDS[id],ok=mine&&D.can(pickd.k),n=(c.t||[]).length,b=$('aim');b.style.setProperty('--c',pickd.k=='a'?'#8a6420':SUIT[c.suit]);b.querySelector('b').textContent=pickd.k=='a'?A.ab:c.name;b.querySelector('small').textContent=pickd.k=='a'?A.name+' ability, once a game':SNAME[c.suit]+', costs '+D.cost(s,pickd.k);
    b.querySelector('p').textContent=c.tx+' '+(ok&&needsRoll(id)?odds(s,id):'')+(ok?n?pickd.a.length?'Now tap where.':'Tap a marked square.':'':pickd.k=='a'?D.used[s]?'You’ve used it this game.':mine?'Nothing to use it on right now.':'Wait for your turn.':!mine?'Wait for your turn.':D.did?'You’ve cast a card this turn.':D.pts[s]<D.cost(s,pickd.k)?`You have ${D.pts[s]} spell ${D.pts[s]==1?'point':'points'}. You gain one every second turn.`:'Nothing to use it on right now.');$('aimC').hidden=!ok||!!n}}
const odds=(s,id)=>{const pc=d=>Math.round(D.odds(s,id,d)*100)+'%';if(id=='purse')return`Chance to work: ${pc(10)}. `;const k=[...new Set(D.aims(pickd.k,[]).map(q=>g.b[q]&7))].sort();return'Chance to hit: '+k.map(t=>`${PIECE[t].c} ${pc(DC[t])}`).join(', ')+'. '};
$('hand').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;wake();sfx.tap();const k=b.dataset.c=='a'?'a':+b.dataset.c;if(b.classList.contains('up'))return drop();sel=-1;hint=null;pickd={k,a:[]};const mine=g.s==(cfg.mode=='two'?g.s:me)&&human()&&!busy&&!over;hand();if(mine&&D.can(k))marks()};
const drop=()=>{pickd=null;hand();marks();if(!busy)status()};
$('aimX').onclick=()=>{sfx.tap();drop()};$('aimC').onclick=()=>{const p=pickd;pickd=null;cast(p.k,[])};
async function cast(k,a){const r=run,ev=D.cast(k,a);if(!ev)return false;ev.fx=D.fx.map(x=>({...x}));pickd=null;sel=-1;hint=null;busy=true;(notes[sans.length]??=[]).push(ev.name);took=D.dead.flatMap((l,s)=>l.map(t=>t+s*8));tell();save();S.marks({});ui();say(`${D.ch[ev.side].name} casts ${ev.name}`+(ev.at.length?` on ${sqName(ev.at.at(-1))}`:''));
  if(ev.roll){const q=ev.roll;ev.onRoll=()=>{if(r==run)say(`Rolled ${q.n}, plus ${q.b} is ${q.n+q.b}. Needed ${q.dc}. `+(q.crit?'Critical hit!':q.n==1?'A 1 always misses.':q.hit?'It hits.':'It misses.'))};if(!q.hit)notes[sans.length][notes[sans.length].length-1]+=' (missed)'}
  await S.cast(ev,g.b);if(r!=run)return false;S.calm();busy=false;const res=D.result();ui();marks();status();if(res){finish(res);ending(r);return false}if(net)pump();return true}
async function cpuTurn(next){const r=run;busy=true;ui();if(D){const c=await ponderCard(level());if(r!=run||over)return;if(c){await S.wait(.3);if(r!=run)return;const ok=await cast(...c);if(r!=run||!ok)return;busy=true;ui();status();await S.wait(.25)}}
  const [m]=await Promise.all([next||ponder(level()),S.wait(.35)]);if(r==run&&!over)play(m)}
async function play(m){
  if(over||!m)return;pickd=null;
  const r=run,f=mFrom(m),t=mTo(m),fl=mFlag(m),p=g.b[f],s=g.s,capAt=fl&4?t+(s?16:-16):t,cap=fl&1?g.b[capAt]:0,san=g.san(m);
  if(!(D?D.move(m):g.make(m)))return;moves.push(m);sans.push(san);if(cap)took.push(cap);sel=-1;hint=null;busy=true;over=null;if(D)took=D.dead.flatMap((l,s)=>l.map(t=>t+s*8));const res=D?D.result():g.result();if(res)finish(res,true);tell();ui();marks();save();
  const n=NAMES[mPromo(m)?1:p&7];say(fl&8?'The king castles':cap?`${n} takes ${NAMES[cap&7].toLowerCase()} on ${sqName(t)}`:`${n} to ${sqName(t)}`);
  const next=!D&&!res&&cfg.mode=='cpu'&&g.s!=me?ponder(level()):null;
  await S.move({from:f,to:t,cap,capAt,castle:fl&8?(t>f?[t+1,t-1]:[t-2,t+1]):null,promo:mPromo(m)?g.b[t]:0});if(r!=run)return;S.calm();
  busy=false;if(g.inCheck()&&!res)sfx.check();ui();marks();status();
  if(res)return ending(r);
  if(net)return pump();
  if(cfg.mode=='two'&&cfg.turn){await turnTo(g.s);if(r!=run)return}
  if(cfg.mode=='cpu'&&g.s!=me)cpuTurn(next)}
const turnTo=s=>{viewSide=s;ui();return S.setSide(s)};
function finish(res){const you=cfg.mode!='two';over={...res,text:res.win<0?'Draw':you?(res.win==me?'You win':'You lose'):sideName(res.win)+' wins'};over.why=res.why}
const reward=()=>{if(!D||cfg.mode=='two'||over.paid)return'';over.paid=true;const a=levelOf(cfg.xp),n=over.win==me?(cfg.mode=='net'||net?120:70+30*level()):over.win<0?50:30;cfg.xp=(cfg.xp||0)+n;const b=levelOf(cfg.xp);if(live)live.xp=cfg.xp;if(cfg.ch)cfg.ch.lv=b;return` You earned ${n} XP.`+(b>a?` You are now level ${b}, ${RANK[b-1]}.`+(pointsFor(b)>pointsFor(a)?' You have a new point to spend on your wizard.':''):` ${XP-cfg.xp%XP} to the next level.`)};
async function ending(r){const xp=reward();if(over.win<0)sfx.draw();save();status();ui();if(over.win>=0){(cfg.mode=='two'||over.win==me)?sfx.win():sfx.lose();if(over.why=='checkmate')await S.finale(over.win,g.k[over.win^1])}if(r!=run)return;const W=tale();if(W){const won=over.win==me;if(won&&!over.told){over.told=true;cfg.at=Math.max(cfg.at,cfg.tale+1);cfg.fails=0}else if(!won&&!over.told){over.told=true;cfg.fails++}if(live)Object.assign(live,{at:cfg.at,fails:cfg.fails});save();await talk(won?W.win:W.lose,W);if(r!=run)return}
  $('againB').textContent=W?over.win==me?cfg.tale<STORY.length-1?'Next chapter':'Back to the menu':'Try again':'Play again';
  $('over').querySelector('h2').textContent=over.text;const n=Math.ceil(moves.length/2);$('over').querySelector('p').textContent=(over.win<0?'It is a draw: '+over.why:'By '+over.why)+`, after ${n} ${n==1?'move':'moves'}.`+xp+(W&&over.win!=me&&cfg.fails>1&&cfg.fails%2==0&&W.lv-(cfg.fails>>1)>=0?` ${W.ch.name} will go easier on you next time.`:'')+(W&&over.win==me&&cfg.tale==STORY.length-1?' You finished the story. There’s a new page in the lore book.':'');$('over').hidden=false;$('againB').focus()}
function rebuildDuel(chars,seed,acts){run++;pend.clear();D=new Duel(chars,seed);D.seed=seed;g=D.g;moves=[];sans=[];notes=[];for(const x of acts){if(typeof x=='number'){if(!D.free().includes(x))break;const t=g.san(x);if(!D.play(x))break;moves.push(x);sans.push(t)}else{const id=x[0]=='a'?null:D.hand[g.s][+x.split('.')[0].slice(1)],s=g.s;if(!D.play(x))break;(notes[sans.length]??=[]).push(id?CARDS[id].name:CLASSES[D.ch[s].cls].ab)}}
  took=D.dead.flatMap((l,s)=>l.map(t=>t+s*8));sel=-1;hint=pickd=null;busy=false;S.setDuel(D.ch);S.sync(g.b)}
function rebuild(list){D=null;notes=[];pickd=null;S.setDuel(null);run++;pend.clear();g=new Chess();moves=[];sans=[];took=[];for(const m of list){const fl=mFlag(m),t=mTo(m);if(!g.legal().includes(m))break;if(fl&1)took.push(g.b[fl&4?t+(g.s?16:-16):t]);sans.push(g.san(m));g.make(m);moves.push(m)}sel=-1;hint=null;busy=false;S.sync(g.b)}
async function resume(){track(duelling()?'duel':'hall');ui();marks();status();if(over)return;if(net)return pump();if(cfg.mode=='cpu'&&g.s!=me)cpuTurn()}
async function start(){if(cfg.duel&&!cfg.ch){if(!await maker('ch'))return}if(cfg.duel&&cfg.mode=='two'&&!cfg.ch2){if(!await maker('ch2'))return}hangUp();net=null;if(tale()){$('menu').hidden=true;track('hall');await talk([...(cfg.tale==0&&!cfg.fails&&!cfg.at?[['','Tollmere Castle, in the far north. Eight hundred years old, and snowed in for most of them.'],['','Four hundred years ago the two halves of this castle went to war. They ended it with an oath: from then on, every quarrel would be settled on the board, by the witches and wizards who swore to stand on it.'],['','They’re still standing on it.']]:[]),...tale().pre],tale())}begin(null)}
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]>>>1;
function begin(side){over=null;sure=0;started=true;if(tale())cfg.clock=0;me=tale()?tale().side:cfg.side=='r'?Math.random()*2|0:cfg.side=='b'?1:0;if(cfg.mode=='two')me=0;if(side!=null){me=side;cfg.clock=0}clk=[cfg.clock*60,cfg.clock*60];viewSide=me;
  if(net?.duel){rebuild([]);meet()}else if(cfg.duel&&!net){cfg.ch.lv=levelOf(cfg.xp);let o=cfg.mode=='two'?cfg.ch2:tale()?tale().ch:rival(cfg.ch.lv);if(cfg.mode=='cpu'&&!tale())for(let i=0;i<20&&o.house==cfg.ch.house;i++)o=rival(cfg.ch.lv);rebuildDuel(me?[o,cfg.ch]:[cfg.ch,o],newSeed(),[])}else rebuild([]);
  $('menu').hidden=$('over').hidden=true;S.setSide(me);if(!calm)S.intro();save();resume()}
function undo(){if(net)return resign();if(!moves.length)return;
  if(D){let a=[...D.acts];const back=()=>{while(a.length&&typeof a.at(-1)!='number')a.pop();a.pop();while(a.length&&typeof a.at(-1)!='number')a.pop()};if(cfg.mode=='cpu'){if(moves.length<=me)return;if(moves.length%2==me)back()}back();over=null;$('over').hidden=true;rebuildDuel(D.ch,D.seed,a);viewSide=cfg.mode=='two'&&cfg.turn?g.s:viewSide;S.setSide(viewSide);save();return resume()}
  let n=1;if(cfg.mode=='cpu'){n=moves.length%2==me?2:1;if(moves.length<=me)return}over=null;$('over').hidden=true;rebuild(moves.slice(0,Math.max(0,moves.length-n)));viewSide=cfg.mode=='two'&&cfg.turn?g.s:viewSide;S.setSide(viewSide);save();resume()}
function askPromo(ms){return new Promise(r=>{const b=$('promo').querySelector('.row');b.innerHTML=[5,4,3,2].map(p=>`<button data-p="${p}">${icon(p,g.s)}${NAMES[p]}</button>`).join('');$('promo').hidden=false;b.firstChild.focus();b.onclick=e=>{const k=e.target.closest('button');if(k){$('promo').hidden=true;r(ms.find(m=>mPromo(m)==k.dataset.p))}}})}
async function tap(q){if(over||busy||!started)return;if(!human())return;if(pickd){const {k,a}=pickd;if(!D.can(k)||!D.aims(k,a).includes(q))return drop();a.push(q);sfx.select();if(a.length<(D.spec(k).t||[]).length){hand();return marks()}pickd=null;return cast(k,a)}const own=g.b[q]&&g.b[q]>>3==g.s;
  if(sel>=0&&!own){const ms=legal().filter(m=>mFrom(m)==sel&&mTo(m)==q);if(ms.length)return play(ms.length>1?await askPromo(ms):ms[0]);sel=-1;marks();return status()}
  if(own){sel=sel==q?-1:q;hint=null;sfx.select();marks();if(sel>=0)say(legal().some(m=>mFrom(m)==q)?`${PIECE[g.b[q]&7].n} (${PIECE[g.b[q]&7].c}). ${PIECE[g.b[q]&7].how.split('. ')[0].replace(/\.$/,'')}.`:D?.held(q,'frost')?`That ${NAMES[g.b[q]&7].toLowerCase()} is frozen this turn`:`That ${NAMES[g.b[q]&7].toLowerCase()} has no legal move`);else status()}}

// ---- typed orders: "knight to f3", "Nf3", "bishop takes c6", "castle", "e2 e4", "pawn to e8 queen" ----
function parse(t){t=t.trim();const L=legal(),bare=x=>x.replace(/[+#=x!?\s-]/g,''),ex=L.filter(m=>{const s=bare(g.san(m)),u=bare(t);return s==u||(u.toLowerCase()==s.toLowerCase()&&!/^b/i.test(u))});if(ex.length==1)return ex;
  const s=t.toLowerCase();if(/castle|^[o0]-?[o0]/.test(s)){const long=/queen|long|left|[o0]-?[o0]-?[o0]/.test(s);return L.filter(m=>mFlag(m)&8&&(mTo(m)<mFrom(m))==long)}
  const sq=s.match(/[a-h][1-8]/g);if(!sq)return null;const to=sqOf(sq.at(-1)),head=s.slice(0,s.lastIndexOf(sq.at(-1))),tail=s.slice(s.lastIndexOf(sq.at(-1))+2),w={pawn:1,knight:2,horse:2,bishop:3,rook:4,tower:4,castle:4,queen:5,king:6};let p=0;for(const k in w)if(head.includes(k)){p=w[k];break}
  if(!p){const c=t.trim().match(/^([NBRQK])/);if(c)p=' PNBRQK'.indexOf(c[1])}
  let r=L.filter(m=>mTo(m)==to&&(!p||(g.b[mFrom(m)]&7)==p));if(sq.length>1)r=r.filter(m=>mFrom(m)==sqOf(sq[0]));else if(!p){const pw=r.filter(m=>(g.b[mFrom(m)]&7)==1);if(pw.length)r=pw}
  const f=head.match(/\b([a-h])\b(?!\w)/);if(r.length>1&&f&&!mPromo(r[0]))r=r.filter(m=>sqName(mFrom(m))[0]==f[1]);
  if(r.length>1&&r.every(mPromo)){let q=0;for(const k in w)if(tail.includes(k))q=w[k];if(q)r=r.filter(m=>mPromo(m)==q)}return r}
$('cast').onsubmit=async e=>{e.preventDefault();wake();const i=$('spell'),t=i.value;if(!t.trim())return;if(t.trim().toLowerCase()=='report'){i.value='';$('repT').textContent=trace.join('\n')||'Nothing yet';$('rep').hidden=false;return}if(over||!started)return say('Start a new game first');if(busy||!human())return say('Wait for your turn');
  const r=parse(t);if(!r)return sfx.no(),say('Name a square, like knight to f3');if(!r.length)return sfx.no(),say('No piece can legally do that');
  if(r.length>1&&!r.every(m=>mPromo(m)&&mFrom(m)==mFrom(r[0])))return sfx.no(),say('Which one? '+[...new Set(r.map(m=>sqName(mFrom(m))+' '+sqName(mTo(m))))].join(' or '));
  i.value='';if(matchMedia('(pointer:coarse)').matches)i.blur();play(r.length>1?await askPromo(r):r[0])};

// ---- menu ----
const OPT={kind:[['story','Story'],['duel','House duel'],['plain','Classic chess']],mode:[['cpu','Computer'],['two','Same device'],['net','Friend online']],level:LEVELS.map((l,i)=>[i,l.name]),side:[['w','Light, goes first'],['b','Dark, goes second'],['r','Random']],clock:[[0,'None'],[3,'3 min'],[5,'5 min'],[10,'10 min']]};
const SET={cine:'Battle camera',badges:'Piece badges',fast:'Fast fights',turn:'Turn board for friend'};
function menuUI(){if(cfg.kind=='story')cfg.mode='cpu';for(const k in OPT)document.querySelector(`[data-k=${k}]`).innerHTML=OPT[k].map(([v,t])=>`<label><input type="radio" id="${k}-${v}" name="${k}" value="${v}" ${+cfg[k]==v||cfg[k]===v?'checked':''}><span>${t}</span></label>`).join('');
  $('sets').className='seg';$('sets').innerHTML=Object.entries(SET).map(([k,t])=>`<label><input type="checkbox" id="set-${k}" data-s="${k}" ${cfg[k]?'checked':''}><span>${t}</span></label>`).join('');menuSync()}
function menuSync(){$('wizB').hidden=!cfg.duel;const T=cfg.kind=='story';$('duelN').textContent=T?'Eight games that tell the story of Tollmere Castle. Beat one to open the next.':cfg.duel?'Chess, plus a wizard on each side. You can cast one spell before each move.':'Just chess, with living pieces. No spells, no dice.';$('taleB').hidden=!T;$('fOpp').hidden=T;if(T)taleList();for(const [id,k] of [['w1','ch'],['w2','ch2']]){const e=$(id),c=cfg[k];e.hidden=k=='ch2'&&cfg.mode!='two';e.innerHTML=c?`<img alt="" src="${S?S.portrait(c):''}"><span class="cr">${crest(c.house)}</span><span><b></b><small>${HOUSES[c.house].name}, level ${k=='ch'?levelOf(cfg.xp):c.lv}<br>${WOODS[c.wood].name} and ${CORES[c.core].name.toLowerCase()} wand</small></span><u>Change</u>`:`<span><b>${k=='ch'?'Make your wizard':'Make player two’s wizard'}</b><small>Pick a house, a wand and a look</small></span><u>Start</u>`;if(c)e.querySelector('b').textContent=c.name}$('netLive').hidden=!liveHere();$('netGo').hidden=liveHere();$('fSide').hidden=T||cfg.mode=='two'||(cfg.mode=='net'&&!liveHere());if(hosted())$('netFine').textContent='Your friend just opens the link. Moves show up live, no account needed.';$('fLevel').hidden=T||cfg.mode!='cpu';$('fClock').hidden=T||cfg.mode=='net';$('startB').hidden=cfg.mode=='net';$('startB').textContent=T?`Play chapter ${cfg.tale+1}`:'Start game';$('netBox').hidden=cfg.mode!='net';$('note').textContent=LEVELS[cfg.level].note;$('contB').hidden=!started||!!over}
let booted=false;const apply=()=>{levels({...cfg.vol,on:cfg.sound});sndUi();S?.setBadges(cfg.badges);S?.setCine(cfg.cine);S?.setSpeed(cfg.fast?1.9:1)};
// ---- sound: one mute button and three sliders, always in reach ----
function sndUi(){const on=cfg.sound&&(cfg.vol.m||cfg.vol.f||cfg.vol.a),ic=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/>${on?'<path d="M16 8.5q3 3.500 0 7M18.500 5.500q6 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>':'<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'}</svg>`;$('sndB').innerHTML=ic;$('sndB').setAttribute('aria-label',on?'Sound settings':'Sound settings, muted');$('muteB').textContent=cfg.sound?'Mute':'Unmute';$('muteB').className=cfg.sound?'':'go';for(const k of ['m','f','a']){const e=$('v-'+k),v=Math.round(cfg.vol[k]*100);e.value=v;e.style.setProperty('--v',v+'%');$('o-'+k).textContent=v?v+'%':'Off'}$('vols').classList.toggle('off',!cfg.sound)}
const setSound=(on,k,v)=>{cfg.sound=on;if(k)cfg.vol={...cfg.vol,[k]:v};if(live)Object.assign(live,{sound:cfg.sound,vol:cfg.vol});levels({...cfg.vol,on});sndUi();save()};
$('sndB').onclick=()=>{wake();sndUi();$('snd').hidden=false;sfx.tap()};$('sndX').onclick=()=>{sfx.tap();$('snd').hidden=true};$('muteB').onclick=()=>{wake();setSound(!cfg.sound);if(cfg.sound)sfx.good()};
$('vols').oninput=e=>{wake();setSound(true,e.target.id.slice(2),e.target.value/100)};$('vols').onchange=e=>{if(e.target.id=='v-f')sfx.bolt()};
$('volR').onclick=()=>{cfg.vol={m:.5,f:.8,a:.5};setSound(true);sfx.good()};$('snd2').onclick=()=>$('sndB').onclick();
addEventListener('keydown',e=>{if(e.key.toLowerCase()=='m'&&!e.ctrlKey&&!e.metaKey&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'')){wake();setSound(!cfg.sound)}});
$('ios').hidden=!/iPhone|iPad|iPod/.test(navigator.userAgent);
let live=null; // choices in the menu only reach a running game once it starts
$('setup').onchange=e=>{const i=e.target;if(i.dataset.s){cfg[i.dataset.s]=i.checked;if(live)live[i.dataset.s]=i.checked;apply()}else if(i.name=='kind'){cfg.kind=i.value;cfg.duel=i.value!='plain';if(i.value=='story')cfg.mode='cpu'}else{if(i.name=='tale')cfg.fails=0;cfg[i.name]=isNaN(i.value)?i.value:+i.value}sfx.tap();menuSync()};
$('setup').onsubmit=e=>{e.preventDefault();wake();if(cfg.mode=='net')return $('codeI').value.trim()?join($('codeI').value):null;live=null;start()};
$('menuB').onclick=()=>{wake();sfx.page();track('menu');live={...cfg};menuUI();$('menu').hidden=false};
$('contB').onclick=()=>{wake();if(live)cfg={...live,ch:cfg.ch,ch2:cfg.ch2};live=null;sfx.page();track(duelling()?'duel':'hall');$('menu').hidden=true;ui();save();if(!moves.length||waiting){waiting=false;if(!busy)resume()}};let waiting=false;
$('undoB').onclick=()=>{wake();undo()};$('flipB').onclick=()=>{if(!S.info.ctl)return;turnTo(viewSide^1)};$('viewB').onclick=()=>{if(!S.info.ctl)return;S.setView(S.view=='top'?'tilt':'top');ui()};
$('hintB').onclick=async()=>{if(net)return invite();const r=run;say('Looking for a move');$('hintB').disabled=true;const m=await ponder(3);if(r!=run||!human()||busy)return;hint=[mFrom(m),mTo(m)];sel=-1;marks();say(`Try ${NAMES[g.b[mFrom(m)]&7].toLowerCase()} to ${sqName(mTo(m))}`);$('hintB').disabled=false};
$('againB').onclick=()=>{$('over').hidden=true;if(net){net.no++;net.resigned=false;if(net.duel)net.ch=cleanChar({...cfg.ch,lv:levelOf(cfg.xp)});begin(me^1);tell();return}if(tale()&&!(over?.win==me&&cfg.tale==STORY.length-1)){if(over?.win==me)cfg.tale++;return start()}menuUI();track('menu');$('menu').hidden=false};$('lookB').onclick=()=>$('over').hidden=true;
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('menu').hidden&&!$('contB').hidden)$('contB').click();else if(!$('over').hidden)$('over').hidden=true;else if(pickd)drop();else{sel=-1;S&&marks()}}});

// ---- a friend on another device ----
const netSay=t=>{$('netMsg').textContent=t;$('netMsg').hidden=!t};
const hangUp=()=>{wire?.leave();wire=null;friend=null;here=false;setLink('off')};
const setLink=x=>{link=x;$('invN').textContent=x=='on'?'Live is on. The game starts when your friend joins.':x=='wait'?'Connecting live.':'Claude hasn’t connected you live. Sign in to Claude, and make sure you were invited by email.';$('invS').hidden=hosted()};
const tell=()=>{if(net&&wire)wire.say(net.duel?{c:net.c,no:net.no,s:me,du:1,ch:net.ch,k:(net.resigned?'x!':'w!')+(D?packActs(D.acts):'')}:{c:net.c,no:net.no,s:me,k:pack(moves,'000',net.resigned)})};
const sideOf=()=>cfg.side=='r'?Math.random()*2|0:cfg.side=='b'?1:0;
// Both wizards known: the duel can begin. The shuffle comes from the game's code, so both screens deal the same cards.
function meet(){const o=friend?.du&&friend.no==net.no&&friend.s==(me^1)?cleanChar(friend.ch):net.foe;if(D||!o)return false;net.foe=null;rebuildDuel(me?[o,net.ch]:[net.ch,o],seedOf(net.code+'/'+net.no),[]);save();tell();return true}
function pumpDuel(){if(friend.no>net.no){net.no=friend.no;net.resigned=false;net.ch=cfg.ch;net.foe=null;$('over').hidden=true;begin(friend.s^1);tell()}
  if(friend.no<net.no||!friend.du)return;if(!D){if(meet()){ui();marks();status();if(!calm)S.intro()}else return}if(over)return;const l=readActs(friend.k.slice(2)),n=D.acts.length;if(!l)return;
  if(l.length>n&&D.acts.every((x,i)=>x===l[i])){if(l.length>n+4||g.s==me){const keep=l.length-(g.s==me?0:1);if(!replay(D.ch,D.seed,l))return;rebuildDuel(D.ch,D.seed,l.slice(0,keep));ui();marks();save();const e=D.result();if(e){finish(e);return ending(run)}if(D.acts.length==l.length){tell();return status()}}
    const x=l[D.acts.length];if(typeof x=='number')play(x);else{const [k,...a]=x.split('.');cast(k=='a'?'a':+k.slice(1),a.map(Number))}}
  else if(friend.k[0]=='x'){finish({win:me,why:'resignation'});ending(run)}}
function invite(){if(!net)return;$('invT').textContent='Invite your friend';
  $('invP').textContent='Send the link or the code. Your friend joins once, and every move shows up live on both screens.';
  $('invC').textContent=net.code;$('invL').value=net.duel?linkForDuel({code:net.code,side:me,no:net.no,ch:net.ch}):linkFor({code:net.code,side:me,no:net.no,pack:pack(moves,'000',net.resigned)});$('copyB').textContent='Copy link';$('invite').hidden=false;$('copyB').focus()}
$('copyB').onclick=async()=>{const i=$('invL');try{await navigator.clipboard.writeText(i.value);$('copyB').textContent='Copied'}catch{i.focus();i.select();let ok=false;try{ok=document.execCommand('copy')}catch{}$('copyB').textContent=ok?'Copied':'Now copy the selected link'}};
$('repX').onclick=()=>$('rep').hidden=true;
$('shareB').hidden=!(hosted()&&navigator.share);$('shareB').onclick=()=>navigator.share({title:'Wizard chess',text:'Play me at wizard chess',url:$('invL').value}).catch(()=>{});
$('invX').onclick=()=>$('invite').hidden=true;
// The game starts at once. The live connection comes up behind it and is never something to wait for.
function seat(n,side){hangUp();live=null;cfg.mode='net';if(cfg.kind=='story')cfg.kind='duel';net=n;begin(side);dial()}
$('liveB').onclick=async()=>{wake();netSay('');if(cfg.duel&&!cfg.ch&&!await maker('ch'))return;seat({code:rid(5),no:1,c:rid(8),...(cfg.duel?{duel:true,ch:cfg.ch}:{})},sideOf());invite()};
let tries=0;async function dial(){const n=net;setLink('wait');try{
    const w=await connect(n.code,n.c,p=>net===n&&hear(p),on=>{if(net!==n)return;setLink(on?'on':'wait');if(!on)here=false;ui();if(!busy)status()},()=>{if(net===n){wire=null;here=false;setLink('off');ui();if(!busy)status()}});
    if(net!==n)return w.leave();wire=w;tries=0;tell();if(hosted())setLink('on');ui();if(!busy)status()}
  catch(e){console.warn('live play',e.message||e.code);if(net!==n)return;setLink('off');if(!busy)status();if(hosted()&&tries++<20)setTimeout(()=>net===n&&!wire&&dial(),8000)}}
let looking=null;
function join(t){if(!liveHere()){cfg.mode='net';if(cfg.kind=='story')cfg.kind='duel';menuUI();$('menu').hidden=false;return}const l=readCode(t);if(!l)return netSay('That code or link doesn’t look right. Check it and try again.');netSay('');
  if(l.side==null)return byCode(l.code);if(l.duel)return joinDuel(l);
  $('invite').hidden=true;const mine=started&&net?.code==l.code;
  if(mine&&l.side==me&&l.no<=net.no)return own(l);
  if(!mine)seat({code:l.code,no:l.no,c:rid(8),fresh:Date.now()},l.side^1);
  $('menu').hidden=true;adopt(l)}
function own(l){$('own').hidden=false;$('ownK').onclick=()=>{$('own').hidden=true;$('menu').hidden=true;resume()};$('ownF').onclick=()=>{$('own').hidden=true;$('menu').hidden=true;seat({code:l.code,no:l.no,c:rid(8),fresh:Date.now()},l.side^1);adopt(l)}}
// Joining a house duel needs a wizard first, then it goes straight to the board.
async function joinDuel(l,ps){$('invite').hidden=true;if(started&&net?.code==l.code){if(l.side==me&&l.no<=net.no)return ownDuel(l);$('menu').hidden=true;return resume()}
  if(!cfg.ch&&!await maker('ch'))return;const foe=l.ch?cleanChar(l.ch):null;seat({code:l.code,no:l.no,c:rid(8),fresh:Date.now(),duel:true,ch:cfg.ch,foe},l.side^1);$('menu').hidden=true;if(ps)hear(ps)}
function ownDuel(l){$('own').hidden=false;$('ownK').onclick=()=>{$('own').hidden=true;$('menu').hidden=true;resume()};$('ownF').onclick=()=>{$('own').hidden=true;net=null;started=false;joinDuel(l)}}
// A bare five-letter code says nothing about the game, so it needs the live connection to find it.
async function byCode(code){if(started&&net?.code==code)return net.duel?ownDuel({code,no:net.no,side:me,ch:net.ch}):own({code,no:net.no,side:me,moves,resigned:false});
  looking?.();let off=false,w=null;looking=()=>{off=true;w?.leave()};netSay('Looking for that game');const no=t=>{if(!off){looking();netSay(t)}};
  setTimeout(()=>no('Couldn’t find that game live. Make sure they have the game open and that you were invited by email.'),20000);
  try{w=await connect(code,rid(8),ps=>{const h=ps.find(p=>p.here!==false)||ps[0];if(off||!h)return;looking();netSay('');if(h.du)return joinDuel({code,no:+h.no||1,side:h.s,ch:h.ch},ps);seat({code,no:+h.no||1,c:rid(8),fresh:Date.now()},h.s^1);$('menu').hidden=true;hear(ps)},()=>{},()=>no('Claude won’t connect you live. Make sure they have the game open and that you were invited by email.'));if(off)w.leave()}
  catch{no('You can’t join by code here. Make sure they have the game open and that you were invited by email.')}}
function hear(ps){const was=here;ps=ps.filter(p=>p.c!=net.c);
  if(net.fresh&&Date.now()-net.fresh<6000&&ps.some(p=>p.s===me&&p.no==net.no&&p.here!==false)&&ps.some(p=>p.s!==me)){hangUp();net=null;started=false;run++;busy=true;menuUI();$('menu').hidden=false;return netSay('That game already has two players.')}
  friend=ps.filter(p=>p.s===(me^1)||p.no>net.no).sort((a,b)=>(b.here!==false)-(a.here!==false)||b.no-a.no||(b.k[0]=='x')-(a.k[0]=='x')||b.k.length-a.k.length)[0]||null; // a page that just reloaded can linger, so take the furthest state
  here=!!friend&&friend.here!==false;if(here!=was){if(here){$('invite').hidden=true;sfx.joined()}ui();if(!busy)status()}pump()}
function pump(){if(!friend||!net||busy)return;if(net.duel)return pumpDuel();const u=unpack(friend.k);if(u&&Number.isInteger(friend.no))adopt({...u,no:friend.no,side:friend.s},true)}
// Take in the other player's game, from a link or live: a new game, a new move, or a resignation.
function adopt(l,quiet){if(l.no<net.no)return;
  if(l.no>net.no){net.no=l.no;net.resigned=false;$('over').hidden=true;begin(l.side^1);tell();if(!l.moves.length&&!l.resigned)return}
  if(over)return;
  if(l.moves.length>moves.length&&moves.every((m,i)=>l.moves[i]==m)){const last=l.moves.at(-1),n=l.moves.length;
    if(n>moves.length+1||busy)rebuild(l.moves.slice(0,-1));ui();marks();const r=run;busy=false;
    if(g.s!=me){busy=true;S.wait(quiet?.05:.9).then(()=>{if(r!=run)return;busy=false;play(last)})}
    else{rebuild(l.moves);save();tell();const e=g.result();if(e){finish(e);ending(run)}else resume()}}
  else if(l.resigned){finish({win:me,why:'resignation'});ending(run)}
  else if(!quiet)resume()}
function resign(){if(!sure){sure=1;ui();setTimeout(()=>{sure=0;ui()},3000);return}sure=0;net.resigned=true;finish({win:me^1,why:'resignation'});tell();ending(run)}

// ---- clock ----
let last=performance.now();setInterval(()=>{const n=performance.now(),d=(n-last)/1000;last=n;if(!cfg.clock||over||!started||!$('menu').hidden||!moves.length||(busy&&human()))return;if(busy&&S.info.jobs)return;if(net)return;clk[g.s]-=Math.min(d,1);if(clk[g.s]<=0){run++;finish({win:g.s^1,why:'time running out'});busy=false;ending(run)}ui()},250);

// ---- tips: each shows once, at the moment it's useful ----
const TIPS=[['move',()=>moves.length<2,()=>'It’s your turn. Tap one of your wizards, then tap a marked square to send them there.'],
 ['roll',()=>D&&pickd&&needsRoll(pickd.k=='a'?D.ch[g.s].cls:D.hand[g.s][pickd.k]),()=>'Spells aimed at your rival roll a 20-sided die. The better you are at that kind of magic, the better your odds. Moving pieces never needs a roll.'],
 ['aim',()=>D&&pickd,()=>'The board marks everything this spell can reach. Tap a marked square to cast it, or put the card back. It’s free to look.'],
 ['check',()=>g.inCheck(),()=>'Your king is under attack. Move him, block the attacker, or take it.'],
 ['card',()=>D&&moves.length>=2,()=>`These cards are your spells. You can cast one before you move. The number in the corner is the cost, and you have ${D.pts[g.s]} spell points. You get one more every second turn.`],
 ['ab',()=>D&&moves.length>=6,()=>`The card on the right, ${CLASSES[D.ch[g.s].cls].ab}, comes from your best subject. It’s free, but you only get it once a game.`],
 ['win',()=>moves.length>=8,()=>'You win by trapping the other king so he can’t escape. Spells can’t touch a king, so in the end it always comes down to your chess.']];
let tipOn=null;function coach(){if(!over&&started&&$('menu').hidden&&(busy||!human()))return;const t=!over&&started&&$('menu').hidden&&human()&&!busy?TIPS.find(([k,f])=>!cfg.tips.includes(k)&&f()):null;tipOn=t?.[0]||null;$('tip').hidden=!t;if(t)$('tip').querySelector('p').textContent=t[2]()}
$('tipX').onclick=()=>{sfx.tap();if(tipOn)cfg.tips=[...cfg.tips,tipOn];if(live)live.tips=cfg.tips;save();coach()};
// ---- the story ----
let nextLine=null;function talk(L,w){return new Promise(done=>{let i=-1;const r=run,close=()=>{$('talk').hidden=true;nextLine=null;done()};nextLine=()=>{if(++i>=L.length)return close();const [who,text]=L[i],me_=who=='me',c=me_?cfg.ch:who?w.ch:null;i?sfx.tap():sfx.page();$('talk').classList.toggle('mine',me_);$('tFace').hidden=!c;if(c){$('tFace').src=S.portrait(c);$('tFace').style.setProperty('--h',HOUSES[c.house].col)}$('tWho').textContent=me_?cfg.ch.name:who;$('tJob').textContent=me_||!who?'':w.job;$('tText').textContent=text;$('tText').className=who?'':'nar';$('tNext').textContent=i<L.length-1?'Next':'Continue';$('tSkip').hidden=i>=L.length-1;$('tNext').focus()};$('tSkip').onclick=()=>{sfx.tap();close()};$('talk').hidden=false;nextLine()})}
$('tNext').onclick=()=>{wake();nextLine?.()};
function taleList(){cfg.tale=Math.min(cfg.tale,cfg.at,STORY.length-1);const n=Math.min(cfg.at+1,STORY.length);$('tales').innerHTML=STORY.slice(0,n).map((s,i)=>`<label><input type="radio" name="tale" value="${i}" ${cfg.tale==i?'checked':''}><span><img alt="" src="${S?S.portrait(s.ch):''}"><span><b>${i+1}. ${s.t}</b><small>${s.ch.name}, ${s.job}</small></span>${i<cfg.at?'<u>Won</u>':''}</span></label>`).join('')+(n<STORY.length?`<p class="fine">${STORY.length-n} more to unlock. Win this one to open the next.</p>`:'')}
// ---- the lore book ----
const para=t=>t.split('\n').map(x=>`<p>${x}</p>`).join('');
$('loreB').onclick=()=>{wake();sfx.page();const H={Drakemoor:'ember',Vaelorn:'quill',Nightfang:'thorn',Ironhold:'stone'};$('loreT').innerHTML=[...BOOK,...(cfg.at>=STORY.length?[AFTER]:[])].map(([t,x],i)=>`<details ${i==0?'open':''} name="lore"><summary>${H[t]?`<span class="cr">${crest(H[t])}</span>`:''}${t}</summary>${para(x)}</details>`).join('')+`<details name="lore"><summary>The ones on the board</summary>${PIECE.slice(1).map((p,i)=>`<div class="pc">${glyph(i+1)}<p><b>${p.n}</b> (${p.c}). ${p.lore}</p></div>`).join('')}</details>`;$('lore').hidden=false};$('loreX').onclick=()=>{sfx.page();$('lore').hidden=true};
$('howB').onclick=()=>{wake();sfx.page();$('howP').innerHTML=PIECE.slice(1).map((p,i)=>`<div class="pc">${glyph(i+1)}<p><b>${p.n}</b> is the ${p.c}. ${p.how}</p></div>`).join('');$('how').hidden=false};$('howX').onclick=()=>{sfx.page();$('how').hidden=true};$('howT').onclick=()=>{cfg.tips=[];if(live)live.tips=[];save();sfx.good();$('how').hidden=true};

// ---- making a wizard ----
let mk=null;const LOOKS=['Seer','Sorceress','Archmage','Apprentice'];
function maker(slot){return new Promise(done=>{const c=cfg[slot]?JSON.parse(JSON.stringify(cfg[slot])):{name:'',house:'ember',cls:'charms',look:0,ex:[1,1,1,0],wood:'oak',core:'glass'};c.lv=levelOf(cfg.xp);mk={slot,c,done};sfx.page();$('mName').value=c.name;$('maker').hidden=false;mk.old=!!cfg[slot];step(0);drawMaker()})}
function step(n){mk.step=n;document.querySelectorAll('#maker [data-step]').forEach(e=>e.hidden=e.dataset.step!=n);document.querySelectorAll('#mTabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i==n));$('mGo').textContent=mk.old||n==3?'Save wizard':'Next';$('mX').textContent=n&&!mk.old?'Back':'Cancel';$('maker').scrollTop=0}
$('mTabs').onclick=e=>{const b=e.target.closest('button');if(b){sfx.page();step([...b.parentNode.children].indexOf(b))}};
function drawMaker(){const c=mk.c,s=statsOf(cleanChar(c)),left=pointsFor(c.lv)-c.ex.reduce((a,b)=>a+b),H=HOUSES[c.house];$('mPic').src=S.portrait(c);$('mPic').parentNode.style.setProperty('--h',H.col);
  $('mHouse').innerHTML=Object.entries(HOUSES).map(([k,h])=>`<label><input type="radio" name="mh" value="${k}" ${c.house==k?'checked':''}><span class="ho" style="--h:${h.col}">${crest(k)}<b>${h.name}</b></span></label>`).join('');$('mLine').textContent=`${H.line} ${H.like}`;
  $('mClass').innerHTML=Object.entries(CLASSES).map(([k,x])=>`<label><input type="radio" name="mc" value="${k}" ${c.cls==k?'checked':''}><span class="cs">${pic(k)}<b>${x.name}</b></span></label>`).join('');$('mAb').innerHTML=`<b>${CLASSES[c.cls].ab}</b>, once a game. ${CLASSES[c.cls].tx}`;
  $('mLook').innerHTML=LOOKS.map((n,i)=>`<label><input type="radio" name="ml" value="${i}" ${c.look==i?'checked':''}><span>${n}</span></label>`).join('');
  $('mStat').innerHTML=STATS.map((n,i)=>`<div style="--c:${SUIT[i]}"><b>${SNAME[i]}</b><span class="pp" role="img" aria-label="${s[i]} of 7">${Array.from({length:7},(_,k)=>`<i class="${k<s[i]?'f':''}"></i>`).join('')}</span><button type="button" data-m="${i}" aria-label="Less ${n}" ${c.ex[i]?'':'disabled'}>−</button><button type="button" data-p="${i}" aria-label="More ${n}" ${left>0&&s[i]<7?'':'disabled'}>+</button></div>`).join('');$('mLv').textContent=`Level ${c.lv}, ${RANK[c.lv-1]}`;$('mWand').innerHTML=wandPic(c.wood,c.core);const cc=cleanChar({...c,name:$('mName').value});$('mWn').textContent=`${WOODS[c.wood].name} and ${CORES[c.core].name.toLowerCase()}, ${wandLen(cc)} inches, ${feel(cc)}`;for(const [id,L,n,k] of [['mWood',WOODS,'mw','wood'],['mCore',CORES,'mo','core']]){$(id).innerHTML=Object.entries(L).map(([v,x])=>`<label><input type="radio" name="${n}" value="${v}" ${c[k]==v?'checked':''}><span><i style="--c:${x.c}"></i>${x.name}</span></label>`).join('')}$('mWx').textContent=WOODS[c.wood].tx+' '+CORES[c.core].tx;
  $('mLeft').textContent=left?`${left} ${left==1?'point':'points'} left to spend. `:'';}
$('maker').addEventListener('change',e=>{const i=e.target;if(i.name=='mh')mk.c.house=i.value;else if(i.name=='mc')mk.c.cls=i.value;else if(i.name=='ml')mk.c.look=+i.value;else if(i.name=='mw')mk.c.wood=i.value;else if(i.name=='mo')mk.c.core=i.value;else return;sfx.tap();const id=i.name,v=i.value;drawMaker();document.querySelector(`#maker input[name=${id}][value="${v}"]`)?.focus({preventScroll:true})});
$('mStat').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=b.dataset.p;if(p!=null)mk.c.ex[p]++;else mk.c.ex[b.dataset.m]--;sfx.tap();drawMaker()};
const closeMaker=ok=>{const m=mk;$('maker').hidden=true;if(ok){m.c.name=$('mName').value;cfg[m.slot]=cleanChar(m.c);if(live)live[m.slot]=cfg[m.slot];save()}menuSync();m.done(ok)};
$('maker').querySelector('form').onsubmit=e=>{e.preventDefault();wake();if(!mk.old&&mk.step<3){sfx.page();return step(mk.step+1)}sfx.good();closeMaker(true)};$('mX').onclick=()=>{sfx.page();if(mk.step&&!mk.old)return step(mk.step-1);closeMaker(false)};
$('w1').onclick=()=>{wake();maker('ch')};$('w2').onclick=()=>{wake();maker('ch2')};
let qz=null;$('mName').onchange=()=>mk&&drawMaker();$('mQuiz').onclick=()=>{wake();sfx.page();qz={i:0,v:[0,0,0,0]};ask();$('quiz').hidden=false};
function ask(){const Q=QUIZ[qz.i];$('qN').textContent=`Question ${qz.i+1} of ${QUIZ.length}`;$('qT').textContent=Q[0];$('qT').className='q';$('qA').innerHTML=Q[1].map((a,i)=>`<button type="button" data-q="${i}">${a[0]}</button>`).join('')}
// The wand test: wrong wands misbehave first, then one answers.
const MISS=[['It spits sparks across the room and burns a hole in the rug.','spit'],['Every candle in the shop goes out at once.','snuff'],['It goes cold in your hand. Not this one.','frostUi'],['The window cracks from corner to corner.','glass'],['A shelf of boxes jumps off the wall.','boxes'],['It hums, thinks about it, and goes quiet.','hum']];
$('mTry').onclick=()=>{wake();sfx.page();const K=o=>Object.keys(o),R=a=>a[Math.random()*a.length|0],st=statsOf(cleanChar(mk.c)),top=st.indexOf(Math.max(...st)),fit={0:['yew','thornw'],1:['ebony','willow'],2:['oak','rowan'],3:['thornw','ebony']}[top],n=2+(Math.random()*2|0),L=[];let m=[...MISS].sort(()=>Math.random()-.5);const end={wood:Math.random()<.65?R(fit):R(K(WOODS)),core:R(K(CORES))};while(L.length<n){const w={wood:R(K(WOODS)),core:R(K(CORES)),t:m.pop()};if(w.wood!=end.wood||w.core!=end.core)L.push(w)}L.push(end);qz={wands:L,i:0,wave:false};wandStep();$('quiz').hidden=false};
function wandStep(){const w=qz.wands[qz.i],last=qz.i==qz.wands.length-1,nm=`${WOODS[w.wood].name} and ${CORES[w.core].name.toLowerCase()}`;$('qN').textContent=qz.wave?nm:`Wand ${qz.i+1}`;$('qT').className='q';$('qT').textContent=!qz.wave?nm+'. Give it a wave.':last?'Warmth runs up your arm, and light pours out of the tip. This is the one.':w.t[0];$('qA').innerHTML=`<div class="try ${qz.wave?last?'yes':'bad':''}">${wandPic(w.wood,w.core)}</div>`+(qz.wave&&last?`<p>${WOODS[w.wood].tx} ${CORES[w.core].tx}</p>`:'')+`<button type="button" class="go" data-w="1">${!qz.wave?'Wave it':last?'Take my wand':'Try another'}</button>`;$('qA').querySelector('button').focus()}
$('qA').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.w){const w=qz.wands[qz.i],last=qz.i==qz.wands.length-1;if(!qz.wave){qz.wave=true;last?sfx.wandyes():sfx[w.t[1]]();return wandStep()}if(last){mk.c.wood=w.wood;mk.c.core=w.core;$('quiz').hidden=true;sfx.tap();return drawMaker()}qz.i++;qz.wave=false;sfx.tap();return wandStep()}if(b.dataset.q==null){$('quiz').hidden=true;return}QUIZ[qz.i][1][b.dataset.q][1].forEach((x,i)=>qz.v[i]+=x);sfx.tap();if(++qz.i<QUIZ.length)return ask();const h=houseFrom(qz.v),H=HOUSES[h];mk.c.house=h;drawMaker();sfx.sorted();$('qN').textContent='Your house is';$('qT').textContent=H.name;$('qT').className='';$('qA').innerHTML=`<div class="won">${crest(h)}<p>${H.line} ${H.like}</p></div><button type="button" class="go">Take my place</button>`;$('qA').querySelector('button').focus()};
$('rulesB').onclick=()=>{wake();sfx.page();$('book').innerHTML=Object.entries(CARDS).map(([k,c])=>`<div style="--c:${SUIT[c.suit]}">${pic(k)}<p><b>${c.name}</b> <small>${SNAME[c.suit]}, ${c.cost}</small><br>${c.tx}<br><em>${FLAVOR[k]}</em></p></div>`).join('');$('rules').hidden=false};$('rulesX').onclick=()=>$('rules').hidden=true;
// paper for the page: fibres, stains and worn folds, painted once
{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),R=(a,b)=>a+Math.random()*(b-a);x.fillStyle='#e6d2a2';x.fillRect(0,0,512,512);for(let i=0;i<46;i++){const X=R(0,512),Y=R(0,512),r=R(30,130),q=x.createRadialGradient(X,Y,0,X,Y,r),d=Math.random()<.5;q.addColorStop(0,d?'rgba(150,104,48,.10)':'rgba(255,244,212,.16)');q.addColorStop(1,'transparent');x.fillStyle=q;for(const ox of [-512,0,512])for(const oy of [-512,0,512]){x.save();x.translate(ox,oy);x.fillRect(X-r,Y-r,2*r,2*r);x.restore()}}for(let i=0;i<900;i++){x.strokeStyle=Math.random()<.5?'rgba(96,62,26,.07)':'rgba(255,248,222,.12)';x.lineWidth=R(.5,1.2);const X=R(0,512),Y=R(0,512),a=R(0,6.3),l=R(4,22);x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*l/2+R(-3,3),Y+Math.sin(a)*l/2+R(-3,3),X+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke()}document.documentElement.style.setProperty('--paper',`url(${c.toDataURL('image/jpeg',.85)})`)}
$('plan').innerHTML=plan();

// ---- boot ----
async function boot(d){
  try{S=await createScene($('stage'),p=>$('load').firstChild.style.width=p*100+'%')}
  catch(e){console.error(e);$('loading').innerHTML='<p>The 3D hall could not load. Reload the page, or try a browser with WebGL turned on.</p>';return}
  let old=d&&d.moves?d:null;const hot=!!old;if(!old)try{old=JSON.parse(sessionStorage.getItem(KEY)||localStorage.getItem(KEY))}catch{}
  if(old?.cfg){Object.assign(cfg,old.cfg);if(!old.cfg.kind)cfg.kind=old.started&&!old.over?old.duel?'duel':'plain':'story';cfg.duel=cfg.kind!='plain';if(!old.cfg.vol)cfg.vol={m:old.cfg.music===false?0:.5,f:.8,a:.5};if(cfg.ch)cfg.ch=cleanChar(cfg.ch);if(cfg.ch2)cfg.ch2=cleanChar(cfg.ch2);if(old.started&&old.moves){me=old.me;clk=old.clk;over=old.over;started=true;net=old.net?.code?old.net:null;D=null;if(old.net&&!net)started=false}}
  if(net&&!liveHere()){net=null;started=false;moves=[];cfg.mode='cpu'}
  apply();booted=true;if(started&&!over&&old.duel)rebuildDuel(old.duel.chars,old.duel.seed,old.duel.acts);else rebuild(started&&!over?old.moves:[]);if(over){over=null;started=false;net=null}viewSide=cfg.mode=='two'&&cfg.turn?g.s:me;S.setSide(viewSide,true);ui();
  const linked=readCode(location.hash.length>5?location.hash:'');
  if(started&&net)dial();
  if(started&&hot){$('menu').hidden=true;resume()}else{waiting=started;say(started?'Your last game is waiting':'Pick a game to begin');if(started)live={...cfg};marks()}
  $('loading').hidden=true;$('opts').hidden=false;menuUI();if(linked)join(location.hash);addEventListener('hashchange',()=>{if(readCode(location.hash))join(location.hash)});
  preload();let dn=null;S.canvas.addEventListener('pointerdown',e=>{wake();dn=[e.clientX,e.clientY];if(busy)S.hurry()});
  S.canvas.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>8)return;const L=pickd?D.aims(pickd.k,pickd.a):sel<0?[]:legal().filter(m=>mFrom(m)==sel).map(mTo);const q=S.pick(e.clientX,e.clientY,q=>pickd?L.includes(q):g.b[q]&&(g.b[q]>>3==g.s||L.includes(q)));if(q>=0)tap(q)});
  window.wizardChess={S,play:t=>{const r=parse(t);return r?.length?play(r[0]):r},get g(){return g},get D(){return D},cast,maker,tap,loudness,get busy(){return busy},rebuild,resume}}
const hot=window.claude?.hot;hot?.snapshot?.(()=>started&&!over?state():{});
hot?.ready?hot.ready(boot):boot(hot?.data);
