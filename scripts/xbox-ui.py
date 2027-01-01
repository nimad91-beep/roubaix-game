"""Xbox UA routing and actual WebGL pixels in Chromium. Does not emulate console hardware."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
ua = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) '
      'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Edg/133.0.0.0')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport=dict(width=1280,height=800), user_agent=ua)
    page.set_default_timeout(1200000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text[:600]) if msg.type=='error' else None)
    page.add_init_script('''
      localStorage.setItem('roubaix-pwa-graphics','extreme');
      localStorage.setItem('roubaix-pwa-resolution','2160');
      localStorage.setItem('roubaix-pwa-hd','on');
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(api,options){
        if(this===document.querySelector('canvas') && api.startsWith('webgl') && !window.firstRequest){
          window.firstRequest=[api,this.width,this.height,options];
        }
        return get.apply(this,arguments);
      };
      // Stop after a race frame and inspect WebGL directly. HUD text must
      // not mask a blank 3D framebuffer, which is the reported failure.
      const schedule=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>schedule(t=>{
        if(window.frameReport)return;
        callback(t);
        if(!document.getElementById('hud')?.hidden && document.getElementById('loading')?.hidden){
          const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl2');
          const {width,height}=canvas;
          const pixels=new Uint8Array(width*height*4);
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          let dark=0,light=0,colors=new Set();
          for(let i=0;i<pixels.length;i+=128){
            let r=pixels[i],g=pixels[i+1],b=pixels[i+2];
            if(r+g+b<300)dark++;
            if(r+g+b>450)light++;
            colors.add((r>>4)*256+(g>>4)*16+(b>>4));
          }
          window.frameReport={width,height,dark,light,colors:colors.size,error:gl.getError()};
        }
      });
    ''')
    page.goto(url)
    page.wait_for_function("document.querySelector('#mode').length===12",timeout=120000)
    page.click('[aria-controls=displayOptions]')
    setting = page.locator('#quality option:checked').inner_text()
    print(setting,page.input_value('#resolution'),flush=True)
    assert 'compat' in setting.lower() or 'xbox' in setting.lower(),setting
    assert page.input_value('#quality') == 'compat' and page.input_value('#resolution') == '720'
    assert page.is_disabled('#textures') and page.inner_text('#textures') == 'Portable'
    assert page.evaluate("localStorage.getItem('roubaix-pwa-graphics')") == 'extreme'
    page.select_option('#monitor','full')
    page.select_option('#targetFPS','30')
    page.screenshot(path=str(output/'graphics.png'))
    # Use a smaller software framebuffer on CPU-only CI if requested.
    if "--small" in sys.argv:
        page.set_viewport_size(dict(width=640,height=400))
    page.evaluate("document.getElementById('start').click()")
    page.wait_for_function("window.frameReport || !document.querySelector('#error').hidden",polling=200)
    report = page.evaluate('window.frameReport')
    print(report,errors,flush=True)
    assert report, page.inner_text('#error')
    assert not errors and not report['error']
    assert report['height'] <= 720 and report['width'] <= 1280
    assert report['colors'] > 64 and report['dark'] > 20 and report['light'] > 20
    assert 'Draw calls' in page.inner_text('#performance')
    page.screenshot(path=str(output/'race.png'))
    assert page.evaluate('window.firstRequest') == ['webgl2',320,180,dict(alpha=False,antialias=False,depth=True,stencil=False)]
    page.evaluate("document.getElementById('pause').click()")
    tag=page.text_content('#tag')
    print(tag,flush=True)
    assert 'WebGL 2 · light' in tag and ' RGBA' in tag
    browser.close()
