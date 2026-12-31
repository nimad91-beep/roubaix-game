// Verify scan resolution and exact embedded data in the two deliverables.
import cyclists from '../race/maps/cyclists.js';
import spectators from '../race/maps/spectators.js';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const pack=variant=>readFileSync('builds/Roubaix-43-'+variant+'.html','utf8');
const desktop=pack('Desktop'),portable=pack('Portable');
for(const html of [desktop,portable]){
 assert(html.includes(cyclists)&&html.includes(spectators), "Missing v35 portrait atlas");
 assert(!html.includes('__WEBP_')&&!html.includes('__HD_MAPS__'));
 assert(!/<script[^>]+(?:src=|importmap)/i.test(html));
 assert(html.includes('Desktop Ultra')&&html.includes('Handheld + shadows'));
}
let normals=0,colours=0;
for(const name of readdirSync('race/desktop').filter(f=>f.endsWith('.webp'))){
 const path='race/desktop/'+name;
 const extra=/^(wildwood|herbs|trail)/.test(name);
 const normal=name.endsWith('N.webp');
 const size=execFileSync('identify',['-ping','-format','%wx%h',path],{encoding:'utf8'});
 assert.equal(size,name==='herbs.webp'?'1254x1254':extra?(normal?'1024x1024':'2048x2048'):normal?'2048x2048':'4096x4096',name);
 const data=readFileSync(path).toString('base64');
 assert(desktop.includes(data)&&!portable.includes(data),name);
 if(!extra){normal?normals++:colours++}
}
assert(Buffer.byteLength(desktop)<250*1024*1024);
assert.deepEqual([colours,normals],[11,11]);
console.log({colours,normals,desktop:Buffer.byteLength(desktop),portable:Buffer.byteLength(portable)});
