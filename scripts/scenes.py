"""Replay a JSON sequence of fixed scenarios in the packaged offline renderer."""
import re, json, sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
plan=json.loads(Path(__file__).with_suffix('.json').read_text())
if sys.argv[3:]:
 plan=[cfg for cfg in plan if cfg['id'] in sys.argv[3:]]
 assert {cfg['id'] for cfg in plan}==set(sys.argv[3:])
# Start the real lazy engine, intercepting the race callback only in this test copy.
# This runs the shipped texture decoder and WebGL setup before each capture session.
hook=r'([\w$]+)=([\w$]+)\.display\(document\.querySelector\("canvas"\),[\w$]+\([\w$]+\("names"\)\)\)\),[\w$]+\(\)\}catch'
tail,n=re.subn(hook,lambda m:m.group(0).rsplit(',',1)[0]+',window.captureEngine('+m[2]+','+m[1]+')}catch',html[-4000:])
assert n==1, 'Check the bundled engine hook'
html=html[:-4000]+tail
js=r"""
window.captureEngine=({Race:RACE,modes:MODES},RENDER)=>{
const canvasTest=document.querySelector('canvas'),glTest=canvasTest.getContext('webgl2');
document.querySelector('#menu').hidden=true;
window.reportInfo={driver:glTest.getParameter(glTest.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??glTest.RENDERER),
 antialias:glTest.getContextAttributes().antialias,depth:glTest.getParameter(glTest.DEPTH_BITS)};
let config={},drawCalls=0,drawTris=0;
for(let key of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
 let proto=WebGL2RenderingContext.prototype,fn=proto[key];
 proto[key]=function(...args){
  const n=key.includes('Instanced')?args.at(-1):1;
  const tris=args[0]===4?(key.includes('Elements')?args[1]:args[2])*n/3:0;
  drawCalls++;drawTris+=tris;
  return fn.apply(this,args);
 };
}
let currentRace;
window.startRun=cfg=>{
 config=cfg;
 const r=new RACE(MODES[cfg.stage],cfg.bib??(MODES[cfg.stage][4]?.italy?111:21));
 r.time=cfg.t??9;r.weather=cfg.w||'sun';r.extreme=cfg.h===0&&EXTREME_MODE;r.ultra=cfg.h===0;r.handheld=cfg.h!==0;r.shadows=cfg.h===2;
 if(cfg.group==='solo')r.pack=[r.player];
 if(cfg.group==='break'){
  const rider=r.player;r.pack=[rider,...r.pack.filter(x=>x!==rider).slice(0,4)];
  for(let i=1;i<r.pack.length;i++){const x=r.pack[i];x.x=rider.x+3*i+(i-1)*1.5;x.m=x.x;x.lane=[0,-.96,1.04,-.43,.57][i]}
  r.pack.sort((a,b)=>b.x-a.x);
 }
 currentRace=r;
 let delta=r.course.at(cfg.m)-r.player.x;
 if(delta)for(const p of r.pack){p.x+=delta;p.before=p.x;p.m=r.course.metres(p.x)}
 if(cfg.center)r.player.lane=0;
 if(cfg.stroke!=null)Object.assign(r.player,{crank:cfg.stroke,sprint:true,stand:.85,pedalling:true});
 if(cfg.speed!=null)for(const p of r.pack)p.v=cfg.speed;
};
window.shoot=cfg=>{
 const r=currentRace;
 if(cfg.stroke!=null)Object.assign(r.player,{crank:cfg.stroke,sprint:true,stand:.85,pedalling:true});
 if(cfg.travel){
  for(const p of r.pack){p.x+=cfg.travel;p.before=p.x;p.m=r.course.metres(p.x)}
  r.time+=cfg.travel/r.player.v;
 }
 if(cfg.w)r.weather=cfg.w;
 if(cfg.h!==undefined){r.handheld=cfg.h>0;r.shadows=cfg.h===2}
 if(cfg.t!=null)r.time=cfg.t;
 drawCalls=drawTris=0;
 const t=performance.now();
 RENDER(r,cfg.v??config.v??0);
 const submit=performance.now()-t;
 glTest.readPixels(0,0,1,1,glTest.RGBA,glTest.UNSIGNED_BYTE,new Uint8Array(4));
 const ms=performance.now()-t;
 return {m:r.player.m,x:r.player.x,t:r.time,v:r.player.v,extreme:!!r.extreme,h:r.handheld?(r.shadows?2:1):0,w:r.weather,
  ms,submit,calls:drawCalls,triangles:drawTris,camera:cfg.v??config.v??0,riders:r.pack.length,
  width:canvasTest.width,height:canvasTest.height,error:glTest.getError(),
 };
};
};
document.querySelector('#start').click();
"""
js=js.replace('EXTREME_MODE',str('value="extreme"' in html and os.getenv('ULTRA')!='1').lower())
html=html.replace('</script></body>',js+'</script></body>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=int(os.getenv("WIDTH",1280)),height=int(os.getenv("HEIGHT",800))),offline=True)
 p.set_default_timeout(300000)
 errs=[]
 def err(e):
  errs.append(str(e));print(str(e)[:1400],flush=True)
 p.on('pageerror',err)
 p.on('console',lambda msg:err(msg.text) if msg.type=='error' or 'Shader Error' in msg.text else None)
 from local_game import load_game
 load_game(p,html)
 p.wait_for_function('!!window.shoot||!document.querySelector("#error").hidden',timeout=300000)
 assert not errs and p.evaluate('!!window.shoot'),p.inner_text('#error')
 print(p.evaluate('window.reportInfo'),flush=True)
 for cfg in plan:
  name=cfg['id']
  p.evaluate('cfg=>window.startRun(cfg)',cfg)
  for i,step in enumerate(cfg.get('sequence',[{}])):
   if type(step) in [int,float]:step={'travel':step}
   key=step.get('id',name+('-%02d'%i if i else ''))
   row=p.evaluate('cfg=>window.shoot(cfg)',step)
   if step.get('save',True):p.screenshot(path=str(out/(key+'.png')))
   assert not errs and not row['error'],errs
   print(key,*[round(row[k],2) for k in ['m','ms','submit','calls','triangles']],flush=True)
   (out/(key+'.json')).write_text(json.dumps(row,indent=1))
 b.close()
