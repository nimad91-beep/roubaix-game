from playwright.sync_api import sync_playwright
import sys,os
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 width=int(os.getenv('WIDTH','1280'))
 p=b.new_page(viewport={'width':width,'height':width*5//8},offline=True)
 p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:900]) if 'Shader Error' in m.text else None)
 p.on('pageerror',lambda e:print(e.stack,flush=True));p.on('console',lambda m:print(m.text[:900],flush=True) if m.type=='error' else None)
 p.add_init_script("""window.controller={index:2,mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 navigator.getGamepads=()=>[null,null,window.controller];
 window.press=i=>new Promise(resolve=>{let b=controller.buttons[i];b.pressed=true;requestAnimationFrame(()=>{b.pressed=false;requestAnimationFrame(()=>resolve(true))})});""")
 # Fulfil the only document request in memory so browsers with managed
 # file URL restrictions can still test the game completely offline.
 game=Path(sys.argv[1]).read_bytes()
 p.route('http://127.0.0.1/roubaix.html',lambda route:route.fulfill(body=game,content_type='text/html'))
 p.goto('http://127.0.0.1/roubaix.html')
 p.wait_for_function('document.querySelector("#note").textContent.includes("Steer")')
 def press(i):p.evaluate('i=>window.press(i)',i)
 if p.locator('#language').count():
  p.select_option('#language','da')
  assert 'Vælg løb' in p.locator('label[for=mode]').text_content()
  assert 'F i pausen' in p.locator('#guide').text_content()
  p.select_option('#language','en')
  assert 'Choose your race' in p.locator('label[for=mode]').text_content()
 p.select_option('#quality','deck');p.focus('#mode');press(15)
 assert p.input_value('#mode')=='1'
 print('menu ok',flush=True)
 press(9);p.wait_for_selector('#hud')
 def sprint(button):
  p.evaluate('i=>controller.buttons[i].pressed=true',button)
  p.wait_for_function('document.querySelector("#draft").textContent==="Sprint!" && parseFloat(document.querySelector("#kick").style.width)<100')
  p.evaluate('i=>controller.buttons[i].pressed=false',button)
  p.wait_for_function('document.querySelector("#draft").textContent!=="Sprint!"')
  print('sprint on and off',button,flush=True)
 if p.locator('#names').count():
  p.evaluate("controller.axes[0]=.65;controller.buttons[3].pressed=true")
  p.wait_for_function("""document.querySelectorAll('#names span:not([hidden])').length>0 &&
   ['ArrowRight','ArrowUp'].every(k=>document.querySelector('[data-key='+k+']').classList.contains('on'))""")
  p.evaluate("controller.axes[0]=0;controller.buttons[3].pressed=false")
 sprint(0)
 press(2);press(9);p.wait_for_selector('#overlay')
 p.screenshot(path=os.getenv('CONTROLS_IMAGE','Controls-7.jpg'),quality=93)
 print('paused',p.inner_text('#padStatus'),flush=True)
 press(3);p.wait_for_selector('#photo');press(1);p.wait_for_selector('#overlay')
 if p.locator('#bindSprint').count():
  p.locator('#bindSprint').click()
  press(1)
  assert p.inner_text('#sprintPad').endswith('/ B')
  press(9);p.wait_for_selector('#hud')
  sprint(1)
  sprint(4)
  for key in ['Enter','Space']:
   p.keyboard.down(key)
   p.wait_for_function('document.querySelector("#draft").textContent==="Sprint!"')
   p.keyboard.up(key)
   p.wait_for_function('document.querySelector("#draft").textContent!=="Sprint!"')
   print('keyboard sprint',key,flush=True)
 else:
  press(9);p.wait_for_selector('#hud')
 p.evaluate('controller.connected=false')
 p.wait_for_selector('#overlay');print('resume and disconnect pass',flush=True);b.close()
 assert not errors,errors
