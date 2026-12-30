"""Build the offline v30/v31 wipe viewer from two scenes.py capture folders."""
from pathlib import Path
from base64 import b64encode
import sys, json

before, after, dest = map(Path, sys.argv[1:])
scenes = dict(canopy31="Arenberg • Morning sun", banks31="Paterberg • Sunshine",
              coast31="Tre Capi • Sun after rain", storm31="Arenberg • Rain")
with dest.open('w') as out:
    out.write("""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>Roubaix • Atmosphere</title>
<style>
body{background:#101615;color:#f6f1e4;font:16px system-ui;max-width:960px;margin:5vh auto;padding:0 12px}
h1{font-size:clamp(32px,6vw,68px);letter-spacing:-.05em;margin:0}
p,small{color:#c6cfca}h2{font-size:20px;margin-top:3em}
article{position:relative;--split:50%}img{width:100%;display:block}
img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split))}
article:after{content:'';position:absolute;left:var(--split);top:0;bottom:0;border-left:2px solid #ffd06a;pointer-events:none}
input{width:100%;accent-color:#ffd06a;margin:15px 0;cursor:ew-resize}
b{float:right;color:#ffd06a}
</style><small>ROUBAIX　 /　 DESKTOP EXTREME</small><h1>Atmosphere</h1>
<p>Drag each slider left for v31 or right for v30. Use arrow keys for fine adjustments.</p>""")
    for key, title in scenes.items():
        rows = [json.loads((folder / (key+'.json')).read_text()) for folder in (before,after)]
        for field in ('m','camera','t','w','width','height','riders','extreme'):
            assert rows[0][field] == rows[1][field], field
        assert all(r['extreme'] and not r['error'] for r in rows)
        out.write(f'<h2>{title}</h2><article>')
        for version, folder in enumerate((before,after),30):
            data = b64encode((folder / (key+'.png')).read_bytes()).decode()
            out.write(f'<img alt="v{version} {title}" src="data:image/png;base64,{data}">')
        out.write(f"""</article><input type=range aria-label="{title}" value=50
 oninput="this.previousElementSibling.style.setProperty('--split',this.value+'%')">
 <div>v30 Monuments<b>v31 Atmosphere</b></div>""")
