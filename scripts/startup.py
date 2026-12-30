"""Reproduce the first frame whose timestamp precedes the Start click."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_game import load_game
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1920,height=1080) if '--hd' in sys.argv else dict(width=960,height=600))
 p.set_default_timeout(1200000)
 errs=[]
 def log(e):
  errs.append(str(e));print(str(e)[:800],flush=True)
 p.on('pageerror',log)
 p.on('console',lambda msg:log(msg.text) if msg.type=='error' else None)
 p.add_init_script("""let frames=new Map(),seq=0;
 window.requestAnimationFrame=f=>{frames.set(++seq,f);return seq};
 window.cancelAnimationFrame=i=>frames.delete(i);
 window.advance=t=>{let list=[...frames.values()];frames.clear();
 for(const cb of list)try{cb(t)}catch(e){console.error(e.stack)}};
 """)
 if '--file' in sys.argv:
  p.context.set_offline(True)
  p.goto(Path(sys.argv[1]).resolve().as_uri())
 else:
  load_game(p,Path(sys.argv[1]).read_bytes())
 p.wait_for_function('document.querySelector("#note").textContent.includes("Steer")',polling=250)
 if '--luce' in sys.argv:
  assert p.input_value('#quality')=='extreme'
  assert 'v36' in p.title()
  assert 'Golden hour' in p.inner_text('#weather')
  print('Offline menu loaded',p.title(),p.input_value('#quality'),flush=True)
 if '--easy' in sys.argv:
  assert p.input_value('#difficulty')=='medium'
  p.select_option('#difficulty','easy')
 p.select_option('#mode','9')
 assert p.is_checked('#sound')
 print('Poggio, fresh profile, audio on',flush=True)
 p.evaluate("""()=>{let t=performance.now();document.querySelector('#start').click();advance(t-4)}""")
 print('First callback',p.inner_text('#distance'),flush=True)
 p.evaluate("advance(performance.now()+100)")
 print('Following frame',p.inner_text('#zone'),p.inner_text('#distance'),flush=True)
 if not errs:
  assert int(p.inner_text('#speed'))>0
  p.screenshot(path='/tmp/Poggio-easy.png' if '--easy' in sys.argv else '/tmp/Poggio-start.png')
  assert '3.7 km' in p.text_content('#zone') and '9.3 km' in p.text_content('#distance')
 if '--easy' in sys.argv:
  p.evaluate("document.querySelector('#pause').click()")
  assert 'Easy' in p.text_content('#tag')
  print('Paused',p.text_content('#tag'),flush=True)
 else:
  p.evaluate("""()=>{document.querySelector('#pause').click();document.querySelector('#restart').click();advance(performance.now()+80)}""")
  print('Restart',p.inner_text('#zone'),p.inner_text('#distance'),flush=True)
  assert '3.7 km' in p.inner_text('#zone')
 b.close()
 assert not errs,errs
