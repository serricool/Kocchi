import * as k from '../kit.mjs';
const t=Date.now(); k.shot('home');
await k.session(); console.log('session', Date.now()-t);
k.shot('home2'); await k.source('home');
k.sim('openurl','http://localhost:8123/Kocchi/'); await k.sleep(8000);
k.shot('safari'); await k.source('safari');
try { console.log(await k.js('return [navigator.standalone, innerWidth, innerHeight, screen.height, navigator.userAgent, document.body.innerText.slice(0,300), typeof DeviceOrientationEvent.requestPermission]')); } catch(e) { console.log(String(e)); }
