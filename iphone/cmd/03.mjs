import * as k from '../kit.mjs'; import { execFileSync } from 'node:child_process';
let t = Date.now(); const lap = n => { console.log(n, Date.now() - t); t = Date.now(); };
execFileSync('xcrun', ['simctl', 'bootstatus', k.UDID, '-b']); lap('boot');
k.sim('status_bar', 'override', '--time', '9:41'); k.sim('location', 'set', '48.8566,2.3522');
await k.session(); lap('session'); k.shot('home');
k.sim('openurl', 'http://localhost:8123/Kocchi/'); lap('open'); await k.sleep(9000); k.shot('safari'); lap('shot');
await k.source('safari'); lap('source');
console.log(JSON.stringify(await k.js('return [navigator.standalone, innerWidth, innerHeight, screen.height, navigator.userAgent, document.body.innerText.slice(0,300), typeof DeviceOrientationEvent.requestPermission]')));
