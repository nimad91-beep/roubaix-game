"""Reproducible standalone comparisons. Args: HTML, output dir, shot names.
Capture an identical pace group, leader and camera anchored to route metres.
Only the in-memory comparison copy receives a hook to the bundled renderer.
"""
from pathlib import Path
import base64, json, os, re, sys, time
from playwright.sync_api import sync_playwright
views = dict(
    town=(258710,0,'sun'), gate=(258843,0,'sun'), turn=(258874,2,'sun'),
    entry=(258892,0,'sun'), track=(258964,0,'sun'), bell=(259161,0,'sun'),
    finish=(259662,0,'sun'), returngate=(259362,0,'sun'),
    oval=(258882,{'high':True,'radius':49,'angle':-.49,'eye':39},'sun'),
    city=(850,0,'sun'), street=(850,0,'rain'),
    fields=(242930,2,'sun'), woodland=(164659,0,'sun'), rain=(164659,0,'rain'),
    river=(212148,2,'sun'), farm=(226610,2,'sun'),
    asphalt=(164115,0,'sun'), wet=(164115,0,'rain'), after=(164115,0,'dynamic'),
    pave=(242950,0,'rain'), gravel=(242950,0,'sun'), farmland=(143510,2,'sun'),
    monitor=(242930,{'high':True,'radius':21,'angle':.54,'eye':11},'sun'))
html,folder,*names=sys.argv[1:]
dest=Path(folder);dest.mkdir(exist_ok=True,parents=True)
html=Path(html).read_text()
# Optional fault injection into the *test copy only*. No browser flags,
# hardware assumptions or precision fallback in the shipped HTML.
if os.getenv('DEPTH_BITS'):
 bits=int(os.environ['DEPTH_BITS'])
 assert 8<=bits<=24 and os.getenv('DECK')=='0','Use Full detail for the depth pass'
 levels=float(2**bits-1)
 source='float z=texture2D(depthMap,p).x;'
 assert html.count(source)==1
 html=html.replace(source,f'float z=floor(texture2D(depthMap,p).x*{levels}+.5)/{levels};')
 print('Simulated depth read precision',bits,flush=True)
race=re.search(r'new ([\w$]+)\(\["Arenberg"',html)[1]
render=re.search(r'weather=[\w$]+\("weather"\).value,([\w$]+)\([\w$]+,-1',html)[1]
js="""window.showRide=([m,v,w,h,mode,seconds])=>{
 const r=new RACE(['Comparison',mode==='sprint'?258700:m,259700,1],21);
 r.time=seconds;r.weather=w;r.handheld=!!h;r.shadows=h===2;
 document.getElementById('menu').hidden=true;
 if(mode==='break'){
  const rider=r.player;
  r.pack=[rider,...r.pack.filter(x=>x!==rider).slice(0,4)];
  for(let i=1;i<r.pack.length;i++){
   const x=r.pack[i];x.x=rider.x+3*i+(i-1)*1.5;x.m=x.x;x.lane=[0,-.96,1.04,-.43,.57][i];
  }
  r.pack.sort((a,b)=>b.x-a.x);
 }else if(mode==='solo'){r.pack=[r.player];r.player.lane=0}
 else if(mode==='sprint'){
  r.time=0;
  while(r.player.m<m&&r.time<150)r.tick(.025,{pedal:true,sprint:r.time<8,steer:0});
 }
 window.rideFrame=()=>RENDER(r,v);
 window.sampleRace=r;rideFrame();
 // Complete the first render (including program compilation) separately.
 const c=document.querySelector('canvas'),gl=c.getContext('webgl2');
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 window.rideStep=(fps,save)=>{
  stats=[0,0];
  const then=performance.now();
  const steps=Math.ceil(40/fps);
  for(let i=0;i<steps;i++)r.tick(1/(fps*steps),{pedal:true,steer:0});
  rideFrame();
  const submit=performance.now()-then;
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  return {ms:performance.now()-then,submit,calls:stats[0],triangles:stats[1],width:c.width,height:c.height,
   m:r.player.m,v:r.player.v,t:r.time,glError:gl.getError(),frame:save?c.toDataURL('image/jpeg',.965).split(',')[1]:null};
 };
};""".replace('RACE',race).replace('RENDER',render)
assert '</script></body>' in html
html=html.replace('</script></body>',js+'</script></body>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 width=int(os.getenv('WIDTH','1280')); handheld=int(os.getenv('DECK','1'))
 p=b.new_page(viewport=dict(width=width,height=width*5//8),offline=True)
 p.set_default_timeout(300000)
 errors=[]
 def error(e):
  errors.append(str(e));print(str(e)[:3200],flush=True)
 p.on('pageerror',error)
 p.on('console',lambda m:error(m.text) if m.type=='error' or 'Shader Error' in m.text else None)
 p.add_init_script("""window.stats=[0,0];
 for(const key of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
  const proto=WebGL2RenderingContext.prototype,fn=proto[key];
  proto[key]=function(...args){
   stats[0]++;
   if(args[0]===4)stats[1]+=(key.includes('Elements')?args[1]:args[2])*(key.includes('Instanced')?args.at(-1):1)/3;
   return fn.apply(this,args);
  }
 }""")
 p.route('http://localhost/game',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://localhost/game')
 p.wait_for_function('window.showRide!==undefined',polling=250)
 for key in names or views:
  if key in views:m,v,w=views[key]
  else:
   m,v,w=key.split('-');m=int(m);v=int(v)
  start=time.time()
  p.evaluate('args=>showRide(args)',[m,v,w,handheld,os.getenv('GROUP','break'),float(os.getenv('SECONDS_RACE','84' if w=='dynamic' else '9'))])
  p.screenshot(path=str(dest/(key+'.png')))
  print(key,round(time.time()-start,1),flush=True)
  meta=p.evaluate('''() => {
   const c=document.querySelector('canvas'),gl=c.getContext('webgl2');
   const ext=gl.getExtension('WEBGL_debug_renderer_info'),r=window.sampleRace;
   return {driver:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    width:c.width,height:c.height,viewport:[innerWidth,innerHeight],glError:gl.getError(),
    depth:gl.getParameter(gl.DEPTH_BITS),m:r.player.m,x:r.player.x,time:r.time,
    riders:r.pack.length,weather:r.weather};
  }''')
  assert meta['glError']==0,meta
  meta.update(camera=v,deck=handheld,simulatedBits=os.getenv('DEPTH_BITS'))
  (dest/(key+'.json')).write_text(json.dumps(meta,indent=2))
  assert not errors,errors[:1]
  count=int(os.getenv('FRAMES',0))
  if count:
   fps=int(os.getenv('FPS',20))
   with (dest/(key+'.jsonl')).open('w') as stream:
    for index in range(count):
     row=p.evaluate('([rate,save])=>rideStep(rate,save)',[fps,os.getenv('SAVE','1')=='1'])
     data=row.pop('frame')
     if os.getenv('SCREENS')=='1':p.screenshot(path=str(dest/(key+'-%04d.png'%index)))
     if data:(dest/(key+'-%04d.jpg'%index)).write_bytes(base64.b64decode(data))
     assert not errors,errors[:1]
     assert row['glError']==0,row
     print(json.dumps(row),file=stream,flush=True)
     if not index or (index+1)%10==0 or index==count-1:print(index+1,row,flush=True)
 b.close()
