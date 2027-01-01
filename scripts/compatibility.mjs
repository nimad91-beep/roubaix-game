import assert from 'node:assert/strict';
import {xboxMode,compatibilityScale} from '../race/compatibility.js';

const edge={userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/133.0 Edg/133.0',platform:'Win32'};
assert.equal(xboxMode(edge,''),false);
assert.equal(xboxMode({userAgent:'Mozilla/5.0 (X11; Linux x86_64; Steam Deck)'},''),false);
assert.equal(xboxMode({...edge,userAgent:edge.userAgent.replace('x64','x64; Xbox; Xbox One')},''),true);
assert.equal(xboxMode({...edge,platform:'XBOX'},''),true);
assert.equal(xboxMode({...edge,userAgentData:{platform:'Xbox'}},''),true);
assert.equal(xboxMode(edge,'?foo=1&compat=1'),true);
assert.equal(xboxMode(edge,'?compat=0'),false);
assert.equal(xboxMode(edge,'?canvas=1'),true);

for(const [width,height,resolution,w,h] of [
 [3840,2160,2160,1280,720],
 [1920,1080,0,1280,720],
 [2560,1080,720,1280,540],
 [1280,800,0,1152,720],
 [1080,1920,0,405,720],
 [1920,1080,540,960,540],
 [640,360,0,640,360],
]){
 const ratio=compatibilityScale(width,height,resolution);
 assert.deepEqual([Math.floor(width*ratio),Math.floor(height*ratio)],[w,h]);
}
console.log('Xbox UA, platform, manual fallback and render dimensions passed');
