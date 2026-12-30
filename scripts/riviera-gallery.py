"""Pack full-size matched screenshots, with no external image requests."""
import base64,json,sys
from pathlib import Path
old,new,out=map(Path,sys.argv[1:4])
lighting='--lighting' in sys.argv[4:]
tifosi='--tifosi' in sys.argv[4:]
luce='--luce' in sys.argv[4:]
def photo(folder,key):
 meta=json.loads((folder/(key+'.json')).read_text())
 assert not meta['error']
 return dict(src='data:image/png;base64,'+base64.b64encode((folder/(key+'.png')).read_bytes()).decode(),info=meta)
rows=[]
for key,title,caption in ([
 ('dawn26','Arenberg at dawn','Look through the gap below the bridge and at the edge of the shadows beside the wheels.'),
 ('sunset','Poggio after rain','Watch the wet road catch the low sun and compare the detail in the highlights.'),
 ('rain24','Cipressa in heavy rain','Check the wheel spray and the reflections in the wet asphalt.'),
 ('convoy25','Capo Cervo','Compare the distant headland with the shadows close to the bike.')
] if lighting else [
 ('fans25','Arenberg','The break passes the front rows. Look for the moving flags and smoke above the barriers.'),
 ('drive25','Poggio','Out of the saddle. Compare the jersey, shoe and chain path through the rear derailleur.'),
 ('convoy25','Capo Cervo','The lead camera crew follows the coast.'),
 ('rear25','Team convoy','The television camera looks back towards the support cars.')
] if tifosi else [
 ('sunset','Poggio descent','Sun after rain · Follow the road reflections around the bend and look at the depth of the windows.'),
 ('rain24','Cipressa','Heavy rain · Compare the wheel tracks, patches of water and reflected buildings.'),
 ('marina','Capo Cervo','Sunny and dry · Look for the changes in foliage, water and the rocky edge beyond the barrier.')
] if luce else [
 ('orchard','Cipressa','Olive trees, roadside herbs and gravel at the foot of the climb'),
 ('marina','Capo Cervo','Stone pines above the rock cut and a view across the Ligurian Sea'),
 ('summitHD','Poggio','The crowd on the approach to the summit'),
 ('forestHD','Arenberg','Spectators and woodland in heavy rain')]):
 before,after=photo(old,key),photo(new,key)
 assert all(before['info'][k]==after['info'][k] for k in ['m','x','camera','riders','t','v','w','h','width','height'])
 if tifosi or lighting:
  assert before['info']['extreme'] and after['info']['extreme']
  assert (after['info']['width'],after['info']['height'])==(1280,800)
 if luce:
  assert after['info']['extreme'] and not before['info'].get('extreme')
  assert (after['info']['width'],after['info']['height'])==(1920,1080)
 rows.append(dict(title=title,caption=caption,after=after,before=before))
page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Roubaix · Riviera comparison</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:18px 3vw;background:#08191f;color:#f8f6ea;font:16px/1.45 system-ui;max-width:1800px}header{font-weight:bold;letter-spacing:2px;color:#91dfce;border-top:3px solid;border-image:linear-gradient(to right,#169777 33%,#f8f6ea 33% 66%,#e45953 66%) 1;padding-top:12px}
nav,section,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}
button{border:1px solid #416270;color:inherit;background:#17313d;border-radius:6px;padding:8px 13px;font:inherit;cursor:pointer}button[aria-pressed=true]{background:#ffde60;color:#13212c;border-color:#ffde60;font-weight:bold}
h1{font-size:clamp(22px,3vw,32px);margin:0 auto 0 0}main{max-width:calc(132vh);margin:auto}p,small,footer{color:#c3d6dc}figure{position:relative;aspect-ratio:16/9;width:100%;margin:0;touch-action:pan-y;cursor:ew-resize;background:#122831}
img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#after{clip-path:inset(0 0 0 var(--split))}#bar{position:absolute;inset:0 auto 0 var(--split);width:2px;background:#ffe056}
input{flex:1;accent-color:#ffe056}
</style><main><header>ROUBAIX　 /　 RIVIERA　 /　 23.1</header><nav></nav>
<section><h1></h1><button id="old">v23 HD</button><button id="split">Split view</button><button id="now">v23.1</button></section>
<figure><img id="before" alt=""><img id="after" alt=""><i id="bar"></i></figure>
<footer>v23 HD<input type="range" min="0" max="100" step="0.1" value="0" aria-label="Comparison divider">v23.1</footer>
<p></p><small>Drag the divider or use the arrow keys to switch builds. Each pair uses the same riders, position, weather, camera and race clock at 1920 × 1080 on Desktop Ultra. Captured in software WebGL with the HUD hidden.</small></main>
<script>
const data=DATA,el=s=>document.querySelector(s),field=el('figure'),slider=el('input')
function split(v){
 slider.value=v;v=+slider.value
 field.style.setProperty('--split',v+'%')
 el('#bar').hidden=v===0||v===100
 for(const [id,pressed] of [['old',v===100],['now',v===0],['split',v>0&&v<100]])el('#'+id).setAttribute('aria-pressed',pressed)
}
function scene(i){
 const item=data[i]
 el('h1').textContent=item.title+'  /  km '+(item.after.info.m/1000).toFixed(3)
 el('p').textContent=item.caption
 for(const key of ['before','after']){
  const img=el('#'+key)
  img.alt=item.title+' '+(key==='before'?'v23 HD':'v23.1')
  img.src=item[key].src
 }
 Array.from(el('nav').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
data.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v.title;b.onclick=()=>scene(i);el('nav').append(b)})
slider.oninput=()=>split(slider.value)
el('#old').onclick=()=>split(100);el('#now').onclick=()=>split(0);el('#split').onclick=()=>split(50)
function drag(e){const r=field.getBoundingClientRect();split(100*(e.clientX-r.left)/r.width)}
field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);drag(e)}
field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))drag(e)}
window.onkeydown=e=>{if(e.target!==slider&&['ArrowLeft','ArrowRight'].includes(e.key))split(e.key==='ArrowLeft'?100:0)}
scene(0);split(0)
</script></html>"""
if luce:
 page=page.replace('Riviera comparison','Luce comparison').replace('RIVIERA　 /　 23.1','LUCE　 /　 24')
 page=page.replace('v23.1','v24 Extreme').replace('v23 HD','v23.1 Ultra')
 page=page.replace(' on Desktop Ultra.', '.').replace('scene(0);split(0)','scene(0);split(50)')
if tifosi:
 page=page.replace('Riviera comparison','Tifosi comparison').replace('RIVIERA　 /　 23.1','TIFOSI　 /　 25')
 page=page.replace('v23.1','v25').replace('v23 HD','v24').replace('aspect-ratio:16/9','aspect-ratio:16/10')
 page=page.replace('1920 × 1080 on Desktop Ultra','1280 × 800 on Desktop Extreme')
if lighting:
 page=page.replace('Riviera comparison','Chiaroscuro comparison').replace('RIVIERA　 /　 23.1','CHIAROSCURO　 /　 26')
 page=page.replace('v23.1','v26').replace('v23 HD','v25').replace('aspect-ratio:16/9','aspect-ratio:16/10')
 page=page.replace('1920 × 1080 on Desktop Ultra','1280 × 800 on Desktop Extreme').replace('scene(0);split(0)','scene(0);split(50)')
out.write_text(page.replace('DATA',json.dumps(rows)))
