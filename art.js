// Ink drawings made for this game: house crests, card pictures, compass and the castle plan. Paths sit in a 100x100 box.
// Each is a list of [path, fill?]. No fill = ink line. fill 1 = ink, 2 = paper.
import {HOUSES,CARDS,CLASSES,costFor,STATS} from './duel.js';
export const BEAST={
 ember:[['M34 40 C30 24 12 24 11 42 C10 57 26 62 31 52 C34 45 26 39 22 45',0,6],['M66 40 C70 24 88 24 89 42 C90 57 74 62 69 52 C66 45 74 39 78 45',0,6],['M33 34 Q50 24 67 34 L64 58 Q60 82 50 88 Q40 82 36 58Z',1],['M40 50l8 5-7 2zM60 50l-8 5 7 2z',2],['M45 75q5 5 10 0M50 77v5',0,2.4,2]],
 quill:[['M66 16 C54 8 42 16 46 30 C50 42 60 44 56 56 C74 58 86 70 90 86 C74 80 64 80 54 78 C38 76 32 62 40 50 C46 42 36 38 35 27 C34 14 50 4 66 16Z',1],['M64 14 L93 23 L62 24Z',1],['M54 77 V95 M54 95l-9 1M54 95l8 1M62 78 L68 88 L62 95l9 1',0,3],['M55 18.500a2.600 2.600 0 1 0 .1 0z',2],['M50 62q14 0 26 13M48 68q10 2 18 8',0,2.2,2],['M38 13q-10-6-20-3',0,3]],
 thorn:[['M14 14 L38 30 Q50 26 62 30 L86 14 L83 48 L50 90 L17 48Z',1],['M21 24l12 9-9 9zM79 24l-12 9 9 9z',2],['M24 50 Q38 50 47 74 L50 82 L53 74 Q62 50 76 50 L52 80 48 80Z',2],['M31 45l12 5-9 1zM69 45l-12 5 9 1z',2],['M46 80h8l-4 6z',1]],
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
const INK='#2b1a10',PAPER='#ecdcb4';
const draw=(L,ink,paper)=>L.map(([d,f,w,c])=>f?`<path d="${d}" fill="${f==2?paper:ink}" fill-rule="nonzero"/>`:`<path d="${d}" fill="none" stroke="${c==2?paper:ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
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
