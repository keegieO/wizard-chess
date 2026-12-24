// Drives the page inside the app through its debugging port (test builds only).
import {execSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
const wait=s=>new Promise(r=>setTimeout(r,s*1000)),shot=n=>{try{writeFileSync(`shots/${n}.png`,execSync('adb exec-out screencap -p',{maxBuffer:4e7,timeout:40e3}))}catch{console.log('no picture',n)}},key=k=>execSync('adb shell input keyevent '+k);
let t;for(let i=0;i<20&&!t;i++){try{t=(await (await fetch('http://127.0.0.1:9222/json')).json())[0]}catch{}if(!t)await wait(3)}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const w=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);w.get(m.id)?.(m.result);w.delete(m.id)};
const js=x=>new Promise(r=>{setTimeout(()=>r('no answer'),45e3);w.set(++n,m=>r(m?.result?.value??m?.exceptionDetails?.text));ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression:x,returnByValue:true,awaitPromise:true}}))});
let ok=false;for(let i=0;i<60&&ok!==true;i++){ok=await js('!!self.wizardChess&&!document.querySelector("#opts").hidden');if(ok!==true)await wait(4)}
console.log('game loaded:',ok,'|',await js('navigator.userAgent'));if(ok!==true)process.exit(1);
console.log('web app parts:',await js('JSON.stringify({bridge:typeof WizardApp,size:[innerWidth,innerHeight],vibrate:!!navigator.vibrate})'));shot('2-castle');
await js(`document.querySelector('[data-go=hall]').click()`);await wait(1);await js(`document.querySelector('#kind-plain').click();document.querySelector('#startB').click()`);await wait(25);shot('3-game');
await js(`wizardChess.play('e4');0`);let mv='';for(let i=0;i<25;i++){await wait(4);mv=await js(`document.querySelector('#moves').innerText.replace(/\\n/g,' ')`);if((mv.match(/[a-h][1-8]/g)||[]).length>1)break}
console.log('moves:',mv);const played=(mv.match(/[a-h][1-8]/g)||[]).length>1;
await js('self.backs=[];const f=wizardBack;self.wizardBack=()=>{const r=f();backs.push(r);return r};0');console.log('in front:',execSync('adb shell dumpsys window | grep -m1 mCurrentFocus').toString().trim());key(4);let menu=false;for(let i=0;i<10&&menu!==true;i++){await wait(3);menu=await js('!document.querySelector("#menu").hidden')}
console.log('back presses the page saw:',await js('JSON.stringify([backs,document.hidden,document.querySelector("#menu").hidden,document.querySelector("#over").hidden,document.querySelector("#say").innerText])'));console.log('back opens the menu:',menu);shot('4-back');
console.log('RESULT',played&&menu===true?'passed':'failed');
// Turning the phone comes last and doesn't decide the result: without a graphics chip the virtual phone itself sometimes freezes here.
setTimeout(()=>{console.log('sideways: the virtual phone froze');process.exit(played&&menu===true?0:1)},90e3);
try{execSync('adb shell settings put system accelerometer_rotation 0 && adb shell settings put system user_rotation 1',{timeout:20e3});await wait(15);console.log('sideways:',await js('innerWidth+"x"+innerHeight'));shot('5-sideways')}catch{console.log('sideways: could not turn')}
process.exit(played&&menu===true?0:1);
