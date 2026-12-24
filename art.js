// Ink drawings made for this game: house crests, card pictures, compass and the castle plan. Paths sit in a 100x100 box.
// Each is a list of [path, fill?]. No fill = ink line. fill 1 = ink, 2 = paper.
import {HOUSES,CARDS,CLASSES,costFor,STATS,WOODS,CORES} from './duel.js';
export const BEAST={
 ember:[['M34 36 C29 22 21 13 8 7 C10 23 16 36 27 46ZM66 36 C71 22 79 13 92 7 C90 23 84 36 73 46Z',1],['M27 46 L7 42 L20 55 L8 64 L31 66ZM73 46 L93 42 L80 55 L92 64 L69 66Z',1],['M50 20 L67 34 L74 52 L64 67 L62 82 L50 95 L38 82 L36 67 L26 52 L33 34Z',1],['M30 47 L46 57 L33 57ZM70 47 L54 57 L67 57Z',2],['M42 80l5 5-6 0zM58 80l-5 5 6 0z',2],['M50 27v22M43 66l7 6 7-6M41 74l9 5 9-5',0,2.4,2]],
 quill:[['M22 36 L10 5 L44 17ZM78 36 L90 5 L56 17Z',1],['M50 13 C75 13 88 32 86 56 C84 80 68 94 50 94 C32 94 16 80 14 56 C12 32 25 13 50 13Z',1],['M33 32a15 15 0 1 0 .1 0zM67 32a15 15 0 1 0 .1 0z',2],['M34 39a8 8 0 1 0 .1 0zM66 39a8 8 0 1 0 .1 0z',1],['M50 50l7 9-7 13-7-13z',2],['M16 22 L50 42 L84 22',0,4,2],['M31 74q5 7 10 0M41 82q4.500 7 9 0M50 82q4.500 7 9 0M59 74q5 7 10 0',0,2.6,2]],
 thorn:[['M15 8 L37 29 Q50 25 63 29 L85 8 L87 43 L96 60 L78 62 L69 77 L50 95 L31 77 L22 62 L4 60 L13 43Z',1],['M21 21l12 12-11 8zM79 21l-12 12 11 8z',2],['M27 45l19 10-15 1zM73 45l-19 10 15 1z',2],['M43 66 L50 60 L57 66 L61 79 L50 88 L39 79Z',2],['M43 72h14l-7 8zM50 79v7',1],['M24 66l8-3M76 66l-8-3',0,2.4,2]],
 stone:[['M27 14a14 14 0 1 0 .1 0zM73 14a14 14 0 1 0 .1 0z',1],['M50 18 C76 18 86 38 82 58 C79 78 64 88 50 88 C36 88 21 78 18 58 C14 38 24 18 50 18Z',1],['M27 21a7 7 0 1 0 .1 0zM73 21a7 7 0 1 0 .1 0z',2],['M50 52 C62 52 67 60 66 68 C65 77 57 80 50 80 C43 80 35 77 34 68 C33 60 38 52 50 52Z',2],['M42 57h16l-8 9zM50 64v8M50 72q-5 4-9 0M50 72q5 4 9 0',1],['M36 43a3.600 3.600 0 1 0 .1 0zM64 43a3.600 3.600 0 1 0 .1 0z',2]]};
export const PIC={
 vow:[['M50 24a11 11 0 1 0 .1 0M40 46h20l-4 10q2 14 10 22H34q8-8 10-22z',1],['M50 18V6M50 6l-7 8M50 6l7 8',0,4],['M24 86h52',0,3]],
 kindle:[['M50 90C24 88 20 62 38 46 C38 56 44 58 46 54 C40 36 52 22 60 10 C58 28 78 40 78 62 C78 80 66 90 50 90Z',1],['M52 84C40 82 40 70 50 60 C52 68 62 68 60 76 C59 82 56 84 52 84Z',2]],
 charge:[['M28 88 C26 66 36 56 50 46 C38 48 34 52 26 60 L16 52 C18 36 28 24 44 18 L48 6 L60 16 C78 24 84 46 80 88Z',1],['M42 30a3 3 0 1 0 .1 0z',2],['M66 28q10 20 6 50',0,3,2],['M6 70h12M4 80h14',0,3]],
 swap:[['M22 38 C30 14 66 12 78 34M78 34l2-15M78 34l-15-3',0,6],['M78 62 C70 86 34 88 22 66M22 66l-2 15M22 66l15 3',0,6],['M50 40l9 10-9 10-9-10z',1]],
 blink:[['M50 8 L57 40 L90 50 L57 60 L50 92 L43 60 L10 50 L43 40Z',1],['M50 42a8 8 0 1 0 .1 0z',2],['M20 16l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM80 66l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z',1]],
 frost:[['M50 8V92M14 29L86 71M14 71L86 29',0,5],['M38 14l12 12 12-12M38 86l12-12 12 12M12 45l17-4-5-17M88 55l-17 4 5 17M12 55l17 4-5 17M88 45l-17-4 5-17',0,3.6]],
 shove:[['M8 38h34q4-14 14-16 l0 14h30q8 2 8 9 0 8-9 8h-9q6 2 5 8-1 6-8 6h-6q3 9-6 11H44Q32 78 30 66H8z',1],['M62 45h-14M58 59h-9',0,3,2]],
 ward:[['M50 8 L84 20 V48 C84 72 66 86 50 94 C34 86 16 72 16 48 V20Z',1],['M50 19 L74 28 V48 C74 65 62 76 50 82Z',2],['M36 34v26M28 46h16',0,4,2]],
 topple:[['M34 78 L58 30 L72 38 L50 88Z M56 26a12 12 0 1 1 20 12z',1],['M30 88h54',0,3],['M20 24l12 10M14 44l14 2M34 10l6 14',0,5],['M46 60l10 2-4 10',0,3,2]],
 side:[['M34 30a10 10 0 1 0 .1 0M25 51h18l-4 9q2 12 8 18H20q6-6 9-18z',1],['M56 54h32M88 54l-11-10M88 54l-11 10',0,5],['M12 86h76',0,3]],
 lure:[['M62 8v44c0 22-32 24-34 4 -1-9 6-13 12-10',0,6],['M40 46l-13 1 6 11z',1],['M62 4a6 6 0 1 0 .1 0z',1],['M74 70q8-8 16 0 -8 8-16 0zM74 70l-7-6v12z',1]],
 purse:[['M36 30h28l-6 8c20 8 26 24 24 38 -2 12-12 16-32 16s-30-4-32-16c-2-14 4-30 24-38z',1],['M34 28C28 14 40 16 42 10 L50 18 58 10 C60 16 72 14 66 28Z',1],['M50 46l4.500 11.500 11.500 4.500-11.500 4.500-4.500 11.500-4.500-11.500-11.500-4.500 11.500-4.500z',2]],
 charms:[['M20 86L64 34',0,7],['M72 8l4 14 14 4-14 4-4 14-4-14-14-4 14-4z',1],['M40 14l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM84 58l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',1]],
 duel:[['M18 88L74 14M82 88L26 14',0,6],['M22 66l20 14M78 66L58 80',0,5],['M50 40l10 12-10 12-10-12z',2]],
 trans:[['M50 14 C74 2 92 22 78 44 C92 60 76 82 56 70 L50 60 L44 70 C24 82 8 60 22 44 C8 22 26 2 50 14Z',1],['M50 22v62M50 22l-8-14M50 22l8-14',0,3.4],['M30 26a6 6 0 1 0 .1 0zM70 26a6 6 0 1 0 .1 0zM33 52a5 5 0 1 0 .1 0zM67 52a5 5 0 1 0 .1 0z',2]],
 potions:[['M40 8h20M44 8v24L22 74q-6 16 10 16h36q16 0 10-16L56 32V8',0,5],['M31 60h38l10 18q2 10-10 10H31q-12 0-10-10z',1],['M42 68a4 4 0 1 0 .1 0zM58 74a5 5 0 1 0 .1 0z',2]],
 stars:[['M50 12a32 32 0 1 0 .1 0z',1],['M26 82h48l6 10H20z',1],['M52 24l4 12 12 4-12 4-4 12-4-12-12-4 12-4z',2],['M32 56q6 10 18 12',0,3,2]],
 runes:[['M24 10 L76 6 L84 88 L18 94Z',1],['M42 24v56M42 24l18 12-18 12M42 58l20 18',0,5,2]]};
Object.assign(PIC,{
 rally:[['M32 40a9 9 0 1 0 .1 0M24 60h16l-3 8q2 12 8 18H19q6-6 8-18zM68 40a9 9 0 1 0 .1 0M60 60h16l-3 8q2 12 8 18H55q6-6 8-18z',1],['M32 32V12M32 12l-7 8M32 12l7 8M68 32V12M68 12l-7 8M68 12l7 8',0,4.5]],
 brave:[['M50 16a10 10 0 1 0 .1 0M41 37h18l-4 10q2 13 10 20H35q8-7 10-20z',1],['M22 32a8 8 0 1 0 .1 0M15 49h14l-3 8q2 9 8 14H10q6-5 8-14zM78 32a8 8 0 1 0 .1 0M71 49h14l-3 8q2 9 8 14H66q6-5 8-14z',1],['M8 84h84M14 92h72',0,4]],
 gate:[['M18 92V46C18 6 82 6 82 46V92H68V48C68 24 32 24 32 48V92Z',1],['M50 38c12 6 12 14 0 20s-12 14 0 22',0,5],['M40 90h20',0,4]],
 morph:[['M22 78 C18 50 24 34 42 22 L44 12 L52 20 C64 26 66 40 60 50 L48 44 L36 52 C44 60 42 70 40 78Z',1],['M66 44 C78 54 84 64 74 78H58C50 70 56 56 66 44Z',1],['M66 40v-8M61 36h10',0,3.5],['M18 86h66',0,5]],
 hurl:[['M58 20a11 11 0 1 0 .1 0M44 38l26 6-10 12 10 24-14-4-14-20z',1],['M6 30h24M10 46h22M6 62h26M14 78h22',0,5],['M80 84l10-8M84 66l10-2',0,4]],
 brace:[['M22 20H40V32H60V20H78V46H70V90H30V46H22Z',1],['M42 62h16v28H42z',2],['M10 92h80',0,5],['M12 40v30M88 40v30',0,5]],
 hex:[['M50 18 C80 18 92 50 92 50 C92 50 80 76 50 76 C20 76 8 50 8 50 C8 50 20 18 50 18Z',1],['M20 50Q50 72 80 50',0,5,2],['M28 58l-5 9M42 63l-2 10M58 63l2 10M72 58l5 9',0,4,2],['M70 8h12L70 22h12M86 24h8l-8 9h8',0,3.5]],
 steal:[['M34 34a10 10 0 1 0 .1 0M25 55h18l-4 9q2 13 9 20H20q7-7 9-20z',1],['M66 34a10 10 0 1 0 .1 0M57 55h18l-4 9q2 13 9 20H52q7-7 9-20z',0,3.5],['M66 24C60 6 38 6 34 22M34 22l-6-9M34 22l9-6',0,4.5]],
 // rooms and shelves
 rHall:[['M50 6v14M43 13h14',0,5],['M50 22C66 22 74 32 66 44C84 36 96 46 88 62L78 80H22L12 62C4 46 16 36 34 44C26 32 34 22 50 22Z',1],['M22 88h56',0,6],['M28 72h44',0,3,2]],
 rStory:[['M50 24C38 14 22 14 8 18V80C22 76 38 76 50 86C62 76 78 76 92 80V18C78 14 62 14 50 24Z',1],['M50 28v52M18 32q12-3 23 3M18 46q12-3 23 3M18 60q12-3 23 3M82 32q-12-3-23 3M82 46q-12-3-23 3M82 60q-12-3-23 3',0,3,2]],
 rCup:[['M28 12H72V36C72 54 62 62 54 64V76H68V88H32V76H46V64C38 62 28 54 28 36Z',1],['M28 20H12C12 38 20 46 30 46M72 20H88C88 38 80 46 70 46',0,5],['M50 24l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z',2]],
 rTrial:[['M50 8C70 8 80 22 80 36C80 50 72 56 66 64V72H34V64C28 56 20 50 20 36C20 22 30 8 50 8Z',1],['M36 80h28M40 90h20',0,5],['M40 32q2-10 11-10 10 0 10 9 0 6-6 9-5 3-5 9M50 57v2',0,5,2]],
 rNight:[['M62 8C36 12 22 32 24 54C26 76 46 92 70 90C52 82 44 68 44 50C44 32 50 18 62 8Z',1],['M72 28l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM84 60l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',1]],
 rBook:[['M22 10H72Q80 10 80 18V90H28Q18 90 18 80V16Q18 10 22 10Z',1],['M26 78H72M26 78q-3 3 0 6h46',0,3,2],['M49 24l5 13 13 5-13 5-5 13-5-13-13-5 13-5z',2]],
 rShop:[['M14 40L22 14H78L86 40Q86 50 76 50 68 50 65 43 61 50 50 50 39 50 35 43 32 50 24 50 14 50 14 40Z',1],['M22 56V90H78V56',0,5],['M44 90V66h22v24M30 66h6v10h-6z',0,3.5]],
 rFeats:[['M50 8L88 20V48C88 72 68 86 50 94C32 86 12 72 12 48V20Z',1],['M50 28l6 14 15 2-11 10 3 15-13-8-13 8 3-15-11-10 15-2z',2]],
 rHelp:[['M50 8a42 42 0 1 0 .1 0z',1],['M36 38q1-15 15-15 14 0 14 13 0 9-9 13-6 4-6 11M50 73v2',0,8,2]],
 lock:[['M24 44H76V90H24Z',1],['M34 44V30C34 10 66 10 66 30V44',0,7],['M50 60a5 5 0 1 0 .1 0zM48 66h4v12h-4z',2]]});
const INK='#2b1a10',PAPER='#ecdcb4';
const draw=(L,ink,paper)=>L.map(([d,f,w,c])=>f?`<path d="${d}" fill="${f==2?paper:ink}" fill-rule="nonzero"/>`:`<path d="${d}" fill="none" stroke="${c==2?paper:ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
export const coin='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d9a441" stroke="#2b1a10" stroke-width="1.6"/><path d="M12 6l1.600 4.400L18 12l-4.400 1.600L12 18l-1.600-4.400L6 12l4.400-1.600z" fill="#7a4c12"/></svg>';
export const pic=(id,ink='currentColor',paper=PAPER)=>`<svg viewBox="0 0 100 100" aria-hidden="true">${draw(PIC[id],ink,paper)}</svg>`;
const SHIELD='M8 6 Q50 16 92 6 V58 Q88 96 50 114 Q12 96 8 58Z';
export const crest=h=>{const H=HOUSES[h];return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" aria-hidden="true"><path d="${SHIELD}" fill="${H.deep}"/><path d="M50 11 Q71 11 92 6 V58 Q88 96 50 114Z" fill="${H.col}"/><path d="${SHIELD}" fill="none" stroke="#c99a45" stroke-width="5"/><path d="M16 14 Q50 23 84 14 V58 Q80 90 50 105 Q20 90 16 58Z" fill="none" stroke="#f1d9a0" stroke-width="1.200"/><g transform="translate(20 27) scale(.6)">${draw(BEAST[h],'#f6e7c4',H.deep)}</g></svg>`};
export const SUIT=['#a8391d','#245f8c','#5d6b22','#6a3585'],SNAME=['Courage','Magic','Might','Cunning'];
// The whole card, used for the spell that turns over above the board.
export const cardArt=(id,name,suit)=>{const c=suit==null?'#8a6420':SUIT[suit];return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="400" height="600"><rect x="2" y="2" width="196" height="296" rx="14" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><rect x="12" y="12" width="176" height="276" rx="8" fill="none" stroke="${c}" stroke-width="5"/><rect x="19" y="19" width="162" height="262" rx="5" fill="none" stroke="${INK}" stroke-width="1.500"/>${[[26,26],[174,26],[26,274],[174,274]].map(([x,y])=>`<path d="M${x} ${y-10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${c}"/>`).join('')}<circle cx="100" cy="128" r="72" fill="${c}" opacity=".16"/>${Array.from({length:24},(_,i)=>{const a=i/24*6.2832;return `<path d="M${100+Math.cos(a)*76} ${128+Math.sin(a)*76}L${100+Math.cos(a)*(i%2?82:89)} ${128+Math.sin(a)*(i%2?82:89)}" stroke="${INK}" stroke-width="2"/>`}).join('')}<circle cx="100" cy="128" r="72" fill="none" stroke="${INK}" stroke-width="2.500"/><g transform="translate(48 76) scale(1.040)">${draw(PIC[id],INK,PAPER)}</g><path d="M30 232h140" stroke="${INK}" stroke-width="1.500"/><text x="100" y="262" text-anchor="middle" font-family="IM Fell English SC,Georgia,serif" font-size="${name.length>12?20:25}" fill="${INK}">${name}</text></svg>`};
// The castle plan at the top of the menu, drawn by hand from walls, stairs and trees. It draws itself in when it opens.
export const plan=()=>{const w=(d,k=2.2)=>`<path pathLength="1" d="${d}" stroke-width="${k}"/>`,st=(x,y,n,dx,dy,l)=>Array.from({length:n},(_,i)=>`M${x+i*dx} ${y+i*dy}${dx?`v${l}`:`h${l}`}`).join(''),tw=(x,y,r)=>w(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`)+w(`M${x-r+5} ${y}a${r-5} ${r-5} 0 1 0 ${2*r-10} 0a${r-5} ${r-5} 0 1 0 ${10-2*r} 0`,1),tree=(x,y,s=1)=>w(`M${x} ${y}v${7*s}M${x-6*s} ${y}q-3-7 3-8q3-7 6-1q7 0 4 8q-5 4-13 1z`,1.3);
 return `<svg class="plan" viewBox="0 0 520 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${
 w('M150 38H370V112H150Z')+w('M156 44H364V106H156Z',1)+tw(150,38,17)+tw(370,38,17)+tw(150,112,17)+tw(370,112,17)
 +w('M206 44V72M206 86V106M314 44V60M314 76V106')+w(st(166,52,6,5,0,12),1.2)+w(st(326,88,6,5,0,12),1.2)
 +w('M228 56h64v38h-64z',1.4)+w(Array.from({length:7},(_,i)=>`M${236+i*8} 56v38`).join('')+Array.from({length:3},(_,i)=>`M228 ${65.500+i*9.500}h64`).join(''),.8)
 +w('M370 64h44v28h-44M414 70h26M414 86h26',1.8)+tw(454,78,15)+w('M150 66H104V90H150',1.8)+tw(90,78,15)+w('M112 72h30M112 78h30M112 84h30',.9)
 +w('M20 134q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0',1.2)+w('M50 142q25-7 50 0t50 0 50 0M330 143q25-7 50 0t50 0',.9)
 +[[24,60,1],[40,72,1.2],[22,84,1.1],[46,96,1],[58,56,.9],[480,50,1],[500,64,1.200],[486,104,1.1],[504,92,1],[420,120,1],[438,130,.9],[404,26,.9]].map(a=>tree(...a)).join('')
 +w('M260 112v10M250 122h20',1.6)}</g><g transform="translate(476 22)" fill="currentColor"><path d="M0-17 3-3 17 0 3 3 0 17-3 3-17 0-3-3z"/><path d="M9-9 3-3M9 9 3 3M-9 9-3 3M-9-9-3-3" stroke="currentColor"/></g></svg>`};

export const wandPic=(w,c)=>{const W=WOODS[w].c,C=CORES[c].c;return `<svg class="wand" viewBox="0 0 320 44" aria-hidden="true"><defs><linearGradient id="wg${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient><radialGradient id="wc${c}"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${C}"/><stop offset="1" stop-color="${C}" stop-opacity="0"/></radialGradient></defs>${[W,`url(#wg${w})`].map(f=>`<path d="M12 22c0-7 5-9 10-8 4 1 6 3 10 3 8 0 10-5 18-5 9 0 12 5 22 5 6 0 8-4 12-4l3 3 214 4.500q2 1.500 0 3L87 28l-3 3c-4 0-6-4-12-4-10 0-13 5-22 5-8 0-10-5-18-5-4 0-6 2-10 3-5 1-10-1-10-8z" fill="${f}"/>`).join('')}<path d="M34 17.500v9M84 13.500v17M88 16v12M50 12v20" stroke="#e0b04c" stroke-width="2.200"/><circle cx="302" cy="22" r="17" fill="url(#wc${c})"/></svg>`};
