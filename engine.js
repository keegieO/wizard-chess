// Chess rules + CPU search. Used by the page (rules) and by worker.js (thinking).
// Board is 0x88: square = rank*16 + file, a1 = 0. White pieces 1-6 (P N B R Q K), black 9-14.
export const P=1,N=2,B=3,R=4,Q=5,K=6;
export const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const CH=' PNBRQK  pnbrqk';
export const sqName=s=>'abcdefgh'[s&7]+((s>>4)+1);
export const sqOf=n=>'abcdefgh'.indexOf(n[0])+(+n[1]-1)*16;
const NO=[31,33,14,18,-31,-33,-14,-18],BO=[15,17,-15,-17],RO=[1,-1,16,-16],KO=[...BO,...RO];
const VAL=[0,100,320,330,500,900,0];
// Move = from | to<<7 | promo<<14 | flag<<17   flags: 1 capture 2 double push 4 en passant 8 castle
export const mFrom=m=>m&127,mTo=m=>m>>7&127,mPromo=m=>m>>14&7,mFlag=m=>m>>17;
const mk=(f,t,p,g)=>f|t<<7|p<<14|g<<17;

const T={ // piece-square tables, rank 8 first, white's view
1:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
2:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
3:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
4:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
5:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
6:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
7:[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]};
const PST=[];for(let c=0;c<2;c++)for(let p=1;p<=7;p++){const a=PST[c*8+p]=new Int16Array(128);
  for(let r=0;r<8;r++)for(let f=0;f<8;f++)a[r*16+f]=T[p][(c?r:7-r)*8+f]}
let seed=20261223;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0};
const Z1=new Int32Array(16*128).map(rnd),Z2=new Int32Array(16*128).map(rnd);
const ZS=[rnd(),rnd()],ZC1=new Int32Array(16).map(rnd),ZC2=new Int32Array(16).map(rnd);
const CM=new Uint8Array(128).fill(15);CM[0]=13;CM[7]=14;CM[4]=12;CM[112]=7;CM[119]=11;CM[116]=3;

export class Chess{
  constructor(fen=START){this.b=new Int8Array(128);this.load(fen)}
  load(fen){
    const [pos,s,c,e,h,n]=fen.split(' ');this.b.fill(0);this.k=[0,0];this.h1=this.h2=0;
    let r=7,f=0;for(const ch of pos){if(ch=='/'){r--;f=0}else if(ch>='1'&&ch<='8')f+=+ch;else{const p=CH.indexOf(ch),q=r*16+f++;this.b[q]=p;this.h1^=Z1[p*128+q];this.h2^=Z2[p*128+q];if((p&7)==K)this.k[p>>3]=q}}
    this.s=s=='b'?1:0;if(this.s){this.h1^=ZS[0];this.h2^=ZS[1]}
    this.c=(c.includes('K')?1:0)|(c.includes('Q')?2:0)|(c.includes('k')?4:0)|(c.includes('q')?8:0);
    this.h1^=ZC1[this.c];this.h2^=ZC2[this.c];
    this.e=!e||e=='-'?-1:sqOf(e);this.half=+h||0;this.n=+n||1;this.st=[];
  }
  fen(){let o='';for(let r=7;r>=0;r--){let g=0;for(let f=0;f<8;f++){const p=this.b[r*16+f];if(!p)g++;else{if(g)o+=g;g=0;o+=CH[p]}}if(g)o+=g;if(r)o+='/'}
    const c=this.c;return o+` ${this.s?'b':'w'} ${((c&1?'K':'')+(c&2?'Q':'')+(c&4?'k':'')+(c&8?'q':''))||'-'} ${this.e<0?'-':sqName(this.e)} ${this.half} ${this.n}`}
  attacked(q,by){
    const b=this.b,c=by<<3,d=by?16:-16;let t;
    t=q+d-1;if(!(t&0x88)&&b[t]==c+P)return true;t=q+d+1;if(!(t&0x88)&&b[t]==c+P)return true;
    for(const o of NO){t=q+o;if(!(t&0x88)&&b[t]==c+N)return true}
    for(const o of KO){t=q+o;if(!(t&0x88)&&b[t]==c+K)return true}
    for(const o of BO){t=q+o;while(!(t&0x88)){const p=b[t];if(p){if(p==c+B||p==c+Q)return true;break}t+=o}}
    for(const o of RO){t=q+o;while(!(t&0x88)){const p=b[t];if(p){if(p==c+R||p==c+Q)return true;break}t+=o}}
    return false}
  inCheck(s=this.s){return this.attacked(this.k[s],s^1)}
  gen(caps){ // pseudo-legal
    const b=this.b,s=this.s,out=[],add=(f,t)=>{const p=b[t];if(!p){if(!caps)out.push(mk(f,t,0,0));return true}if(p>>3!=s)out.push(mk(f,t,0,1));return false};
    for(let q=0;q<120;q++){if(q&0x88){q+=7;continue}const p=b[q];if(!p||p>>3!=s)continue;
      switch(p&7){
        case P:{const d=s?-16:16,r=q>>4,last=r==(s?1:6);let t=q+d;
          const push=(t,g)=>{if(last)for(const x of [Q,R,B,N])out.push(mk(q,t,x,g));else out.push(mk(q,t,0,g))};
          if(!b[t]&&(!caps||last)){push(t,0);if(!caps&&r==(s?6:1)&&!b[t+d])out.push(mk(q,t+d,0,2))}
          for(const o of [d-1,d+1]){t=q+o;if(t&0x88)continue;if(b[t]&&b[t]>>3!=s)push(t,1);else if(t==this.e)out.push(mk(q,t,0,5))}break}
        case N:for(const o of NO){const t=q+o;if(!(t&0x88))add(q,t)}break;
        case K:for(const o of KO){const t=q+o;if(!(t&0x88))add(q,t)}
          if(!caps){const h=s?112:0,x=s?this.c>>2:this.c;
            if(x&1&&!b[h+5]&&!b[h+6]&&!this.attacked(h+4,s^1)&&!this.attacked(h+5,s^1))out.push(mk(q,h+6,0,8));
            if(x&2&&!b[h+3]&&!b[h+2]&&!b[h+1]&&!this.attacked(h+4,s^1)&&!this.attacked(h+3,s^1))out.push(mk(q,h+2,0,8))}break;
        default:for(const o of (p&7)==B?BO:(p&7)==R?RO:KO){let t=q+o;while(!(t&0x88)&&add(q,t))t+=o}
      }}
    return out}
  put(p,q){this.b[q]=p;this.h1^=Z1[p*128+q];this.h2^=Z2[p*128+q]}
  rem(q){const p=this.b[q];this.b[q]=0;this.h1^=Z1[p*128+q];this.h2^=Z2[p*128+q];return p}
  make(m){ // returns false (and undoes itself) when it leaves the king in check
    const f=m&127,t=m>>7&127,pr=m>>14&7,g=m>>17,s=this.s;
    const u={m,cap:0,c:this.c,e:this.e,half:this.half,h1:this.h1,h2:this.h2};this.st.push(u);
    if(g&1)u.cap=this.rem(g&4?t+(s?16:-16):t);
    const p=this.rem(f);this.put(pr?pr+s*8:p,t);
    if((p&7)==K)this.k[s]=t;
    if(g&8){const a=t>f?t+1:t-2,z=t>f?t-1:t+1;this.put(this.rem(a),z)}
    this.h1^=ZC1[this.c];this.h2^=ZC2[this.c];this.c&=CM[f]&CM[t];this.h1^=ZC1[this.c];this.h2^=ZC2[this.c];
    this.e=g&2?(f+t)>>1:-1;this.half=(p&7)==P||g&1?0:this.half+1;if(s)this.n++;
    this.s^=1;this.h1^=ZS[0];this.h2^=ZS[1];
    if(this.attacked(this.k[s],s^1)){this.undo();return false}return true}
  undo(){
    const u=this.st.pop(),m=u.m,s=this.s^=1;if(m){const f=m&127,t=m>>7&127,g=m>>17;
      const p=this.b[t];this.b[t]=0;this.b[f]=m>>14&7?P+s*8:p;if((p&7)==K&&!(m>>14&7))this.k[s]=f;
      if(g&8){const a=t>f?t+1:t-2,z=t>f?t-1:t+1;this.b[a]=this.b[z];this.b[z]=0}
      if(g&1)this.b[g&4?t+(s?16:-16):t]=u.cap;if(s)this.n--}
    this.c=u.c;this.e=u.e;this.half=u.half;this.h1=u.h1;this.h2=u.h2;return u}
  nullMove(){this.st.push({m:0,cap:0,c:this.c,e:this.e,half:this.half,h1:this.h1,h2:this.h2});this.e=-1;this.half=0;this.s^=1;this.h1^=ZS[0];this.h2^=ZS[1]}
  legal(){return this.gen().filter(m=>{if(!this.make(m))return false;this.undo();return true})}
  reps(){let c=1;for(let i=this.st.length-2,l=this.st.length-this.half;i>=l&&i>=0;i-=2)if(this.st[i].h1==this.h1&&this.st[i].h2==this.h2)c++;return c}
  bare(){let n=0,bs=[];for(let q=0;q<120;q++){if(q&0x88)continue;const p=this.b[q]&7;if(!p||p==K)continue;if(p==N)n++;else if(p==B)bs.push((q>>4)+(q&7)&1);else return false}
    return n+bs.length<2||(!n&&bs.every(x=>x==bs[0]))}
  result(){ // null while the game goes on
    if(!this.legal().length)return this.inCheck()?{win:this.s^1,why:'checkmate'}:{win:-1,why:'stalemate'};
    if(this.bare())return{win:-1,why:'not enough pieces left to mate'};
    if(this.half>=100)return{win:-1,why:'fifty moves without a capture or pawn move'};
    if(this.reps()>=3)return{win:-1,why:'the same position three times'};return null}
  san(m){
    const f=m&127,t=m>>7&127,p=this.b[f]&7,g=m>>17;let o;
    if(g&8)o=t>f?'O-O':'O-O-O';else if(p==P)o=(g&1?sqName(f)[0]+'x':'')+sqName(t)+(m>>14&7?'='+CH[m>>14&7]:'');
    else{const a=this.legal().filter(x=>x!=m&&(x>>7&127)==t&&this.b[x&127]==this.b[f]).map(x=>x&127);let d='';
      if(a.length)d=a.every(x=>(x&7)!=(f&7))?sqName(f)[0]:a.every(x=>x>>4!=f>>4)?sqName(f)[1]:sqName(f);
      o=CH[p]+d+(g&1?'x':'')+sqName(t)}
    this.make(m);if(this.inCheck())o+=this.legal().length?'+':'#';this.undo();return o}
  evaluate(){
    const b=this.b;let mg=0,eg=0,ph=0;const bp=[0,0],pf=[new Int8Array(10),new Int8Array(10)],pawns=[];
    for(let q=0;q<120;q++){if(q&0x88){q+=7;continue}const p=b[q];if(!p)continue;const s=p>>3,t=p&7,g=s?-1:1;
      if(t==K){mg+=g*PST[p][q];eg+=g*PST[p+1][q];continue}
      let v=VAL[t]+PST[p][q];
      if(t==P){pf[s][(q&7)+1]++;pawns.push(q)}else ph+=t==Q?4:t==R?2:1;
      if(t==B){bp[s]++;let n=0;for(const o of BO){let x=q+o;while(!(x&0x88)){n++;if(b[x])break;x+=o}}v+=3*n-18}
      else if(t==R){let n=0;for(const o of RO){let x=q+o;while(!(x&0x88)){n++;if(b[x])break;x+=o}}v+=2*n-12}
      mg+=g*v;eg+=g*v}
    for(const q of pawns){const s=b[q]>>3,g=s?-1:1,f=(q&7)+1;
      if(pf[s][f]>1){mg-=g*8;eg-=g*14}if(!pf[s][f-1]&&!pf[s][f+1]){mg-=g*12;eg-=g*12}
      let pass=true;for(let r=q+g*16;!(r&0x88)&&pass;r+=g*16)for(const d of [-1,0,1])if(!(r+d&0x88)&&b[r+d]==(s?P:P+8)){pass=false;break}
      if(pass){const a=s?7-(q>>4):q>>4;mg+=g*a*a*2;eg+=g*a*a*5}}
    for(let s=0;s<2;s++){const g=s?-1:1;if(bp[s]>1){mg+=g*25;eg+=g*40}
      const k=this.k[s],d=s?-16:16;let sh=0;for(const o of [-1,0,1])if(!(k+d+o&0x88)&&b[k+d+o]==s*8+P)sh++;mg+=g*sh*9}
    ph=Math.min(24,ph);const e=(mg*ph+eg*(24-ph))/24|0;return(this.s?-e:e)+8}
}

// ---- search ----
const MATE=30000,TS=1<<18,tk1=new Int32Array(TS),tk2=new Int32Array(TS),tm=new Int32Array(TS),tv=new Int16Array(TS),td=new Int8Array(TS),tf=new Int8Array(TS);
const BOOK=['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6','e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O','d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5','c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5','Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d4 O-O'].map(l=>l.split(' '));
export const LEVELS=[
 {name:'Apprentice',note:'Blunders often. Good for learning the moves.',depth:1,noise:170,wild:.25},
 {name:'Adept',note:'Sees simple threats and still slips up.',depth:2,noise:70,wild:.05},
 {name:'Conjurer',note:'A solid casual player.',depth:3,noise:22,wild:0},
 {name:'Archmage',note:'Punishes loose pieces. Thinks about a second.',ms:900},
 {name:'Grandmage',note:'The strongest. Takes up to four seconds a move.',ms:4000}];
export function think(g,level,history=[],only=null){ // only: the moves spells allow right now
  const L=LEVELS[level],allow=only&&new Set(only),root=only||g.legal();if(!root.length)return 0;
  if(level>1&&history.length<10){const c=BOOK.filter(l=>l.length>history.length&&history.every((s,i)=>l[i]==s));
    if(c.length){const s=c[Math.random()*c.length|0][history.length],m=root.find(m=>g.san(m)==s);if(m)return m}}
  if(root.length==1)return root[0];
  if(L.wild&&Math.random()<L.wild)return root[Math.random()*root.length|0];
  const end=performance.now()+(L.ms||1e4);let nodes=0,stop=false;const kill=[],hist=new Int32Array(16*128);
  const score=(m,h,ply)=>m==h?1e9:m>>17&1?1e7+(g.b[m>>7&127]&7)*100-(g.b[m&127]&7)+(m>>14&7)*1000:m>>14&7?9e6:kill[ply]&&(kill[ply][0]==m||kill[ply][1]==m)?8e6:hist[g.b[m&127]*128+(m>>7&127)];
  const order=(a,h,ply)=>{const s=new Map(a.map(m=>[m,score(m,h,ply)]));return a.sort((x,y)=>s.get(y)-s.get(x))};
  const quiet=(a,b,ply)=>{nodes++;const e=g.evaluate();if(e>=b||ply>40)return e;if(e>a)a=e;
    for(const m of order(g.gen(true),0,99)){if(!(m>>14&7)&&e+VAL[g.b[m>>7&127]&7]+200<a&&!(m>>17&4))continue;
      if(!g.make(m))continue;const v=-quiet(-b,-a,ply+1);g.undo();if(v>=b)return v;if(v>a)a=v}return a};
  const search=(d,a,b,ply,nul)=>{
    if((++nodes&1023)==0&&performance.now()>end)stop=true;if(stop)return 0;
    if(ply&&(g.half>=100||g.reps()>1||(g.half==0&&g.bare())))return 0;
    const chk=g.inCheck();if(chk&&ply<40)d++;if(d<=0)return quiet(a,b,ply);
    const i=g.h1&TS-1;let h=0;if(tk1[i]==g.h1&&tk2[i]==g.h2){h=tm[i];if(ply&&td[i]>=d){let v=tv[i];if(v>MATE-200)v-=ply;else if(v<200-MATE)v+=ply;if(tf[i]==0||(tf[i]==1&&v>=b)||(tf[i]==2&&v<=a))return v}}
    if(nul&&!chk&&d>=3&&b<MATE-200&&g.b.some(p=>p>>3==g.s&&(p&7)>P&&(p&7)<K)&&g.evaluate()>=b){g.nullMove();const v=-search(d-3,-b,-b+1,ply+1,false);g.undo();if(stop)return 0;if(v>=b)return b}
    let best=-MATE*2,bm=0,n=0,fl=2;
    for(const m of order(g.gen(),h,ply)){if(!ply&&allow&&!allow.has(m))continue;const mover=g.b[m&127];if(!g.make(m))continue;n++;let v;const q=!(m>>17&1)&&!(m>>14&7);
      if(n==1)v=-search(d-1,-b,-a,ply+1,true);else{const r=d>=3&&n>4&&q&&!chk?(n>12?2:1):0;
        v=-search(d-1-r,-a-1,-a,ply+1,true);if(v>a&&(r||v<b))v=-search(d-1,-b,-a,ply+1,true)}
      g.undo();if(stop)return 0;
      if(v>best){best=v;bm=m;if(!ply)rootBest=m}
      if(v>a){a=v;fl=0}
      if(a>=b){fl=1;if(q){hist[mover*128+(m>>7&127)]+=d*d;const k=kill[ply]||(kill[ply]=[0,0]);if(k[0]!=m){k[1]=k[0];k[0]=m}}break}}
    if(!n)return chk?ply-MATE:0;
    let v=best;if(v>MATE-200)v+=ply;else if(v<200-MATE)v-=ply;tk1[i]=g.h1;tk2[i]=g.h2;tm[i]=bm;tv[i]=v;td[i]=d;tf[i]=fl;return best};
  let rootBest=root[0];
  if(L.depth){let bv=-1e9,bm=root[0];for(const m of root){g.make(m);let v=g.legal().length?(g.reps()>1?0:-search(L.depth-1,-MATE*2,MATE*2,1,false)):g.inCheck()?MATE:0;g.undo();
      v+=(Math.random()-.5)*2*L.noise;if(v>bv){bv=v;bm=m}}return bm}
  let done=rootBest;for(let d=1;d<=40;d++){rootBest=done;const v=search(d,-MATE*2,MATE*2,0,false);if(stop){done=rootBest;break}done=rootBest;think.depth=d;
    if(Math.abs(v)>MATE-200||performance.now()>end-L.ms*.45)break}
  return done}
