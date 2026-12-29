"""Run the offline file, stepping animation frames for repeatable control tests."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 desktop='--desktop' in sys.argv
 p=b.new_page(viewport=dict(width=1920,height=1080) if desktop else dict(width=1280,height=800),offline=True)
 p.set_default_timeout(240000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.add_init_script("""let q=new Map(),seq=0,now;
 window.requestAnimationFrame=f=>{q.set(++seq,f);return seq};
 window.cancelAnimationFrame=id=>q.delete(id);
 let pad={index:0,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0]};
 navigator.getGamepads=()=>[pad];
 window.step=(...pressed)=>{
 pad.buttons.forEach((b,i)=>b.pressed=pressed.includes(i));
 let callbacks=[...q.values()];q.clear();now=Math.max(now||0,performance.now())+250;
 callbacks.forEach(f=>f(now))};
 """)
 from local_game import load_game
 load_game(p,Path(sys.argv[1]).read_bytes())
 p.wait_for_function('document.querySelector("#note").textContent.includes("Steer")',polling=250)
 run=p.evaluate
 if p.input_value('#mode')=='10':
  assert p.locator('#mode option').count()==12
  for i,km in [('11','54.5'),('9','9.3'),('10','27.3')]:
   run("i=>{mode.value=i;mode.dispatchEvent(new Event('change'))}",i)
   assert km in p.text_content('#routeName')
  print('All three Sanremo distances available')
 if desktop:
  assert p.input_value('#quality')=='ultra'
  assert run("Array.from(quality.options,o=>o.value)") == ['ultra','full','plus','deck']
  print('Desktop Ultra default, both Handheld settings available')
 else:run("quality.value='deck'")
 run("""()=>{document.querySelector('#start').click();step(0,3,14,10)}""")
 p.screenshot(path='/tmp/DesktopHUD.png' if desktop else '/tmp/HUD.png')
 if desktop:
  assert run("""()=>{let c=document.querySelector('canvas');return [c.width,c.height,c.getContext('webgl2').getError()]}""")==[1920,1080,0]
 if p.input_value('#mode')=='10':
  assert '5.6 km' in p.inner_text('#zone') and '234 m' in p.inner_text('#sectorLeft')
  assert '27.3 km' in p.text_content('#distance')
 if p.input_value('#mode')=='9':
  assert '3.7 km' in p.inner_text('#zone') and '136 m' in p.inner_text('#sectorLeft')
  assert p.inner_text('#hint').startswith(('Left','Right'))
 print('HUD',p.inner_text('#reserve'),errors,flush=True)
 assert p.inner_text('#reserve')!='100%'
 if p.locator('#command').count():
  assert p.inner_text('#command')=='Lead out' and p.inner_text('#mate')
  assert run("document.querySelector('#metrics').getBoundingClientRect().bottom<600")
  print('L3 plus pedal, steering and sprint passed',flush=True)
 if desktop:
  assert not errors,errors
  print('1920 × 1080 race start passed')
  b.close()
  sys.exit()
 run("step(11);step(9)")
 assert p.inner_text('#stock')=='2'
 p.screenshot(path='/tmp/Pause.png')
 run("step();step(13);step();step(0)")
 assert run("!manual.hidden")
 p.screenshot(path='/tmp/Help.png')
 run("step();step(1)")
 assert run("manual.hidden&&!overlay.hidden")
 run("""()=>{language.value='da';language.dispatchEvent(new Event('change'));document.querySelector('#start').click();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));step(4,7,15);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'}));step();step(9);help.click()}""")
 assert p.inner_text('#stock')=='2'
 assert 'Sådan' in p.inner_text('#manual')
 if p.locator('#command').count():
  assert p.text_content('#command')=='Træk op'
  assert run("manual.scrollHeight<=manual.clientHeight+1")
  print('Danish team order and help layout passed',flush=True)
 p.screenshot(path='/tmp/Dansk.png')
 p.keyboard.press('Escape')
 assert run("manual.hidden&&!overlay.hidden")
 assert not errors,errors
 print('English and Danish gel, help and pause checks passed')
