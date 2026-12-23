import {Chess,think} from './engine.js';
import {replay,cpuCard} from './duel.js';
// Rebuilds the game from what was played, then thinks. In a house duel it may pick a card first.
onmessage=({data:{id,moves,sans,level,duel,card}})=>{
  if(duel){const d=replay(duel.chars,duel.seed,duel.acts,duel.opt);if(!d)return postMessage({id,move:null});if(card)return postMessage({id,move:cpuCard(d,level)});return postMessage({id,move:think(d.g,level,Array(20).fill('-'),d.free())})}
  const g=new Chess();for(const m of moves)g.make(m);postMessage({id,move:think(g,level,sans)})};
