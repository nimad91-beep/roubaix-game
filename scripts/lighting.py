"""Build a small offscreen lighting fixture and verify the actual GLSL."""
import subprocess
from playwright.sync_api import sync_playwright
from local_game import load_game
js=subprocess.check_output(['node_modules/.bin/esbuild','scripts/lighting.mjs','--bundle','--minify'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(offline=True)
 p.set_default_timeout(180000)
 errors=[]
 p.on('console',lambda msg:errors.append(msg.text[:900]) if msg.type=='error' else None)
 p.on('pageerror',lambda msg:errors.append(str(msg)[:900]))
 load_game(p,b'<!doctype html><script>'+js+b'</script>')
 report=p.evaluate('window.lightingReport')
 print(report)
 assert not errors and report,errors
 b.close()
