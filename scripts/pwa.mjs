import {readFile, writeFile, readdir, mkdir, copyFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const out = process.argv[2] || 'builds/pages';
const dest = name => join(out,name);
const digest = data => 'sha256-' + createHash('sha256').update(data).digest('base64');
await mkdir(dest('desktop'), {recursive:true});
const pack = [];
let bytes = 0;
for (const file of (await readdir('race/desktop')).sort()) {
  if (!file.endsWith('.webp')) continue;
  const data = await readFile('race/desktop/' + file);
  pack.push([file.slice(0,-5),digest(data)]);
  bytes += data.length;
  await writeFile(dest('desktop/' + file),data);
}
if (pack.length !== 27) throw Error('Expected all 27 HD textures');
execFileSync(process.execPath,['scripts/offline.mjs','--portable','--pwa',dest('index.html')]);
const menu = await readFile('pwa/menu.js','utf8');
const html = (await readFile(dest('index.html'),'utf8'))
  .replace('</head>',`<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icon-192.png">
<link rel="apple-touch-icon" href="./icon-192.png">
<meta name="theme-color" content="#101b23">
<style>
#appMenu{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid #ffffff38;padding-top:10px}
#appMenu output{margin-right:auto;font-size:13px;font-weight:bold;color:#ffdc48}
#appMenu button{font-size:13px;padding:9px 10px;border:1px solid #ffffff38}
</style></head>`)
  .replace('</main>',`<div id="appMenu"><output></output><button id="textures"></button><button id="install" hidden></button></div></main>`)
  .replace('<script type="module">',()=>`<script>
${menu}
window.roubaixPack=setupRoubaix(${JSON.stringify(pack)},${Math.ceil(bytes/1e6)}).catch(()=>null);
</script><script type="module">`);
if (!html.includes('window.roubaixPack=setupRoubaix')) throw Error('Missing menu script');
await writeFile(dest('index.html'),html);
await writeFile(dest('.nojekyll'),'');
const assets = [['index.html',digest(html)]];
for (const file of ['manifest.webmanifest','icon-192.png','icon-512.png']) {
  await copyFile('pwa/' + file,dest(file));
  assets.push([file,digest(await readFile(dest(file)))]);
}
const worker = await readFile('pwa/sw.js','utf8');
const revision = digest(JSON.stringify(assets)+worker);
await writeFile(dest('sw.js'),`const revision=${JSON.stringify(revision)}, assets=${JSON.stringify(assets)};\n${worker}`);
console.log('Roubaix PWA',out,revision);
