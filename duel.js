// House duel: normal chess, plus a character for each side, spell points, and one card a turn.
// Everything here is worked out from the two characters, a shared seed and the list of things played,
// so both players' screens always agree. Cards change the board and never end your turn.
import {Chess,mFrom,mTo,mFlag,mPromo,sqName} from './engine.js';
export const STATS=['courage','magic','might','cunning'];
export const HOUSES={
 ember:{name:'Emberhart',beast:'ram',col:'#c8552b',deep:'#5e2210',pale:'#ffc58a',st:[4,1,3,1],line:'First through the door.',like:'You act before you’re ready and stand by people when it costs you.'},
 quill:{name:'Quillmere',beast:'heron',col:'#2f8a91',deep:'#103d45',pale:'#a9ecea',st:[1,5,0,3],line:'The answer is on some page.',like:'You’d take a good book over a good fight, and you read the ending twice.'},
 thorn:{name:'Thornwick',beast:'fox',col:'#8a4aa8',deep:'#38184a',pale:'#e3b8ff',st:[1,2,1,5],line:'Never the front gate.',like:'You notice what people want, and you usually have a second plan.'},
 stone:{name:'Stonebrook',beast:'bear',col:'#6f8a35',deep:'#2c3a12',pale:'#dcec9c',st:[2,1,5,1],line:'Still here.',like:'You’re steady, patient, and very hard to move.'}};
export const CLASSES={
 charms:{name:'Charms',st:1,ab:'Quicken',tx:'Gain 3 spell points.'},
 duel:{name:'Dueling',st:0,ab:'Iron Guard',tx:'One of your pieces can’t be taken for 3 enemy turns.',t:['own']},
 trans:{name:'Transfiguration',st:1,ab:'Reshape',tx:'Turn one of your pawns into a knight.',t:['pawn']},
 potions:{name:'Potions',st:2,ab:'Restore',tx:'Bring back a taken knight or bishop on your home row.',t:['home']},
 stars:{name:'Divination',st:3,ab:'Foresight',tx:'Draw 2 cards and see your rival’s hand.'},
 runes:{name:'Ancient Runes',st:3,ab:'Binding',tx:'An enemy piece can’t move for 2 turns. Not the king.',t:['foe']}};
export const CARDS={
 vow:{name:'The Vow',suit:0,cost:1,tx:'One of your pawns steps forward one square.',t:['pawnstep']},
 kindle:{name:'Rekindle',suit:0,cost:3,tx:'A taken pawn returns on your second row.',t:['second']},
 charge:{name:'The Charge',suit:0,cost:4,tx:'One of your knights makes an extra jump to an empty square.',t:['knight','jump']},
 swap:{name:'Exchange',suit:1,cost:3,tx:'Two of your pieces trade places. Not the king.',t:['own','own2']},
 blink:{name:'Blink',suit:1,cost:2,tx:'One of your pieces slips to an empty square beside it. Not a pawn or king.',t:['big','near']},
 frost:{name:'Frostbind',suit:1,cost:2,tx:'An enemy piece can’t move next turn. Not the king or queen.',t:['foelow']},
 shove:{name:'Shove',suit:2,cost:2,tx:'Push an enemy pawn, knight or bishop back one square.',t:['push']},
 ward:{name:'Stoneward',suit:2,cost:2,tx:'One of your pieces can’t be taken next turn. Not the king.',t:['own']},
 topple:{name:'Topple',suit:2,cost:5,tx:'Smash an enemy pawn that no enemy piece is guarding.',t:['loose']},
 side:{name:'Sidestep',suit:3,cost:1,tx:'One of your pawns moves one square sideways.',t:['pawn1','beside']},
 lure:{name:'The Lure',suit:3,cost:3,tx:'Draw an enemy pawn, knight or bishop one square toward you.',t:['pull']},
 purse:{name:'Light Fingers',suit:3,cost:2,tx:'Take a card from your rival, or draw one if they have none.'}};
export const CAP=7,HAND=4;
export const cleanChar=c=>{c=c||{};const h=Object.hasOwn(HOUSES,c.house)?c.house:'ember',k=Object.hasOwn(CLASSES,c.cls)?c.cls:'charms';let ex=Array.isArray(c.ex)?c.ex.slice(0,4).map(x=>Math.max(0,Math.min(3,x|0))):[1,1,1,0];while(ex.length<4)ex.push(0);if(ex.reduce((a,b)=>a+b)>3)ex=[1,1,1,0];
  return{name:String(c.name||'').replace(/[^\p{L}\p{N} '.-]/gu,'').trim().slice(0,16)||'Wizard',house:h,cls:k,look:Math.max(0,Math.min(3,c.look|0)),ex}};
export const statsOf=c=>HOUSES[c.house].st.map((v,i)=>Math.min(7,v+c.ex[i]+(CLASSES[c.cls].st==i?2:0)));
// Strong in a suit: its cards cost less. Weak in it: they cost more.
export const costFor=(id,st)=>{const c=CARDS[id],v=st[c.suit];return Math.max(1,c.cost+(v>=6?-2:v>=4?-1:v<=1?1:0))};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const seedOf=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const BY=[0,1,2,3].map(s=>Object.keys(CARDS).filter(k=>CARDS[k].suit==s));
const KO=[1,-1,16,-16,15,17,-15,-17],NO=[31,33,14,18,-31,-33,-14,-18],on=q=>q>=0&&!(q&0x88);

export class Duel{
  constructor(chars,seed){this.g=new Chess();this.ch=chars.map(cleanChar);this.st=this.ch.map(statsOf);this.fx=[];this.dead=[[],[]];this.pts=[2,2];this.turns=[0,0];this.used=[false,false];this.seen=[false,false];this.did=false;this.acts=[];
    this.deck=[0,1].map(s=>{const r=rng(seed*2+s*7919+1),d=[];this.st[s].forEach((v,i)=>{for(let k=0;k<1+v;k++)d.push(BY[i][(k+s)%BY[i].length])});for(let i=d.length-1;i>0;i--){const j=r()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}return d});
    this.hand=[[],[]];for(const s of[0,1])for(let i=0;i<3;i++)this.draw(s);this.begin()}
  begin(){const s=this.g.s;this.did=false;if(this.turns[s]++){if(this.turns[s]%2)this.pts[s]=Math.min(CAP,this.pts[s]+1);if(this.turns[s]%4==0)this.draw(s)}}
  draw(s){const D=this.deck[s],H=this.hand[s];if(H.length<HAND&&D.length)H.push(D.splice(Math.max(0,D.findIndex(c=>!H.includes(c))),1)[0])}
  held(q,k){return this.fx.some(f=>f.q==q&&f.k==k)}
  free(){const a=this.g.legal();if(!this.fx.length)return a;const b=a.filter(m=>!this.held(mFrom(m),'frost')&&!(mFlag(m)&1&&this.held(mFlag(m)&4?mTo(m)+(this.g.s?16:-16):mTo(m),'ward')));return b.length?b:a} // a spell can never leave someone with no move
  move(m){const g=this.g,s=g.s,f=mFrom(m),t=mTo(m),fl=mFlag(m),cq=fl&4?t+(s?16:-16):t;if(!this.free().includes(m))return false;
    if(fl&1){this.dead[s^1].push(g.b[cq]&7);this.fx=this.fx.filter(x=>x.q!=cq)}g.make(m);for(const x of this.fx)if(x.q==f)x.q=t;if(fl&8)for(const x of this.fx)if(x.q==(t>f?t+1:t-2))x.q=t>f?t-1:t+1;
    for(const x of this.fx)if(x.on==s)x.left--;this.fx=this.fx.filter(x=>x.left>0);this.acts.push(m);this.begin();return true}
  // ---- what a card or ability may be aimed at ----
  want(k,s,a){const b=this.g.b,mine=q=>b[q]&&b[q]>>3==s,foe=q=>b[q]&&b[q]>>3!=s,d=s?-16:16,ty=q=>b[q]&7,last=q=>q>>4==0||q>>4==7,all=[];for(let q=0;q<120;q++)if(on(q))all.push(q);
    const F={own:q=>mine(q)&&ty(q)<6,own2:q=>mine(q)&&ty(q)<6&&b[q]!=b[a[0]]&&!(ty(q)==1&&last(a[0]))&&!(ty(a[0])==1&&last(q)),pawn:q=>mine(q)&&ty(q)==1,pawnstep:q=>mine(q)&&ty(q)==1&&!b[q+d]&&!last(q+d),pawn1:q=>mine(q)&&ty(q)==1&&[1,-1].some(o=>on(q+o)&&!b[q+o]),beside:q=>Math.abs(q-a[0])==1&&!b[q],
      home:q=>q>>4==(s?7:0)&&!b[q]&&this.dead[s].some(x=>x==2||x==3),second:q=>q>>4==(s?6:1)&&!b[q]&&this.dead[s].includes(1),foe:q=>foe(q)&&ty(q)<6,foelow:q=>foe(q)&&ty(q)<5,
      knight:q=>mine(q)&&ty(q)==2&&NO.some(o=>on(q+o)&&!b[q+o]),jump:q=>!b[q]&&NO.includes(q-a[0]),big:q=>mine(q)&&ty(q)>1&&ty(q)<6&&KO.some(o=>on(q+o)&&!b[q+o]),near:q=>!b[q]&&KO.includes(q-a[0]),
      push:q=>foe(q)&&ty(q)<4&&on(q+d)&&!b[q+d]&&!(ty(q)==1&&last(q+d)),pull:q=>foe(q)&&ty(q)<4&&on(q-d)&&!b[q-d]&&!(ty(q)==1&&last(q-d)),loose:q=>{if(!foe(q)||ty(q)!=1)return false;return!this.g.attacked(q,s^1)}};return all.filter(F[k])}
  effect(id,a,s){ // returns the changes as [kind,from,to] and leaves the board changed
    const b=this.g.b,d=s?-16:16,out=[],mv=(f,t)=>{b[t]=b[f];b[f]=0;for(const x of this.fx)if(x.q==f)x.q=t;out.push(['move',f,t])},put=(p,q)=>{b[q]=p+s*8;out.push(['new',q])},hold=(k,q,on,left)=>{this.fx=this.fx.filter(x=>!(x.q==q&&x.k==k));this.fx.push({k,q,on,left});out.push([k,q])};
    switch(id){case'vow':mv(a[0],a[0]+d);break;case'kindle':this.dead[s].splice(this.dead[s].indexOf(1),1);put(1,a[0]);break;case'charge':case'blink':case'side':mv(a[0],a[1]);break;
      case'swap':{const p=b[a[0]];b[a[0]]=b[a[1]];b[a[1]]=p;for(const x of this.fx)x.q=x.q==a[0]?a[1]:x.q==a[1]?a[0]:x.q;out.push(['swap',a[0],a[1]]);break}
      case'frost':hold('frost',a[0],s^1,1);break;case'runes':hold('frost',a[0],s^1,2);break;case'ward':hold('ward',a[0],s^1,1);break;case'duel':hold('ward',a[0],s^1,3);break;
      case'shove':mv(a[0],a[0]+d);break;case'lure':mv(a[0],a[0]-d);break;case'topple':this.dead[s^1].push(1);b[a[0]]=0;this.fx=this.fx.filter(x=>x.q!=a[0]);out.push(['break',a[0]]);break;
      case'purse':{const h=this.hand[s^1];if(h.length)this.hand[s].push(h.splice((this.acts.length*7+3)%h.length,1)[0]);else this.draw(s);break}
      case'charms':this.pts[s]=Math.min(CAP,this.pts[s]+3);break;case'trans':b[a[0]]=2+s*8;out.push(['new',a[0]]);break;
      case'potions':{const D=this.dead[s],i=D.includes(2)?D.indexOf(2):D.indexOf(3);put(D.splice(i,1)[0],a[0]);break}case'stars':this.draw(s);this.draw(s);this.seen[s]=true}
    return out}
  tidy(){ // after a spell: rights and hashes rebuilt; the board must still be a position chess allows
    const g=this.g,b=g.b,has=(q,p)=>b[q]==p;g.c&=(has(4,6)?(has(7,4)?1:0)|(has(0,4)?2:0):0)|(has(116,14)?(has(119,12)?4:0)|(has(112,12)?8:0):0);g.e=-1;g.half=0;const n=g.n;g.load(g.fen());g.n=n}
  okBoard(){const g=this.g;return!g.attacked(g.k[g.s^1],g.s)&&g.legal().length>0}
  save(){return{f:this.g.fen(),fx:this.fx.map(x=>({...x})),dead:this.dead.map(x=>[...x]),pts:[...this.pts],hand:this.hand.map(x=>[...x]),deck:this.deck.map(x=>[...x]),seen:[...this.seen],used:[...this.used],did:this.did}}
  back(z){this.g.load(z.f);this.fx=z.fx;this.dead=z.dead;this.pts=z.pts;this.hand=z.hand;this.deck=z.deck;this.seen=z.seen;this.used=z.used;this.did=z.did}
  spec(k){return k=='a'?CLASSES[this.ch[this.g.s].cls]:CARDS[this.hand[this.g.s][k]]}
  can(k){const s=this.g.s,c=this.spec(k);if(!c)return false;if(k=='a'){if(this.used[s])return false}else if(this.did||this.pts[s]<costFor(this.hand[s][k],this.st[s]))return false;
    if(k!='a'&&this.hand[s][k]=='purse'&&!this.hand[s^1].length&&!this.deck[s].length)return false;return c.t?this.aims(k,[]).length>0:true}
  // legal targets for the next pick; a target is only offered if finishing the spell leaves a legal board
  aims(k,a){const s=this.g.s,c=this.spec(k),T=c.t||[];if(a.length>=T.length)return[];return this.want(T[a.length],s,a).filter(q=>{const b=[...a,q];return b.length<T.length?this.aims(k,b).length>0:this.test(k,b)})}
  test(k,a){const z=this.save(),s=this.g.s,id=k=='a'?this.ch[s].cls:this.hand[s][k];if(k!='a')this.hand[s].splice(k,1);this.effect(id,a,s);this.tidy();const ok=this.okBoard();this.back(z);return ok}
  cast(k,a=[]){const s=this.g.s;if(!this.can(k))return null;const T=this.spec(k).t||[];if(a.length!=T.length)return null;for(let i=0;i<a.length;i++)if(!this.aims(k,a.slice(0,i)).includes(a[i]))return null;
    const id=k=='a'?this.ch[s].cls:this.hand[s][k];if(k=='a')this.used[s]=true;else{this.pts[s]-=costFor(id,this.st[s]);this.hand[s].splice(k,1);this.did=true}
    const out=this.effect(id,a,s);this.tidy();this.acts.push([k=='a'?k:'c'+k,...a].join('.'));return{id,ability:k=='a',side:s,out,at:a,name:k=='a'?CLASSES[id].ab:CARDS[id].name}}
  play(x){if(typeof x=='number')return this.move(x);const[k,...a]=String(x).split('.');return!!this.cast(k=='a'?'a':+k.slice(1),a.map(Number))}
  options(){const out=[],s=this.g.s;for(const k of [...this.hand[s].keys(),'a']){if(!this.can(k))continue;const T=this.spec(k).t||[];if(!T.length)out.push([k,[]]);else for(const q of this.aims(k,[]))if(T.length==1)out.push([k,[q]]);else for(const r of this.aims(k,[q]))out.push([k,[q,r]])}return out}
  result(){const g=this.g;if(!this.free().length)return g.inCheck()?{win:g.s^1,why:'checkmate'}:{win:-1,why:'stalemate'};const r=g.result();return r}
}
// acts <-> text for saving and live play
export const packActs=a=>a.map(x=>typeof x=='number'?x.toString(36).toUpperCase():x).join(',');
export const readActs=t=>typeof t=='string'&&t.length<5600?t?t.split(',').map(x=>/^[0-9A-Z]+$/.test(x)?parseInt(x,36):x):[]:null;
export function replay(chars,seed,acts){const d=new Duel(chars,seed);for(const x of acts)if(!d.play(x))return null;return d}

// ---- the computer's card sense ----
const V=[0,100,320,330,500,900,0];
const quiet=(g,a,b,d)=>{const e=g.evaluate();if(e>=b||!d)return e;if(e>a)a=e;for(const m of g.gen(true).sort((x,y)=>V[g.b[mTo(y)]&7]-V[g.b[mTo(x)]&7])){if(!g.make(m))continue;const v=-quiet(g,-b,-a,d-1);g.undo();if(v>=b)return v;if(v>a)a=v}return a};
const rate=d=>{const g=d.g;let best=-1e5;for(const m of d.free()){g.make(m);const v=g.legal().length?-quiet(g,-1e5,-best,5):g.inCheck()?9e4:0;g.undo();if(v>best)best=v}return best};
export function cpuCard(d,level){const o=d.options();if(!o.length)return null;if(level==0)return Math.random()<.22?o[Math.random()*o.length|0]:null;const end=performance.now()+[0,300,500,900,1500][level],base=rate(d);let best=null,bv=[0,95,60,42,34][level];
  for(let i=o.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}
  for(const[k,a]of o){if(performance.now()>end)break;const id=k=='a'?d.ch[d.g.s].cls:d.hand[d.g.s][k],z=d.save(),n=d.acts.length;if(!d.cast(k,a))continue;let v=rate(d)-base;d.back(z);d.acts.length=n;
    if(id=='purse'||id=='stars')v+=d.hand[d.g.s].length<3?70:15;if(id=='charms')v+=d.pts[d.g.s]<=1?80:0;if(id=='ward'||id=='duel'){const q=a[0],p=V[d.g.b[q]&7];v+=d.g.attacked(q,d.g.s^1)?p*.35:-30}if(id=='frost'||id=='runes')v+=V[d.g.b[a[0]]&7]*.12+(d.g.attacked(a[0],d.g.s)?V[d.g.b[a[0]]&7]*.25:0);if(k=='a')v-=70;
    v-=k=='a'?0:costFor(id,d.st[d.g.s])*7;if(v>bv){bv=v;best=[k,a]}}return best}
const NM=['Orla','Bram','Isolde','Corvin','Maeve','Tobias','Wren','Alaric','Sabine','Hugo','Linnet','Edmund'],pick=a=>a[Math.random()*a.length|0];
export const rival=()=>{const ex=[0,0,0,0];for(let i=0;i<3;i++)ex[Math.random()*4|0]++;return cleanChar({name:pick(NM),house:pick(Object.keys(HOUSES)),cls:pick(Object.keys(CLASSES)),look:Math.random()*4|0,ex})};
export const say=(r)=>r.name+(r.at.length?' on '+sqName(r.at.at(-1)):'');
export const QUIZ=[
 ['A door in the hall is locked, and something behind it is crying.',[['Kick it in.',[2,0,1,0]],['Find the unlocking charm. I know I read it.',[0,2,0,1]],['Pick the lock and keep quiet about it.',[0,0,0,3]],['Sit down and talk to it until it’s calm.',[1,0,2,0]]]],
 ['It’s the night before a big exam.',[['I’ve read the book twice.',[0,3,0,0]],['I’ll figure it out when I’m in there.',[3,0,0,0]],['I’ve seen last year’s questions.',[0,0,0,3]],['I’m helping my friend, who’s panicking.',[0,0,3,0]]]],
 ['You find a wand that isn’t yours.',[['Carry it around until I find who lost it.',[0,0,3,0]],['Test it a little. For science.',[0,2,0,1]],['Shout until somebody claims it.',[3,0,0,0]],['See who’s looking for it first.',[0,0,0,3]]]],
 ['Pick a place to sit.',[['By the fire, in the middle of it all.',[3,0,0,0]],['A window seat with a lamp.',[0,3,0,0]],['The corner, back to the wall.',[0,0,0,3]],['Next to whoever’s alone.',[0,0,3,0]]]],
 ['In chess, you like to',[['attack early.',[3,0,0,0]],['plan ten moves out.',[0,3,0,0]],['set a trap and wait.',[0,0,0,3]],['build a wall nobody gets through.',[0,0,3,0]]]]];
export const houseFrom=v=>['ember','quill','stone','thorn'][[0,1,2,3].reduce((b,i)=>v[i]>v[b]?i:b,0)];
