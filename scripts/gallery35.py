"""Make a self-contained gallery of the matched Extreme captures and two rider studies."""
from base64 import b64encode
from pathlib import Path
import json
import sys

root, output = map(Path, sys.argv[1:])
def frame(version, name):
    folder = root / f'v{version}'
    info = json.loads((folder / f'{name}.json').read_text())
    assert info['extreme'] and not info['error']
    src = b64encode((folder / f'{name}.png').read_bytes()).decode()
    return info, f'<img src="data:image/png;base64,{src}" alt="Roubaix v{version} • {name}">'

with output.open('w') as page:
    page.write("""<!doctype html><html lang="en"><meta charset=utf-8>
<meta name=viewport content="width=device-width, initial-scale=1">
<title>Roubaix • Faces</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:40px 16px 70px;background:#101716;color:#fff9ed;font:17px/1.5 system-ui;max-width:992px}
header,footer{display:flex;justify-content:space-between;align-items:baseline;color:#bdd2ca;font-size:13px;font-weight:bold;letter-spacing:.1em}
h1{font-size:clamp(48px,10vw,94px);letter-spacing:-.05em;line-height:1;margin:24px 0}
h2{font-size:clamp(24px,4vw,36px);line-height:1.2;letter-spacing:-.03em;margin:48px 0 10px}
p{color:#cad9d2;max-width:690px;margin:0 0 18px}
strong,b{color:#ffcb60}img{width:100%;display:block}
article{position:relative;--split:50%}img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split))}
article:after{content:'';position:absolute;left:var(--split);top:0;bottom:0;border-left:2px solid #ffcb60;pointer-events:none}
input{width:100%;accent-color:#ffcb60;cursor:ew-resize;margin:12px 0}
</style><header><strong>ROUBAIX　 /　 V35</strong> DESKTOP EXTREME</header>
<h1>Faces</h1><p>Tre Capi, 238.5 km into Milano–Sanremo. These frames use the offline builds at 960 × 600. Drag the sliders to compare the rider and the crowd from identical camera positions.</p>""")
    for key,title,note in [
        ('portrait35','01　Behind the visor','The new close zoom shows the nose, lips and eyes under the shield.'),
        ('profile35','02　In profile','Turn the camera to check the transition from the cheek to the jaw.')]:
        _, image = frame(35,key)
        page.write(f'<h2>{title}</h2><p>{note}</p>{image}')
    for key,title in [('front35','03　On the bike'),('race35','04　Along the barriers')]:
        old,left=frame(34,key)
        new,right=frame(35,key)
        for k in ('m','camera','t','w','width','height','riders','extreme'):
            assert old[k]==new[k], k
        page.write(f"""<h2>{title}</h2><p>Slide left for v35 or right for v34.</p>
<article>{left}{right}</article><input type=range aria-label="{title}" value=50
 oninput="this.previousElementSibling.style.setProperty('--split',this.value+'%')">
<footer>V34 PELOTON <b>V35 FACES</b></footer>""")
    page.write('</html>')
