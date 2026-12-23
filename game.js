// Page logic: turns, menus, typed orders, clocks, saving.
import {Chess,LEVELS,think,mFrom,mTo,mPromo,mFlag,sqName,sqOf} from './engine.js';
import {createScene,GLYPH} from './scene.js';
import {pack,unpack,readCode,linkFor,connect,rid,hosted,liveHere,trace} from './net.js';
import {sfx,wake,mute,music,preload} from './sound.js';
const $=i=>document.getElementById(i),KEY='wizard-chess-v1',NAMES=['','Pawn','Knight','Bishop','Rook','Queen','King'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cfg={mode:'cpu',level:1,side:'w',clock:0,badges:true,cine:!calm,grand:true,stone:true,fast:false,sound:true,music:true,turn:true};
let g=new Chess(),moves=[],sans=[],took=[],me=0,sel=-1,busy=true,over=null,hint=null,clk=[0,0],S,started=false,run=0,viewSide=0;
let sure=0,net=null,wire=null,friend=null,here=false,link='off'; // net: {code, c: my id, no: game number, resigned}; wire: live connection, if any; friend: their last live state
const save=()=>{const j=JSON.stringify(state());for(const b of ['sessionStorage','localStorage'])try{self[b].setItem(KEY,j)}catch{}},state=()=>({cfg,moves,me,clk,over,started,net});
const say=t=>$('say').textContent=t;
const icon=(p,dark)=>`<svg viewBox="0 0 45 45"><path fill-rule="evenodd" fill="${dark?'#c58ae0':'#fbeed3'}" d="${GLYPH[p]}"/></svg>`;
const human=()=>cfg.mode=='two'||g.s==me,sideName=s=>cfg.grand?s?'Thorn Court':'Sun Court':s?'Skeletons':'Heroes';

// ---- thinking ----
let W=null,wid=0;const pend=new Map();
try{W=new Worker('./worker.js',{type:'module'});W.onmessage=({data})=>{pend.get(data.id)?.(data.move);pend.delete(data.id)};W.onerror=()=>{W=null;for(const [id,f] of pend){pend.delete(id);f(null)}}}catch{W=null}
const ponder=async level=>{const here=()=>new Promise(r=>setTimeout(()=>{const c=new Chess();for(const m of moves)c.make(m);r(think(c,level,sans))},40));
  if(!W)return here();const m=await new Promise(r=>{const id=++wid;pend.set(id,r);W.postMessage({id,moves,sans,level})});return m??here()};

// ---- drawing the page around the board ----
function marks(){const l=moves.at(-1);S.marks({last:l?[mFrom(l),mTo(l)]:null,sel:sel<0?null:sel,check:g.inCheck()&&!busy?g.k[g.s]:null,hint,moves:sel<0?[]:g.legal().filter(m=>mFrom(m)==sel&&(!mPromo(m)||mPromo(m)==5)).map(m=>[mTo(m),mFlag(m)&1])})}
function ui(){
  const V=[0,1,3,3,5,9,0],pts=[0,0];took.forEach(p=>pts[p>>3^1]+=V[p&7]);
  for(const [id,s] of [['pTop',viewSide^1],['pBot',viewSide]]){const e=$(id);e.classList.toggle('on',!over&&started&&g.s==s);
    e.querySelector('b').textContent=cfg.mode!='two'?(s==me?'You':net?here?'Friend is here':'Friend':LEVELS[cfg.level].name)+', '+(cfg.grand?sideName(s):sideName(s).toLowerCase()):sideName(s);
    const d=pts[s]-pts[s^1];e.querySelector('.took').innerHTML=took.filter(p=>p>>3!=s).sort((a,b)=>(b&7)-(a&7)).map(p=>icon(p&7,p>>3)).join('')+(d>0?`<i>+${d}</i>`:'');
    const t=e.querySelector('time');t.hidden=!cfg.clock;const c=Math.max(0,Math.ceil(clk[s]));t.textContent=(c/60|0)+':'+String(c%60).padStart(2,'0')}
  $('moves').innerHTML=sans.map((x,i)=>(i%2?'':`<em>${i/2+1}.</em>`)+`<span>${x}</span>`).join('')||'<span style="background:none;color:inherit">No moves yet</span>';$('moves').scrollLeft=1e6;
  $('undoB').textContent=net?sure?'Sure?':'Resign':'Undo';$('undoB').disabled=net?!!over||busy:!moves.length||(cfg.mode=='cpu'&&moves.length<=me);$('hintB').textContent=net?'Invite':'Hint';$('hintB').disabled=net?false:!!over||!human()||busy;$('viewB').textContent=S?.view=='top'?'Hall view':'Top view'}
function status(){if(over)return say(over.text);const c=g.inCheck();if(net&&g.s!=me)return say(here?'Your friend is thinking':link=='on'?'Waiting for your friend':link=='wait'?'Connecting':'Not connected live');if(cfg.mode=='cpu'&&!human())return say((c?'Check. ':'')+LEVELS[cfg.level].name+' is thinking');
  say((c?'Check. ':'')+(cfg.mode!='two'?c?'Save your king':'Your move':sideName(g.s)+' to move'))}

// ---- playing ----
async function play(m){
  if(over||!m)return;
  const r=run,f=mFrom(m),t=mTo(m),fl=mFlag(m),p=g.b[f],s=g.s,capAt=fl&4?t+(s?16:-16):t,cap=fl&1?g.b[capAt]:0,san=g.san(m);
  if(!g.make(m))return;moves.push(m);sans.push(san);if(cap)took.push(cap);sel=-1;hint=null;busy=true;over=null;const res=g.result();if(res)finish(res,true);tell();ui();marks();save();
  const n=NAMES[mPromo(m)?1:p&7];say(fl&8?'The king castles':cap?`${n} takes ${NAMES[cap&7].toLowerCase()} on ${sqName(t)}`:`${n} to ${sqName(t)}`);
  const next=!res&&cfg.mode=='cpu'&&g.s!=me?ponder(cfg.level):null;
  await S.move({from:f,to:t,cap,capAt,castle:fl&8?(t>f?[t+1,t-1]:[t-2,t+1]):null,promo:mPromo(m)?g.b[t]:0});if(r!=run)return;S.calm();
  busy=false;if(g.inCheck()&&!res)sfx.check();ui();marks();status();
  if(res)return ending(r);
  if(net)return pump();
  if(cfg.mode=='two'&&cfg.turn){await turnTo(g.s);if(r!=run)return}
  if(next){busy=true;const [m2]=await Promise.all([next,S.wait(.35)]);if(r==run&&!over)play(m2)}}
const turnTo=s=>{viewSide=s;ui();return S.setSide(s)};
function finish(res){const you=cfg.mode!='two';over={...res,text:res.win<0?'Draw':you?(res.win==me?'You win':'You lose'):sideName(res.win)+(cfg.grand?' wins':' win')};over.why=res.why}
async function ending(r){save();status();ui();if(over.win>=0){(cfg.mode=='two'||over.win==me)?sfx.win():sfx.lose();if(over.why=='checkmate')await S.finale(over.win,g.k[over.win^1])}if(r!=run)return;
  $('over').querySelector('h2').textContent=over.text;const n=Math.ceil(moves.length/2);$('over').querySelector('p').textContent=(over.win<0?'It is a draw: '+over.why:'By '+over.why)+`, after ${n} ${n==1?'move':'moves'}.`;$('over').hidden=false;$('againB').focus()}
function rebuild(list){run++;pend.clear();g=new Chess();moves=[];sans=[];took=[];for(const m of list){const fl=mFlag(m),t=mTo(m);if(!g.legal().includes(m))break;if(fl&1)took.push(g.b[fl&4?t+(g.s?16:-16):t]);sans.push(g.san(m));g.make(m);moves.push(m)}sel=-1;hint=null;busy=false;S.sync(g.b)}
async function resume(){const r=run;ui();marks();status();if(over)return;if(cfg.mode=='cpu'&&g.s!=me){busy=true;const m=await ponder(cfg.level);if(r==run&&!over)play(m)}}
function start(){hangUp();net=null;begin(null)}
function begin(side){over=null;sure=0;started=true;me=cfg.side=='r'?Math.random()*2|0:cfg.side=='b'?1:0;if(cfg.mode=='two')me=0;if(side!=null){me=side;cfg.clock=0}clk=[cfg.clock*60,cfg.clock*60];viewSide=me;rebuild([]);$('menu').hidden=$('over').hidden=true;S.setSide(me);if(!calm)S.intro();save();resume()}
function undo(){if(net)return resign();if(!moves.length)return;let n=1;if(cfg.mode=='cpu'){n=moves.length%2==me?2:1;if(moves.length<=me)return}over=null;$('over').hidden=true;rebuild(moves.slice(0,Math.max(0,moves.length-n)));viewSide=cfg.mode=='two'&&cfg.turn?g.s:viewSide;S.setSide(viewSide);save();resume()}
function askPromo(ms){return new Promise(r=>{const b=$('promo').querySelector('.row');b.innerHTML=[5,4,3,2].map(p=>`<button data-p="${p}">${icon(p,g.s)}${NAMES[p]}</button>`).join('');$('promo').hidden=false;b.firstChild.focus();b.onclick=e=>{const k=e.target.closest('button');if(k){$('promo').hidden=true;r(ms.find(m=>mPromo(m)==k.dataset.p))}}})}
async function tap(q){if(over||busy||!started)return;if(!human())return;const own=g.b[q]&&g.b[q]>>3==g.s;
  if(sel>=0&&!own){const ms=g.legal().filter(m=>mFrom(m)==sel&&mTo(m)==q);if(ms.length)return play(ms.length>1?await askPromo(ms):ms[0]);sel=-1;marks();return status()}
  if(own){sel=sel==q?-1:q;hint=null;sfx.select();marks();if(sel>=0)say(g.legal().some(m=>mFrom(m)==q)?`${NAMES[g.b[q]&7]} on ${sqName(q)}`:`That ${NAMES[g.b[q]&7].toLowerCase()} has no legal move`);else status()}}

// ---- typed orders: "knight to f3", "Nf3", "bishop takes c6", "castle", "e2 e4", "pawn to e8 queen" ----
function parse(t){t=t.trim();const L=g.legal(),bare=x=>x.replace(/[+#=x!?\s-]/g,''),ex=L.filter(m=>{const s=bare(g.san(m)),u=bare(t);return s==u||(u.toLowerCase()==s.toLowerCase()&&!/^b/i.test(u))});if(ex.length==1)return ex;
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
const OPT={mode:[['cpu','Computer'],['two','Same device'],['net','Friend online']],level:LEVELS.map((l,i)=>[i,l.name]),side:[['w','Light, first'],['b','Dark, second'],['r','Random']],clock:[[0,'None'],[3,'3 min'],[5,'5 min'],[10,'10 min']]};
const SET={grand:'Grand statues',stone:'Stone look on small characters',cine:'Battle camera',badges:'Piece badges',fast:'Fast fights',sound:'Sound',music:'Music',turn:'Turn board for friend'};
function menuUI(){for(const k in OPT)document.querySelector(`[data-k=${k}]`).innerHTML=OPT[k].map(([v,t])=>`<label><input type="radio" id="${k}-${v}" name="${k}" value="${v}" ${cfg[k]==v?'checked':''}><span>${t}</span></label>`).join('');
  $('sets').className='seg';$('sets').innerHTML=Object.entries(SET).map(([k,t])=>`<label><input type="checkbox" id="set-${k}" data-s="${k}" ${cfg[k]?'checked':''}><span>${t}</span></label>`).join('');menuSync()}
function menuSync(){$('netLive').hidden=!liveHere();$('netGo').hidden=liveHere();$('fSide').hidden=cfg.mode=='two'||(cfg.mode=='net'&&!liveHere());if(hosted())$('netFine').textContent='Your friend just opens the link. Moves show up live, no account needed.';$('fLevel').hidden=cfg.mode!='cpu';$('fClock').hidden=$('startB').hidden=cfg.mode=='net';$('netBox').hidden=cfg.mode!='net';$('note').textContent=LEVELS[cfg.level].note;$('contB').hidden=!started||!!over}
let booted=false;const apply=()=>{mute(!cfg.sound);music(cfg.music);S?.setBadges(cfg.badges);S?.setCine(cfg.cine);S?.setStone(cfg.stone);if(S&&S.grand!=cfg.grand){S.setGrand(cfg.grand);if(booted){const o=over;rebuild(moves);over=o;ui();marks();if(started&&!over&&$('menu').hidden)resume()}}S?.setSpeed(cfg.fast?1.9:1)};
let live=null; // choices in the menu only reach a running game once it starts
$('setup').onchange=e=>{const i=e.target;if(i.dataset.s){cfg[i.dataset.s]=i.checked;if(live)live[i.dataset.s]=i.checked;apply()}else cfg[i.name]=isNaN(i.value)?i.value:+i.value;menuSync()};
$('setup').onsubmit=e=>{e.preventDefault();wake();if(cfg.mode=='net')return $('codeI').value.trim()?join($('codeI').value):null;live=null;start()};
$('menuB').onclick=()=>{wake();live={...cfg};menuUI();$('menu').hidden=false};
$('contB').onclick=()=>{wake();if(live)cfg=live;live=null;$('menu').hidden=true;ui();save();if(!moves.length||waiting){waiting=false;resume()}};let waiting=false;
$('undoB').onclick=()=>{wake();undo()};$('flipB').onclick=()=>{if(!S.info.ctl)return;turnTo(viewSide^1)};$('viewB').onclick=()=>{if(!S.info.ctl)return;S.setView(S.view=='top'?'tilt':'top');ui()};
$('hintB').onclick=async()=>{if(net)return invite();const r=run;say('Looking for a move');$('hintB').disabled=true;const m=await ponder(3);if(r!=run||!human()||busy)return;hint=[mFrom(m),mTo(m)];sel=-1;marks();say(`Try ${NAMES[g.b[mFrom(m)]&7].toLowerCase()} to ${sqName(mTo(m))}`);$('hintB').disabled=false};
$('againB').onclick=()=>{$('over').hidden=true;if(net){net.no++;net.resigned=false;begin(me^1);tell();return}menuUI();$('menu').hidden=false};$('lookB').onclick=()=>$('over').hidden=true;
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('menu').hidden&&!$('contB').hidden)$('contB').click();else if(!$('over').hidden)$('over').hidden=true;else{sel=-1;S&&marks()}}});

// ---- a friend on another device ----
const netSay=t=>{$('netMsg').textContent=t;$('netMsg').hidden=!t};
const hangUp=()=>{wire?.leave();wire=null;friend=null;here=false;setLink('off')};
const setLink=x=>{link=x;$('invN').textContent=x=='on'?'Live is on. The game starts when your friend joins.':x=='wait'?'Connecting live.':'Claude hasn’t connected you live. Sign in to Claude, and make sure you were invited by email.';$('invS').hidden=hosted()};
const tell=()=>{if(net&&wire)wire.say({c:net.c,no:net.no,s:me,k:pack(moves,'000',net.resigned)})};
const sideOf=()=>cfg.side=='r'?Math.random()*2|0:cfg.side=='b'?1:0;
function invite(){if(!net)return;$('invT').textContent='Invite your friend';
  $('invP').textContent='Send the link or the code. Your friend joins once, and every move shows up live on both screens.';
  $('invC').textContent=net.code;$('invL').value=linkFor({code:net.code,side:me,no:net.no,pack:pack(moves,'000',net.resigned)});$('copyB').textContent='Copy link';$('invite').hidden=false;$('copyB').focus()}
$('copyB').onclick=async()=>{const i=$('invL');try{await navigator.clipboard.writeText(i.value);$('copyB').textContent='Copied'}catch{i.focus();i.select();let ok=false;try{ok=document.execCommand('copy')}catch{}$('copyB').textContent=ok?'Copied':'Now copy the selected link'}};
$('repX').onclick=()=>$('rep').hidden=true;
$('shareB').hidden=!(hosted()&&navigator.share);$('shareB').onclick=()=>navigator.share({title:'Wizard chess',text:'Play me at wizard chess',url:$('invL').value}).catch(()=>{});
$('invX').onclick=()=>$('invite').hidden=true;
// The game starts at once. The live connection comes up behind it and is never something to wait for.
function seat(n,side){hangUp();live=null;cfg.mode='net';net=n;begin(side);dial()}
$('liveB').onclick=()=>{wake();netSay('');seat({code:rid(5),no:1,c:rid(8)},sideOf());invite()};
let tries=0;async function dial(){const n=net;setLink('wait');try{
    const w=await connect(n.code,n.c,p=>net===n&&hear(p),on=>{if(net!==n)return;setLink(on?'on':'wait');if(!on)here=false;ui();if(!busy)status()},()=>{if(net===n){wire=null;here=false;setLink('off');ui();if(!busy)status()}});
    if(net!==n)return w.leave();wire=w;tries=0;tell();if(hosted())setLink('on');ui();if(!busy)status()}
  catch(e){console.warn('live play',e.message||e.code);if(net!==n)return;setLink('off');if(!busy)status();if(hosted()&&tries++<20)setTimeout(()=>net===n&&!wire&&dial(),8000)}}
let looking=null;
function join(t){if(!liveHere()){cfg.mode='net';menuUI();$('menu').hidden=false;return}const l=readCode(t);if(!l)return netSay('That code or link doesn’t look right. Check it and try again.');netSay('');
  if(l.side==null)return byCode(l.code);
  $('invite').hidden=true;const mine=started&&net?.code==l.code;
  if(mine&&l.side==me&&l.no<=net.no)return own(l);
  if(!mine)seat({code:l.code,no:l.no,c:rid(8),fresh:Date.now()},l.side^1);
  $('menu').hidden=true;adopt(l)}
function own(l){$('own').hidden=false;$('ownK').onclick=()=>{$('own').hidden=true;$('menu').hidden=true;resume()};$('ownF').onclick=()=>{$('own').hidden=true;$('menu').hidden=true;seat({code:l.code,no:l.no,c:rid(8),fresh:Date.now()},l.side^1);adopt(l)}}
// A bare five-letter code says nothing about the game, so it needs the live connection to find it.
async function byCode(code){if(started&&net?.code==code)return own({code,no:net.no,side:me,moves,resigned:false});
  looking?.();let off=false,w=null;looking=()=>{off=true;w?.leave()};netSay('Looking for that game');const no=t=>{if(!off){looking();netSay(t)}};
  setTimeout(()=>no('Couldn’t find that game live. Make sure they have the game open and that you were invited by email.'),20000);
  try{w=await connect(code,rid(8),ps=>{const h=ps.find(p=>p.here!==false)||ps[0];if(off||!h)return;looking();netSay('');seat({code,no:+h.no||1,c:rid(8),fresh:Date.now()},h.s^1);$('menu').hidden=true;hear(ps)},()=>{},()=>no('Claude won’t connect you live. Make sure they have the game open and that you were invited by email.'));if(off)w.leave()}
  catch{no('You can’t join by code here. Make sure they have the game open and that you were invited by email.')}}
function hear(ps){const was=here;ps=ps.filter(p=>p.c!=net.c);
  if(net.fresh&&Date.now()-net.fresh<6000&&ps.some(p=>p.s===me&&p.no==net.no&&p.here!==false)&&ps.some(p=>p.s!==me)){hangUp();net=null;started=false;run++;busy=true;menuUI();$('menu').hidden=false;return netSay('That game already has two players.')}
  friend=ps.filter(p=>p.s===(me^1)||p.no>net.no).sort((a,b)=>(b.here!==false)-(a.here!==false)||b.no-a.no||(b.k[0]=='x')-(a.k[0]=='x')||b.k.length-a.k.length)[0]||null; // a page that just reloaded can linger, so take the furthest state
  here=!!friend&&friend.here!==false;if(here!=was){if(here){$('invite').hidden=true;sfx.joined()}ui();if(!busy)status()}pump()}
function pump(){if(!friend||!net||busy)return;const u=unpack(friend.k);if(u&&Number.isInteger(friend.no))adopt({...u,no:friend.no,side:friend.s},true)}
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

// ---- boot ----
async function boot(d){
  try{S=await createScene($('stage'),p=>$('load').firstChild.style.width=p*100+'%')}
  catch(e){console.error(e);$('loading').innerHTML='<p>The 3D hall could not load. Reload the page, or try a browser with WebGL turned on.</p>';return}
  let old=d&&d.moves?d:null;const hot=!!old;if(!old)try{old=JSON.parse(sessionStorage.getItem(KEY)||localStorage.getItem(KEY))}catch{}
  if(old?.cfg){Object.assign(cfg,old.cfg);if(old.started&&old.moves){me=old.me;clk=old.clk;over=old.over;started=true;net=old.net?.code?old.net:null;if(old.net&&!net)started=false}}
  if(net&&!liveHere()){net=null;started=false;moves=[];cfg.mode='cpu'}
  apply();booted=true;rebuild(started&&!over?old.moves:[]);if(over){over=null;started=false;net=null}viewSide=cfg.mode=='two'&&cfg.turn?g.s:me;S.setSide(viewSide,true);ui();
  const linked=readCode(location.hash.length>5?location.hash:'');
  if(started&&net)dial();
  if(started&&hot){$('menu').hidden=true;resume()}else{waiting=started;say(started?'Your last game is waiting':'Pick a game to begin');if(started)live={...cfg};marks()}
  $('loading').hidden=true;$('opts').hidden=false;menuUI();if(linked)join(location.hash);addEventListener('hashchange',()=>{if(readCode(location.hash))join(location.hash)});
  preload();let dn=null;S.canvas.addEventListener('pointerdown',e=>{wake();dn=[e.clientX,e.clientY];if(busy)S.hurry()});
  S.canvas.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>8)return;const L=sel<0?[]:g.legal().filter(m=>mFrom(m)==sel).map(mTo);const q=S.pick(e.clientX,e.clientY,q=>g.b[q]&&(g.b[q]>>3==g.s||L.includes(q)));if(q>=0)tap(q)});
  window.wizardChess={S,play:t=>{const r=parse(t);return r?.length?play(r[0]):r},get g(){return g},get busy(){return busy},rebuild,resume}}
const hot=window.claude?.hot;hot?.snapshot?.(()=>started&&!over?state():{});
hot?.ready?hot.ready(boot):boot(hot?.data);
