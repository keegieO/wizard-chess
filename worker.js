import {Chess,think} from './engine.js';
// Rebuilds the game from its moves so repetition is counted, then thinks.
onmessage=({data:{id,moves,sans,level}})=>{const g=new Chess();for(const m of moves)g.make(m);postMessage({id,move:think(g,level,sans)})};
