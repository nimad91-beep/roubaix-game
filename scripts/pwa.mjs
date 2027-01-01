import {catalog} from '../race/catalog.js';
import {readFile, writeFile, readdir, mkdir, copyFile} from 'node:fs/promises';
import {build} from 'esbuild';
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
const {outputFiles} = await build({
  entryPoints:['race/play.js'], bundle:true, splitting:true, format:'esm',
  target:'es2022', minify:true, legalComments:'inline', write:false, outdir:out,
  define:{__HD_MAPS__:'false',__RACE_MENU__:JSON.stringify(catalog())}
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
const html = template.slice(0,template.indexOf('<script type="importmap">'))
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
await writeFile(dest('index.html'),html);
await writeFile(dest('.nojekyll'),'');
// Standalone graphics probe stays outside the game cache.
await copyFile('pwa/xbox-check.html',dest('xbox-check.html'));
const assets = [['index.html',digest(html)],...modules];
for (const file of ['manifest.webmanifest','icon-192.png','icon-512.png']) {
  await copyFile('pwa/' + file,dest(file));
  assets.push([file,digest(await readFile(dest(file)))]);
}
const worker = await readFile('pwa/sw.js','utf8');
const revision = digest(JSON.stringify(assets)+worker);
await writeFile(dest('sw.js'),`const revision=${JSON.stringify(revision)}, assets=${JSON.stringify(assets)};\n${worker}`);
console.log('Roubaix PWA',out,revision);
