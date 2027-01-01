"""Run the packaged game without any WebGL support."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu'])
 ctx=b.new_context(viewport=dict(width=1280,height=720),user_agent='Mozilla/5.0 (Xbox; Xbox One) Edg/133.0')
 p=ctx.new_page()
 p.set_default_timeout(90000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(sys.argv[1])
 p.wait_for_function("document.querySelector('#mast output')?.textContent.includes('Ready offline')")
 ctx.set_offline(True)
 assert p.reload().from_service_worker
 p.wait_for_function("document.querySelector('#mode').length===12")
 assert p.input_value('#quality')=='compat'
 def click(id):
  p.evaluate("id=>document.getElementById(id).click()",id)
 def frame():
  return p.evaluate("""()=>{
   const c=document.querySelector('canvas'),g=c.getContext('2d');
   const data=g.getImageData(0,0,c.width,c.height).data;
   const colors=new Set();let sum=0,road=0,grass=0;
   for(let i=0;i<data.length;i+=316){colors.add(data[i]*65536+data[i+1]*256+data[i+2]);sum+=data[i];
    if(data[i]===158 && data[i+1]===174)grass++;
    if(data[i]===116 && data[i+1]===124 || data[i]===113 && data[i+1]===120)road++;
   }
   return [c.width,c.height,colors.size,sum,road,grass];
  }""")
 p.click('[aria-controls=tuning]')
 p.select_option('#weather','sun')
 click('start')
 p.wait_for_function("(!document.querySelector('#hud').hidden && document.querySelector('#loading').hidden)||!document.querySelector('#error').hidden",polling=100)
 assert p.is_hidden('#error'),p.inner_text('#error')
 a=frame()
 print(a,errors,flush=True)
 assert a[:2]==[1280,720] and a[2]>100
 p.screenshot(path=sys.argv[2])
 assert frame()[3]!=a[3]
 for i in range(6):
  click('camera')
  p.wait_for_timeout(120)
  p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
  # The overhead view has no sky gradient. Check the road and verge directly.
  report=frame()
  print(i,report,flush=True)
  assert report[4]>50 and report[5]>50,(i,report,errors)
 click('pause')
 assert 'Canvas 2D' in p.text_content('#tag'),(p.text_content('#tag'),errors)
 click('openPhoto')
 click('angle')
 click('aerial')
 click('closePhoto')
 click('resume')
 p.set_viewport_size(dict(width=1920,height=1080))
 p.wait_for_timeout(300)
 assert frame()[:2]==[1280,720]
 assert not errors,errors
 print('Offline Xbox fallback, motion, cameras, pause, photo, resume and size cap passed')
 b.close()
