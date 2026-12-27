"""Render fixed locations from the actual game. Run with Python Playwright and Chromium."""
from pathlib import Path
import sys,os,time
from playwright.sync_api import sync_playwright
views={'Storm':(242930,0,'rain',47),'Sun':(242930,0,'sun',4),'Mud':(164598,{'angle':.74,'radius':1.91,'eye':1.19},'rain',46),'WetForest':(164659,0,'rain',40),'Clearing':(226610,0,'dynamic',88),'Aerial':(242930,{'high':True,'angle':.54,'radius':15,'eye':13}),'Mill':(226610,{'high':True,'angle':-.32,'radius':21,'eye':10}),'Sow':(143510,{'high':True,'angle':.45,'radius':15,'eye':12}),'High':(242930,{'angle':.54,'radius':15,'eye':13}),'Bank':(212082,{'angle':.16,'radius':9,'eye':7}),'Chase':(212149,{'angle':-.32,'radius':3.54,'eye':1.13}),'Detail':(164598,{'angle':.74,'radius':1.91,'eye':1.19}),'Breakaway':(164717,{'angle':2.84,'radius':2.95,'eye':1.16}),'Arenberg':(164659,0),'Carrefour':(244526,0),'Templeuve':(226610,0),'Compiegne':(850,0),'Roubaix':(259665,0),'Bunch':(164540,{'angle':-.49,'radius':2.55,'eye':1.24}),'Mons':(212148,0),'Fields':(242930,0),'Sprint':(259568,{'angle':.56,'radius':2.68,'eye':1.22})}
views.update(Pave=(242950,{'angle':-.47,'radius':3.5,'eye':.82},'sun',7),
             Rails=(164598,{'angle':-.38,'radius':3.21,'eye':1.04},'sun',6),
             Dust=(242960,{'angle':2.84,'radius':2.95,'eye':1.04},'sun',8))
out=Path(os.getenv('OUTPUT','captures'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files'])
 w=int(os.getenv('WIDTH','1152'))
 p=browser.new_page(viewport={'width':w,'height':w*9//16})
 p.on('pageerror',lambda e:print(e.stack,flush=True))
 p.on('console',lambda m:print(m.text[:900],flush=True) if m.type=='error' else None)
 p.set_default_timeout(120000)
 p.goto(os.getenv('CAPTURE_URL',Path('test.html').absolute().as_uri())+'?still')
 p.wait_for_function('window.go !== undefined')
 for key in sys.argv[1:] or views:
  start=time.time()
  p.evaluate('args=>go(...args)',views[key])
  p.screenshot(path=str(out/(key+'.jpg')),quality=95)
  print(key,round(time.time()-start,1),flush=True)
 browser.close()
