"""Fast UI and Web Audio checks. Suppress draw submission only in this test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=800),offline=True)
 p.set_default_timeout(900000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
 p.add_init_script('''
 for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])
  WebGL2RenderingContext.prototype[k]=()=>{};
 const pending=new Map();let seq=0;
 window.requestAnimationFrame=f=>{pending.set(++seq,f);return seq};
 window.cancelAnimationFrame=i=>pending.delete(i);
 window.advance=t=>{const tasks=[...pending.values()];pending.clear();for(const f of tasks)f(t)};
 ''')
 from local_game import load_game
 load_game(p,Path(sys.argv[1]).read_bytes())
 p.wait_for_function('document.querySelector("#note").textContent.includes("Steer")',polling=250)
 assert p.input_value('#quality')=='extreme'
 assert 'v35' in p.title()
 assert p.input_value('#difficulty')=='medium'
 assert '40 sprint points' in p.inner_text('#balance')
 assert p.locator('#start').bounding_box()['y']<740
 p.select_option('#difficulty','easy')
 assert '45 sprint points' in p.inner_text('#balance')
 p.select_option('#language','da')
 assert 'Sværhedsgrad' in p.text_content('label[for=difficulty]')
 assert '45 sprintpoint' in p.inner_text('#balance')
 assert 'Den gyldne time' in p.inner_text('#weather')
 assert 'Morgen til solnedgang' in p.inner_text('#weather')
 assert 'Desktop Ekstrem' in p.inner_text('#quality')
 p.select_option('#quality','ultra')
 p.select_option('#weather','day')
 p.select_option('#mode','9')
 assert p.is_checked('#sound')
 for quality,lang,weather,label in [('ultra','da','day','Morgen til solnedgang'),('extreme','en','dusk','Golden hour')]:
  p.select_option('#language',lang)
  level='easy' if lang=='da' else 'medium'
  p.select_option('#difficulty',level)
  if p.input_value('#quality')!=quality:p.select_option('#quality',quality)
  if p.input_value('#weather')!=weather:p.select_option('#weather',weather)
  p.evaluate("""()=>{let t=performance.now();document.querySelector('#start').click();advance(t-4)}""")
  p.evaluate('advance(performance.now()+100)')
  assert label in p.text_content('#distance')
  assert int(p.inner_text('#speed'))>0
  print(quality,p.text_content('#distance'),flush=True)
  p.evaluate("document.querySelector('#pause').click()")
  assert ('Let' if level=='easy' else 'Medium') in p.text_content('#tag')
  assert p.evaluate("JSON.parse(localStorage.getItem('poggio-2024-v1')).difficulty")==level
  p.evaluate("document.querySelector('#help').click()")
  guide=p.inner_text('#gelGuide')
  assert ('55% blå' in guide.replace(' %','%') and '45 sprintpoint' in guide) if level=='easy' else ('60% blue' in guide and '40 sprint points' in guide)
  p.evaluate("document.querySelector('#backHelp').click();document.querySelector('#quit').click()")
  assert p.is_visible('#menu')
 # The saved difficulty wins over the menu setting. A pre-v26 save has
 # no difficulty field and must be restored with the original Medium rules.
 for saved,expected in [('easy','easy'),(None,'medium')]:
  p.evaluate('''value=>{
   const k='poggio-2024-v1',s=JSON.parse(localStorage.getItem(k));
   if(value)s.difficulty=value;else delete s.difficulty;
   localStorage.setItem(k,JSON.stringify(s));
   document.querySelector('#difficulty').value=value?'medium':'easy';
   document.querySelector('#continue').click();
   document.querySelector('#pause').click();
  }''',saved)
  assert p.input_value('#difficulty')==expected
  assert p.evaluate("JSON.parse(localStorage.getItem('poggio-2024-v1')).difficulty")==expected
  p.evaluate("document.querySelector('#quit').click()")
 print('Difficulty, languages, manual, pause and save migration passed',flush=True)
 assert not errors,errors
 b.close()
