import {catalog} from '../race/catalog.js';
import {readFile, writeFile, readdir, mkdir, copyFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const test = process.argv.includes('--test');
const out = process.argv.slice(2).find(a => !a.startsWith('--')) || (test ? 'builds/pages/test' : 'builds/pages');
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
const {outputFiles} = await build({
  entryPoints:['race/play.js'], bundle:true, splitting:true, format:'esm',
  target:'es2022', minify:true, legalComments:'inline', write:false, outdir:out,
  define:{__HD_MAPS__:'false',__ROUBAIX_TEST__:String(test),__RACE_MENU__:JSON.stringify(catalog())}
});
const modules=[];
for (const file of outputFiles) {
  const name=file.path.split('/').pop();
  await writeFile(file.path,file.contents);
  modules.push([name,digest(file.contents)]);
}
const menu = await readFile('pwa/menu.js','utf8');
const template = await readFile('index.html','utf8');
const license = await readFile('node_modules/three/LICENSE','utf8');
let html = template.slice(0,template.indexOf('<script type="importmap">'))
  .replace('</head>',`<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icon-192.png">
<link rel="apple-touch-icon" href="./icon-192.png">
<meta name="theme-color" content="#101b23">
</head>`)
  .replace('<!-- install -->','<output></output><button id="install" hidden>Install</button>')
  .replace('<!-- storage -->','<div id="appMenu"><label for="textures">Textures</label><button id="textures"></button></div>')
  + `<!-- ${license} --><script>
${menu}
const textureSetup=setupRoubaix(${JSON.stringify(pack)},${Math.ceil(bytes/1e6)}).catch(()=>null);
window.roubaixPack=async()=> (await textureSetup)?.();
</script><script type="module" src="./play.js"></script></body></html>`;
if (test) {
  html = html
    .replace('</title>',' · TEST</title>')
    .replace('<strong>ROUBAIX</strong>','<strong>ROUBAIX <span style="font:800 11px/1 Arial;letter-spacing:1.4px;vertical-align:middle;margin-left:6px;padding:3px 7px;border-radius:4px;background:#ffcb46;color:#101e29;font-style:normal">TEST</span></strong>');
}
await writeFile(dest('index.html'),html);
await writeFile(dest('.nojekyll'),'');
// Standalone graphics probe stays outside the game cache.
await copyFile('pwa/xbox-check.html',dest('xbox-check.html'));
const assets = [['index.html',digest(html)],...modules];
const manifest = JSON.parse(await readFile('pwa/manifest.webmanifest','utf8'));
if (test) {
  manifest.name = 'Roubaix Test · The Hell of the North';
  manifest.short_name = 'Roubaix Test';
}
const manifestText = JSON.stringify(manifest, null, 2) + '\n';
await writeFile(dest('manifest.webmanifest'), manifestText);
assets.push(['manifest.webmanifest', digest(manifestText)]);
for (const file of ['icon-192.png','icon-512.png']) {
  await copyFile('pwa/' + file,dest(file));
  assets.push([file,digest(await readFile(dest(file)))]);
}
const worker = await readFile('pwa/sw.js','utf8');
const revision = digest(JSON.stringify(assets)+worker);
await writeFile(dest('sw.js'),`const revision=${JSON.stringify(revision)}, assets=${JSON.stringify(assets)};\n${worker}`);
console.log('Roubaix PWA' + (test ? ' (TEST)' : ''),out,revision);
