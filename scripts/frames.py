from playwright.sync_api import sync_playwright
from pathlib import Path
import re,sys,os
file,out=sys.argv[1:3]
html=Path(file).read_text()
# Precision ablation for the v11 Full detail postprocess only.
if os.getenv('LOW_DEPTH')=='1':
 source='float z=texture2D(depthMap,p).x;'
 assert source in html
 html=html.replace(source,'float z=floor(texture2D(depthMap,p).x*2048.+.5)/2048.;')
race=re.search(r'new (\w+)\(\["Arenberg"',html)[1]
render=re.search(r'weather=\w+\("weather"\).value,(\w+)\(\w+,-1',html)[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=800),offline=True)
 p.on('pageerror',lambda e: print(e,flush=True))
 js="""window.go=(m,v,w,h)=>{document.querySelector('#menu').hidden=true;let r=window.r=new RACE(['',m,259700,1],21);r.weather=w;r.time=4;r.handheld=h;window.draw=()=>RENDER(r,v);draw()}""".replace('RACE',race).replace('RENDER',render)
 p.route('http://localhost/game',lambda r:r.fulfill(body=html.replace('</script></body>',js+'</script></body>'),content_type='text/html'))
 p.add_init_script("""window.stats=[0,0];for(let key of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
 let proto=WebGL2RenderingContext.prototype,fn=proto[key];proto[key]=function(...args){
 stats[0]++;if(args[0]===4)stats[1]+=(key.includes('Elements')?args[1]:args[2])*(key.includes('Instanced')?args.at(-1):1)/3;return fn.apply(this,args)}}""")
 p.goto('http://localhost/game')
 p.wait_for_function('window.go!==undefined',timeout=180000,polling=200)
 for case in sys.argv[3:]:
  m,v,w,h=case.split('-')
  p.evaluate(f"go({m},{v},'{w}',{h})")
  p.screenshot(path=out+case+'.png')
  print(case,flush=True)
  if case.endswith('rain-1'):
   for i in range(3):
    print(p.evaluate("""()=>{stats=[0,0];let t=performance.now();r.tick(.04,{pedal:true,steer:0});draw();let gl=document.querySelector('canvas').getContext('webgl2');gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return [performance.now()-t,...stats]}"""),flush=True)
    p.screenshot(path=out+case+str(i)+'.png')
