"""Use the packaged UI with a controlled finish and no 3D draw."""
import sys,re
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_game import load_game

html=Path(sys.argv[1]).read_bytes()
hook=rb'[\w$]+\(document.querySelector\("canvas"\),[\w$]+\([\w$]+\("names"\)\)\)'
tail,count=re.subn(hook,b'((r,v)=>{window.testRace=r})',html[-2000:])
assert count==1
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport=dict(width=1280,height=800))
 p.set_default_timeout(180000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 load_game(p,html[:-2000]+tail)
 for language in ['en','da']:
  p.select_option('#language',language)
  p.select_option('#mode','9')
  p.click('#start')
  p.wait_for_function("document.getElementById('zone').textContent.length>0")
  for w,h in [(1280,800),(960,600),(740,390),(375,720)]:
   p.set_viewport_size(dict(width=w,height=h))
   road=p.locator('#road').bounding_box()
   metrics=p.locator('#metrics').bounding_box()
   pads=p.locator('#pads').bounding_box()
   assert road['x']+road['width']<w*.5,(w,h,road)
   assert metrics['y']+metrics['height']<pads['y'],(w,h,metrics,pads)
   if language=='en':p.screenshot(path=str(out/f'hud{w}.png'))
  p.set_viewport_size(dict(width=1280,height=800))
  winners=p.evaluate("""()=>{
    const r=window.testRace;
    r.results=[r.player,...r.pack.filter(x=>x!==r.player).slice(0,2)];
    r.results.forEach((rider,i)=>rider.done=635+i*1.25);
    r.place=1;
    document.getElementById('pause').click();
    return r.results.map(rider=>rider.name);
  }""")
  assert p.locator('#podium strong').all_text_contents()==winners
  assert p.locator('#podium .cup').count()==1
  assert p.locator('#podium .portrait').count()==3
  p.wait_for_timeout(2950)
  first,second,third=p.locator('#podium div').all()
  a,bx,c=[el.bounding_box() for el in [first,second,third]]
  assert bx['x']<a['x']<c['x'] and a['y']<bx['y']<c['y'],(a,bx,c)
  p.screenshot(path=str(out/f'podium-{language}.png'))
  p.click('#quit')
  print(language,winners,flush=True)
 assert not errors,errors
 b.close()
