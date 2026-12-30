"""Make a self-contained gallery of the matched Extreme captures and three rider studies."""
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
<title>Roubaix • Peloton</title>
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
</style><header><strong>ROUBAIX　 /　 V34</strong> DESKTOP EXTREME</header>
<h1>Peloton</h1><p>Three views of the rider at Tre Capi, followed by two comparisons against v31. All frames come from the offline builds at 960 × 600.</p>""")
    for key,title,note in [
        ('rider34','01　On the hoods','Follow the line from shoulder to elbow to glove, then check the bend at the knee.'),
        ('kit34','02　Kit detail','Look for the shoulder seams, folded pocket openings and side panels of the bib shorts.'),
        ('sprint34','03　Out of the saddle','The hips move forward and the elbows open outward as the rider rises.')]:
        _, image = frame(34,key)
        page.write(f'<h2>{title}</h2><p>{note}</p>{image}')
    for version,key,title in [(32,'coast31','04　Tre Capi after rain'),(33,'canopy31','05　Morning in Arenberg')]:
        old,left=frame(31,key)
        new,right=frame(version,key)
        for k in ('m','camera','t','w','width','height','riders','extreme'):
            assert old[k]==new[k], k
        page.write(f"""<h2>{title}</h2><p>Slide left for v{version} or right for v31.</p>
<article>{left}{right}</article><input type=range aria-label="{title}" value=50
 oninput="this.previousElementSibling.style.setProperty('--split',this.value+'%')">
<footer>V31 ATMOSPHERE <b>V{version} {'WEATHER' if version==32 else 'SURFACE'}</b></footer>""")
    page.write('</html>')
