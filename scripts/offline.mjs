// From the repository root, run npm install --no-save esbuild three@0.160.0
// then node scripts/offline.mjs to create a self-contained game.
import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
const [html,license]=await Promise.all(['index.html','node_modules/three/LICENSE'].map(f=>readFile(f,'utf8')));
const {outputFiles}=await build({
 entryPoints:['race/play.js'], bundle:true, format:'esm', target:'es2022',
 minify:true, legalComments:'inline', write:false, outfile:'game.js'
});
const script=outputFiles[0].text.replaceAll('</script','<\\/script');
const start=html.indexOf('<script type="importmap">');
if(start<0)throw new Error('Expected the module imports in index.html');
await writeFile(process.argv[2]||'builds/Roubaix-20-preview.html',html.slice(0,start)+'<script type="module">/*'+license+'*/\n'+script+'</script></body></html>');
