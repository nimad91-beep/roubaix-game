"""Measure the game's actual stereo mix without an audio device."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_game import load_game
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 p=b.new_page()
 src=Path('race/sound.js').read_text().replace('export function soundtrack','function soundtrack')
 load_game(p,'<script>'+src+'</script>')
 for side in (-1,1):
  levels=p.evaluate('''async side=>{
   const ctx=new OfflineAudioContext(2,44100,44100);
   window.AudioContext=function(){return ctx};
   const a=soundtrack(),player={v:0,wind:0,draft:0,lane:0,x:2,rough:0};
   a.start(true);
   a.ride({player,pack:[player,{x:2,lane:side*.8,v:14}],ringside:{side,level:.9,beats:[{side,gain:1,pitch:627}]}},{rain:0});
   const samples=await ctx.startRendering();
   return [0,1].map(k=>Math.sqrt(samples.getChannelData(k).reduce((a,v)=>a+v*v,0)/44100))
  }''',side)
  print(side,levels)
  assert levels[int(side>0)]>levels[int(side<0)]*2
 b.close()
