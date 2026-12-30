"""Make a self-contained gallery from the offline build's fixed scene captures."""
import json,sys,base64
from pathlib import Path
src,target=map(Path,sys.argv[1:3])
items=[
 ('forest','Arenberg','The railway bridge and the long line of trees.'),
 ('arbre','Carrefour de l’Arbre','The restaurant sits on the right, just before the turn.'),
 ('roubaix','Roubaix','Brick terraces on the final approach to the sports park.'),
 ('oval','Vélodrome André-Pétrieux','The covered grandstand on the finishing straight.'),
 ('kware','Oude Kwaremont','The village church and café terraces.'),
 ('kop','Koppenberg','The sunken road narrows between grass banks.'),
 ('pater','Paterberg','Flemish lions above the spectator terraces.'),
 ('sea','Riviera di Ponente','The seafront walk opens up between the palms.'),
 ('flowers','Cipressa','Glasshouses and flower beds on the uphill side.'),
 ('summit','Poggio di Sanremo','Look for the village sign and telephone kiosk on the right.'),
 ('villas','Poggio descent','Terraced villas and balconies above the turns.'),
 ('roma','Via Roma','The shopfronts and balconies of the final straight.')]
data=[]
for i,(key,title,note) in enumerate(items):
 key+='30'
 meta=json.loads((src/(key+'.json')).read_text())
 assert not meta['error']
 img=base64.b64encode((src/(key+'.png')).read_bytes()).decode()
 data.append([title,note,round(meta['m']/1000,3),'data:image/png;base64,'+img])
target.write_text("""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Monuments · Roubaix v30</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;background:#0a1014;color:#fffdf6;font:16px/1.45 system-ui;max-width:1490px;padding:clamp(16px,3vw,48px)}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{margin-bottom:24px;padding-bottom:15px;border-bottom:1px solid #384047}
.brand{font-size:clamp(21px,2.4vw,36px);font-weight:950;letter-spacing:-.7px;font-style:italic;line-height:1}
.brand span{color:#ffdc49}
b,h2{font-size:12px;letter-spacing:1.55px;color:#ffdc49}
small,footer,p{color:#b4c3cb}main{display:grid;grid-template-columns:255px 1fr;gap:clamp(20px,3vw,48px)}
nav{display:flex;flex-direction:column;gap:3px}h2{font-size:11px;letter-spacing:1.3px;margin:19px 0 6px}
h2:first-child{margin-top:0}
button{color:#eef2f4;border:none;background:#151e25;padding:10px 12px;font:600 14px/1.25 system-ui;cursor:pointer;border-radius:4px;text-align:left}
button span{font:500 12px monospace;margin-right:12px;opacity:.72}
button:hover{background:#30404a}button:focus-visible{outline:2px solid white;outline-offset:1px}
button[aria-current=true]{color:#09121a;background:#ffda46}
img{display:block;width:100%;aspect-ratio:1.6;object-fit:contain;background:#05090c;border-radius:4px}
h1{font-size:clamp(23px,3vw,43px);margin:2px 0 4px;line-height:1.14;letter-spacing:-.7px}
p{margin:3px 0}.row{margin-top:15px}
#choose{color:#f3e7c2;font-size:14px;margin-top:8px}
.controls{display:flex;gap:6px;align-items:center}
.controls button{font-size:22px;text-align:center;padding:6px 15px}
footer{font-size:13px;margin:20px 0;border-top:1px solid #34434c;padding-top:13px}
@media(max-width:850px){main{grid-template-columns:1fr}section{grid-row:1}nav{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}h2{grid-column:1/-1;margin:7px 0}button{font-size:13px;padding:9px}header{margin-bottom:14px}.controls{margin-left:auto}}
</style></head>
<body><header><div class="brand">ROUBAIX <span>/ MONUMENTS</span></div><small>v30 &nbsp; · &nbsp; Twelve locations across three races</small></header>
<main><nav aria-label="Locations"></nav><section><img alt=""><div class="row"><div aria-live="polite"><b id="info"></b><h1></h1></div>
<div class="controls"><button id="prev" aria-label="Previous location">←</button><button id="next" aria-label="Next location">→</button></div></div>
<p id="note"></p><p id="choose"></p></section></main>
<footer>Use the arrow keys to explore. <span>Portable gameplay frames · Handheld preset · Fixed solo rider · HUD hidden</span></footer>
<script>const data="""+json.dumps(data)+""",q=s=>document.querySelector(s);let n=0;
const routes=['PARIS–ROUBAIX','TOUR OF FLANDERS','MILANO–SANREMO'];
const stages=['Arenberg challenge','Carrefour to Roubaix','Carrefour to Roubaix','Velodrome sprint','Flanders · final climbs','Flanders · Koppenberg','Flanders · final climbs','Milano–Sanremo · Tre Capi','Milano–Sanremo · Cipressa','Milano–Sanremo · Poggio','Milano–Sanremo · Poggio','Milano–Sanremo · Poggio'];
function select(i){
 n=(i+12)%12;const [name,note,km,picture]=data[n];
 q('img').src=picture;q('img').alt=name+' — '+note;
 q('h1').textContent=name;q('#note').textContent=note;
 q('#choose').textContent='Ride it in '+stages[n]+'.';
 q('#info').textContent=routes[n<4?0:n<7?1:2]+'   /   KM '+km.toFixed(3);
 document.querySelectorAll('nav button').forEach((el,j)=>el.setAttribute('aria-current',j===n));
}
data.forEach(([name],i)=>{
 const title=[0,4,7].indexOf(i);
 if(title>=0){const h=document.createElement('h2');h.textContent=routes[title];q('nav').append(h)}
 const a=document.createElement('button'),num=document.createElement('span');
 num.textContent=String(i+1).padStart(2,'0');a.append(num,name);a.onclick=()=>select(i);q('nav').append(a);
});
q('#next').onclick=()=>select(n+1);q('#prev').onclick=()=>select(n-1);
onkeydown=e=>{if(e.key==='ArrowRight')select(n+1);if(e.key==='ArrowLeft')select(n-1)};select(0)
</script></body></html>""")
