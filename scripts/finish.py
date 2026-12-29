"""Resume the unmodified standalone game from a short finish fixture."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=800),offline=True)
 p.set_default_timeout(240000)
 errors=[]
 def error(e):
  errors.append(str(e));print(str(e)[:350],flush=True)
 p.on('pageerror',error)
 p.on('console',lambda m:error(m.text) if m.type=='error' else None)
 fixture="""let q=new Map(),seq=0,now;
 window.requestAnimationFrame=f=>{q.set(++seq,f);return seq};
 window.cancelAnimationFrame=id=>q.delete(id);
 window.step=()=>{
 let callbacks=[...q.values()];q.clear();now=Math.max(now||0,performance.now())+250;
 callbacks.forEach(f=>f(now))};
 const Real=AudioContext;
 window.AudioContext=class extends Real{
 constructor(){super();window.ac=this;window.level=this.createAnalyser()}
 createDynamicsCompressor(){let c=super.createDynamicsCompressor();c.connect(level);return c}
 };
 localStorage.setItem('pave-full-2024-v1',JSON.stringify({runIn:true,mode:'5',weather:'sun',time:18300,bib:21,assist:true,
 setup:{width:36,pressure:3,failures:true},pack:[21,1,31,81].map((bib,i)=>({bib,x:259694-i*2.7,lane:i*.65,v:14,energy:78,kickLeft:88,gels:2,ready:0}))}));"""
 capi='--capi' in sys.argv
 italy='--poggio' in sys.argv or capi
 if italy:
  for a,bib in [('pave-full','poggio'),("mode:'5'","mode:'9'"),('18300','738'),('bib:21','bib:111'),('[21,1,31,81]','[111,1,161,91]'),('259694','287994')]:
   fixture=fixture.replace(a,bib)
 if capi:
  fixture=fixture.replace('poggio-2024','capi-2024').replace("mode:'9'","mode:'11'").replace('time:738','time:4285')
 p.add_init_script(fixture)
 p.route('http://localhost/game',lambda r:r.fulfill(body=Path(sys.argv[1]).read_bytes(),content_type='text/html'))
 p.goto('http://localhost/game')
 p.wait_for_function("document.querySelector('#mode').options.length>=10",polling=250)
 if italy:
  if capi: assert p.locator('#continue').is_hidden()
  p.evaluate("value=>{mode.value=value;mode.dispatchEvent(new Event('change'))}",'11' if capi else '9')
 if not italy:
  p.wait_for_function("document.querySelector('#mode').options.length>5",polling=250)
  p.evaluate("mode.value='5';mode.dispatchEvent(new Event('change'))")
 p.wait_for_function('!document.querySelector("#continue").hidden',polling=250)
 if '--quick' not in sys.argv:p.screenshot(path='/tmp/menu22.png')
 assert not p.is_checked('#failures')
 p.evaluate("quality.value='deck'")
 p.locator('#continue').click(force=True)
 p.evaluate("step()")
 assert p.is_checked('#failures') and p.input_value('#tyres')=='36 mm'
 print('Resume',p.inner_text('#news'),p.evaluate('ac.state'),flush=True)
 p.wait_for_function("()=>{let a=new Uint8Array(level.frequencyBinCount);level.getByteFrequencyData(a);return Math.max(...a)>10}",polling=300,timeout=30000)
 p.evaluate('step()')
 assert p.is_visible('#summary') and p.locator('#podium strong').count()==3
 print('Podium',p.inner_text('#podium'),flush=True)
 if '--quick' not in sys.argv:p.screenshot(path='/tmp/podium22.png',animations='disabled')
 p.evaluate("document.getElementById('replay').click();step()")
 assert p.is_visible('#playback')
 if '--quick' not in sys.argv:p.screenshot(path='/tmp/replay22.png')
 p.evaluate('step();step();step();step()')
 if '--quick' not in sys.argv:p.screenshot(path='/tmp/replay-line22.png')
 p.keyboard.press('Escape')
 assert p.is_visible('#summary') and not p.is_visible('#playback')
 assert not errors,errors
 print('Audio, replay and return to results passed')
 b.close()
