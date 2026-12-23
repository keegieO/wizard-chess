// Everything outside a single game: the rooms of the castle, the cup, the Long Night, the shop and the trophies.
import {CARDS,rival,cleanChar} from './duel.js';
export {TRIALS} from './trials.js';
// The eight spells that aren't in a first year's book. Beat a chapter and its wizard teaches you theirs.
export const LEARN=['rally','morph','brave','hex','gate','brace','hurl','steal'];
export const PLACES={hall:{n:'The great hall',tx:'Torches, portraits, snow at the windows.'},frost:{n:'The frozen court',tx:'Blue fire, and snow that falls indoors.',price:120},deep:{n:'The deep cells',tx:'Green fire and not much of it.',price:120},dawn:{n:'First light',tx:'The hall at sunrise, before anyone’s up.',price:150}};
export const BOARDS={plum:{n:'Amethyst',c:['#4d3168','#e9dcc3']},lake:{n:'Black lake',c:['#1b4a63','#e6eaea'],price:80},forest:{n:'Greenwood',c:['#1f4d38','#ebe3c4'],price:80},ember:{n:'Emberstone',c:['#6a2029','#efdcc4'],price:80},gilt:{n:'Gilded',c:['#26232e','#d9aa4a'],price:200}};
export const CUPS=[{n:'Bronze Cup',lv:0,prize:60,c:'#a9683a',tx:'First and second years.'},{n:'Silver Cup',lv:1,prize:120,c:'#8f97a3',tx:'You need a win here to be taken seriously.'},{n:'Gold Cup',lv:2,prize:200,c:'#c4922e',tx:'Prefects, mostly.'},{n:'Black Cup',lv:4,prize:400,c:'#2b2533',tx:'Professors enter this one.'}];
export const ROUND=['First round','Semi-final','Final'];
export const newCup=t=>{const seen=new Set(),f=[null];while(f.length<8){const r=rival(1+CUPS[t].lv*3);if(!seen.has(r.name)){seen.add(r.name);f.push(r)}}return{t,r:0,f,w:[[0,1,2,3,4,5,6,7]]}};
export const cupFoe=c=>c.f[c.w[c.r].find(i=>i&&Math.floor(c.w[c.r].indexOf(i)/2)==0)];
export const cupWin=c=>{const a=c.w[c.r],n=[];for(let i=0;i<a.length;i+=2)n.push(i==0?0:a[i+(Math.random()*2|0)]);c.w.push(n);c.r++;return c.r==3};

// ---- the Long Night: eight cells, a different small army in each, and something to carry forward ----
export const CELLS=[
 {n:'The coal stairs',l:'..BNK...',p:'..PPPP..',lv:0,tx:'Small and dark. A bishop, a knight and four pawns each.'},
 {n:'The stables',l:'.NN.K.N.',p:'PP.PP.PP',lv:0,tx:'Three knights a side. Watch your feet.'},
 {n:'The chapel',l:'.BB.K.B.',p:'PPP..PPP',lv:1,tx:'Bishops only. Every long line is a bad place to stand.'},
 {n:'The broken bridge',l:'R...K..R',p:'PPP..PPP',lv:1,tx:'Rooks, and a hole straight down the middle.'},
 {n:'The armory',l:'RN..K.NR',p:'PPPPPPPP',lv:2,tx:'No bishops and no queens. A slow, heavy fight.'},
 {n:'The mirror room',l:'..QQK...',p:'PPPPPPPP',lv:2,tx:'Two queens each. It won’t take long.'},
 {n:'The drowned hall',l:'RNB.KBNR',p:'PPPPPPPP',lv:3,tx:'The queens went under. Everyone else is still here.'},
 {n:'The black door',l:'RNBQKBNR',p:'PPPPPPPP',lv:3,tx:'A full army, and the Warden behind it.'}];
export const BOONS={pts:{n:'Full pockets',tx:'Start with 3 more spell points.'},hand:{n:'Deep sleeves',tx:'Hold one more card.'},roll:{n:'Steady hand',tx:'Add 3 to every spell roll.'},cut:{n:'Old habits',tx:'Your spells cost 1 less, but never less than 1.'},flow:{n:'Quick blood',tx:'Gain a spell point every turn.'},twice:{n:'Second wind',tx:'Use your power twice in each game.'},guard:{n:'Bodyguard',tx:'Your strongest piece can’t be taken for the first 5 enemy turns.'},horse:{n:'A stray horse',tx:'An extra knight joins you in every cell with room for one.'},tower:{n:'Loose stones',tx:'An extra rook joins you in every cell with room for one.'},thief:{n:'Picked lock',tx:'Your rival starts each cell one knight or bishop short.'},life:{n:'A candle stub',tx:'Lose once and the night doesn’t end. It burns out after that.'}};
export const WARDEN={name:'The Warden',house:'thorn',cls:'runes',look:2,wood:'yew',core:'scale',ex:[2,2,2,1],lv:12,book:['hex','brace','hurl','frost','ward','steal','shove','gate']};
export const cellFoe=i=>i==7?cleanChar(WARDEN):rival(1+i);
export const offer=have=>Object.keys(BOONS).filter(k=>!have.includes(k)).sort(()=>Math.random()-.5).slice(0,3);
const row=t=>t.replace(/\.+/g,m=>m.length);
export function nightOpt(i,boons){const has=k=>boons.includes(k),c=CELLS[i];let w=c.l,b=c.l;const add=(L,p,order)=>{const f=order.find(f=>L[f]=='.');return f==null?L:L.slice(0,f)+p+L.slice(f+1)};if(has('horse'))w=add(w,'N',[1,6,2,5,3,0,7]);if(has('tower'))w=add(w,'R',[0,7,3,5,1,6,2]);if(has('thief')){const f=[...b].findLastIndex(x=>x=='N'||x=='B');if(f>=0)b=b.slice(0,f)+'.'+b.slice(f+1)}
  const ca=(w[4]=='K'&&w[7]=='R'?'K':'')+(w[4]=='K'&&w[0]=='R'?'Q':'')+(b[4]=='K'&&b[7]=='R'?'k':'')+(b[4]=='K'&&b[0]=='R'?'q':'')||'-';
  return{fen:`${row(b.toLowerCase())}/${row(c.p.toLowerCase())}/8/8/8/8/${row(c.p)}/${row(w)} w ${ca} - 0 1`,buff:[{pts:has('pts')?3:0,hand:has('hand')?1:0,roll:has('roll')?3:0,cut:has('cut')?1:0,flow:has('flow'),twice:has('twice'),guard:has('guard')?5:0},{}]}}

// ---- trophies ----
export const FEATS={first:['First win','Win any game.'],hard:['Nobody’s first year','Beat a Hard opponent.'],master:['Master of the board','Beat a Master.'],quick:['Before the soup','Win in 20 moves or fewer.'],pure:['No wand needed','Win a wizard duel without casting a single spell.'],six:['Loud and bright','Cast six spells in one game.'],crit:['Natural talent','Roll a critical hit.'],pawnq:['Bring her down','Take a queen with a pawn.'],promo:['Something greater','Get a pawn all the way across.'],houses:['Four chairs','Win with a wizard from every house.'],streak:['Can’t be stopped','Win five games in a row.'],friend:['Good company','Finish a live game with a friend.'],learn:['The whole book','Learn every spell.'],tale:['Five chairs','Finish the story.'],cup0:['Bronze','Win the Bronze Cup.'],cup3:['The Black Cup','Win the Black Cup.'],cell:['Halfway down','Clear four cells in one Long Night.'],night:['Morning','Get through the whole Long Night.'],trial:['Studious','Solve ten trials.'],trials:['Top marks','Solve every trial.']};
export const FEAT_PAY=25;
export const fresh=()=>({coins:0,own:[],book:null,place:'hall',board:'plum',feats:[],solved:[],cups:[],cup:null,night:null,deep:0,houses:[],stat:{games:0,wins:0,run:0,best:0}});
export const known=P=>Object.keys(CARDS).filter(k=>!CARDS[k].price||P.own.includes(k));
