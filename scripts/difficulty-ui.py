"""Exercise packaged menus, inputs and simulation with a deterministic clock.
Only the 3D renderer is replaced in this in-memory test copy."""
from pathlib import Path
import re,sys
from playwright.sync_api import sync_playwright
from local_game import load_game

html=Path(sys.argv[1]).read_bytes()
hook=rb'[\w$]+\.display\(document.querySelector\("canvas"\),[\w$]+\([\w$]+\("names"\)\)\)'
tail,count=re.subn(hook,b'((r,v)=>{window.testView=v;window.testRace=r})',html[-2000:])
assert count==1
html=html[:-2000]+tail
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport=dict(width=1280,height=800))
 p.set_default_timeout(180000)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.add_init_script('''
 const pending=new Map();let id=0;
 window.requestAnimationFrame=f=>{pending.set(++id,f);return id};
 window.cancelAnimationFrame=i=>pending.delete(i);
 const pad={index:0,connected:true,axes:[0,0],mapping:'standard',buttons:Array.from({length:16},()=>({value:0,pressed:false}))};
 navigator.getGamepads=()=>[pad];
 let clock=0;
 window.step=()=>{const tasks=[...pending.values()];pending.clear();clock=Math.max(clock,performance.now())+250;for(const f of tasks)f(clock)};
 window.tap=i=>{pad.buttons[i].pressed=true;step();pad.buttons[i].pressed=false;step()};
 window.clickId=id=>document.getElementById(id).click();
 ''')
 load_game(p,html)
 assert not errors,errors
 assert p.input_value('#difficulty')=='medium'
 def wait_started():
  p.wait_for_function("document.querySelector('#menu').hidden || !document.querySelector('#error').hidden", polling=50)
  assert p.locator('#error').is_hidden(),p.inner_text('#error')
  p.evaluate("step();step()")
 if '--stick' in sys.argv:
  p.focus('#mode')
  mode=p.input_value('#mode')
  p.evaluate('window.deck=navigator.getGamepads()[0];deck.axes[0]=1;step();deck.axes[0]=0;step()')
  assert p.input_value('#mode')!=mode
  p.evaluate('deck.axes[1]=1;step();deck.axes[1]=0;step()')
  assert not p.evaluate("document.activeElement.id==='mode'")
  p.select_option('#mode','9')
  p.evaluate("clickId('start')")
  wait_started()
  p.evaluate('testRace.player.kickLeft=32;tap(4);tap(5)')
  assert p.evaluate('testRace.strategy.order===1 && testRace.player.gels===0 && testView===0')
  lanes=p.evaluate('''() => {
   const r=testRace;
   r.pack=[r.player];r.player.lane=0;
   deck.buttons[7].pressed=true;
   function drive(x){deck.axes[0]=x;step();step();return r.player.lane}
   const right=drive(.8),left=drive(-.8),neutral=drive(0);
   deck.buttons[15].pressed=true;
   const digital=drive(0);
   deck.buttons[15].pressed=false;
   tap(9);deck.axes[0]=-.8;step();
   return [right,left,neutral,digital];
  }''')
  right,left,neutral,digital=lanes
  assert right>0 and left<right and abs(left-neutral)<.001 and digital>neutral,(lanes,errors)
  assert 'X -80%' in p.inner_text('#padStatus'),p.inner_text('#padStatus')
  assert not errors,errors
  p.evaluate('''() => {
   deck.axes=[0,0,0,0];step();clickId('bindSteer');step();
   deck.axes[2]=-.9;step();deck.axes[2]=0;step();
   deck.axes[2]=-.9;step();
  }''')
  assert 'Steering 100%' in p.inner_text('#padStatus'),p.inner_text('#padStatus')
  assert p.evaluate('''() => {
   deck.axes[2]=0;step();tap(9);
   testRace.player.lane=0;
   deck.axes[2]=-.9;step();step();
   const right=testRace.player.lane;
   deck.axes[2]=.9;step();step();
   return right>0 && testRace.player.lane<right;
  }''')
  assert not errors,errors
  p.evaluate("deck.axes[2]=0;step();testRace.player.lane=0")
  p.keyboard.press('ArrowLeft')
  assert p.evaluate("step();testRace.player.lane<0")
  p.evaluate("tap(9);clickId('bindSteer');step();tap(2)")
  assert p.evaluate("localStorage.getItem('roubaix-steering')==='null'")
  print('Bumpers, inverted steering calibration, keyboard pulses and reset passed')
  print('Stick menu navigation, race steering, centering, D-pad and pause diagnostics passed',lanes)
  b.close()
  sys.exit(0)
 if '--cup' in sys.argv:
  for index,mode in enumerate(('9','8','4')):
   p.evaluate("clickId('cupSwitch')" if not index else 'void 0')
   assert p.input_value('#mode')==mode and p.is_disabled('#mode')
   assert p.locator('#team option').count()==(1 if index else 21)
   p.evaluate("clickId('start')")
   wait_started()
   p.evaluate("""() => {
    const r=testRace;
    const delta=r.course.goal-.05-r.player.x;
    for(const rider of r.pack){
     rider.x+=delta;
     rider.m=r.course.metres(Math.min(rider.x,r.course.goal));
    }
    step();
   }""")
   assert not p.evaluate("document.getElementById('overlay').hidden"),(index,errors,p.evaluate('[testRace.player.x,testRace.course.goal,testRace.player.done]'))
   assert p.evaluate("JSON.parse(localStorage.getItem('roubaix-classics-1')).rounds.length")==index+1
   p.evaluate("clickId('quit')")
   assert not errors,errors
  assert p.is_disabled('#start')
  p.evaluate("clickId('cupTable')")
  assert p.locator('#cupBoard li').count()==21
  p.evaluate("clickId('cupNew');clickId('cupSwitch')")
  assert not p.is_disabled('#start') and p.input_value('#mode')=='10'
  print('All three championship rounds, standings and single race return passed')
  b.close()
  sys.exit(0)
 for lang in ['da','en']:
  p.evaluate('document.querySelector("[aria-controls=entry]").click()')
  p.select_option('#language',lang)
  p.select_option('#mode','9')
  assert p.inner_text('#riderType') in ['Klassikerspecialist','Classics specialist'],p.inner_text('#riderType')
  assert len(p.locator('#abilities strong').all_text_contents())==5
  p.evaluate('document.querySelector("[aria-controls=tuning]").focus();tap(0);tap(13);tap(13)')
  p.select_option('#difficulty','medium')
  assert p.evaluate('document.activeElement.id')=='difficulty'
  p.evaluate('tap(14)')
  assert p.input_value('#difficulty')=='easy'
  assert '45' in p.inner_text('#balance') and '15%' in p.inner_text('#balance').replace(' ','')
  assert p.evaluate("document.querySelector('#start').getBoundingClientRect().bottom")<=800
  p.screenshot(path='/tmp/menu-difficulty-'+lang+'.png')
  p.evaluate("tap(9)")
  wait_started()
  assert p.inner_text("#stock")=="1"
  p.keyboard.down('Shift')
  p.evaluate('for(let i=0;i<34;i++)step()')
  p.keyboard.up('Shift')
  assert int(p.inner_text('#reserve').strip('%'))<55
  if lang=='en':
   p.keyboard.press('g')
  else:
   p.evaluate('tap(5)')
  p.evaluate('step()')
  assert '45' in p.inner_text('#effect') and p.inner_text('#stock')=='0'
  assert re.search(rb'<title>.*?(v[0-9]+)',html).group(1).decode() in p.title()
  p.evaluate("clickId('pause');clickId('openPhoto')")
  for radius in (2.45,1.8,1.05,4.7):
   assert p.evaluate("()=>{clickId('zoom');return window.testView.radius}")==radius
  p.evaluate("clickId('closePhoto');clickId('help')")
  assert '55' in p.inner_text('#gelGuide') and '45' in p.inner_text('#gelGuide')
  p.evaluate("clickId('backHelp');clickId('quit')")
  p.select_option('#difficulty','medium')
  p.evaluate("clickId('continue')")
  wait_started()
  assert p.input_value('#difficulty')=='easy' and p.inner_text('#stock')=='0'
  p.evaluate("clickId('pause');clickId('restart');step()")
  assert p.input_value('#difficulty')=='easy' and p.inner_text('#stock')=='1'
  p.evaluate("""()=>{clickId('pause');clickId('quit');
   const key='poggio-2024-v1',save=JSON.parse(localStorage.getItem(key));
   delete save.difficulty;delete save.stats.gelsUsed;save.pack.find(r=>r.bib===save.bib).gels=2;localStorage.setItem(key,JSON.stringify(save));clickId('continue');step();
  }""")
  wait_started()
  assert p.inner_text('#stock')=='2' and p.evaluate('testRace.stats.gelsUsed')==1
  assert p.input_value('#difficulty')=='medium'
  p.evaluate("clickId('pause');clickId('help')")
  assert '60' in p.inner_text('#gelGuide') and '40' in p.inner_text('#gelGuide')
  p.evaluate("clickId('backHelp');clickId('quit')")
  print(lang,'D-pad, sprint, gel, manual, continue, restart, old save passed',flush=True)
 assert not errors,errors
 b.close()
