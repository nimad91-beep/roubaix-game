// Run from the repository root with esbuild and three@0.160.0 installed.
// Pass --portable for the email companion. Both builds run entirely offline.
import {build} from 'esbuild';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {basename,dirname} from 'node:path';
const portable=process.argv.includes('--portable'),variant=portable?'Portable':'Desktop';
const pages=process.argv.includes('--pages');
if(pages&&(portable||!process.argv.slice(2).some(a=>!a.startsWith('--'))))throw Error('Use --pages with a dedicated output path');
const destination=process.argv.slice(2).find(a=>!a.startsWith('--'))||'builds/Roubaix-36-'+variant+'.html';
const [html,license]=await Promise.all(['index.html','node_modules/three/LICENSE'].map(f=>readFile(f,'utf8')));
const folder='race/desktop/';
const assets=new Set((await readdir(folder)).filter(f=>f.endsWith('.webp')).map(f=>basename(f,'.webp')));
if(!portable&&assets.size!==27)throw Error('Missing desktop maps. See HD.md');
const packs={name:'desktop',setup(b){
 // Insert large encoded files after minification. This also keeps the
 // compact version of each replaced scan out of the desktop output.
 b.onLoad({filter:/[/]maps[/]\w+\.js$/},async({path})=>{
  const id=basename(path,'.js');
  if(assets.has(id))return {contents:'export default "__WEBP_'+id+'__"'};
  if(id==='surfaces'){
   const js=await readFile(path,'utf8');
   return {contents:js.replace(/export const (\w+)=[^;]*;base64,[^;]*;/g,(all,k)=>assets.has(k)?'export const '+k+'="__WEBP_'+k+'__";':all)};
  }
 });
}};
const pwa=process.argv.includes('--pwa');
if(pwa&&!portable)throw Error('Use scripts/pwa.mjs');
const webMaps={name:'optional-hd',setup(b){
 b.onLoad({filter:/[/]race[/]art\.js$/},async({path})=>{
  const js=await readFile(path,'utf8');
  const contents=js.replace(/export const desktopMaps=.*?;/,
   'const pack=await window.roubaixPack; export const desktopMaps=!!pack; if(pack)Object.assign(source,pack);');
  if(contents===js)throw Error('Missing HD texture hook');
  return {contents};
 });
}};
const {outputFiles}=await build({
 entryPoints:['race/play.js'], bundle:true,format:'esm',target:'es2022',
 define:{__HD_MAPS__:String(!portable)},minify:true,legalComments:'inline',write:false,outfile:'game.js',plugins:pwa?[webMaps]:portable?[]:[packs]
});
const script=outputFiles[0].text.replaceAll('</script','<\\/script');
const start=html.indexOf('<script type="importmap">');
if(start<0)throw new Error('Expected the module imports in index.html');
const seen=new Set(),parts=[html.slice(0,start)+'<script type="module">/*'+license+'*/\n'];
let pos=0;
for(const m of script.matchAll(/__WEBP_(\w+)__/g)){
 const id=m[1];if(!assets.has(id))throw Error(id);
 seen.add(id);
 parts.push(script.slice(pos,m.index),pages?'./desktop/'+id+'.webp':'data:image/webp;base64,'+(await readFile(folder+id+'.webp')).toString('base64'));
 pos=m.index+m[0].length;
}
if(!portable&&seen.size!==assets.size)throw Error('Unused maps '+[...assets].filter(a=>!seen.has(a)));
parts.push(script.slice(pos),'</script></body></html>');
await mkdir(dirname(destination),{recursive:true});
await writeFile(destination,parts.join(''));
