"""Reconstruct the offline Desktop game from the Pages directory in memory."""
import base64, re, sys
from pathlib import Path
root=Path(sys.argv[1])
seen=set()
def embed(m):
 path=root/m[0].decode()
 seen.add(path)
 return b'data:image/webp;base64,'+base64.b64encode(path.read_bytes())
html=re.sub(rb'\./desktop/\w+\.webp',embed,(root/'index.html').read_bytes())
assert len(seen)==27 and seen==set((root/'desktop').glob('*.webp'))
assert html==Path(sys.argv[2]).read_bytes()
print(f'{len(seen)} external maps, {len(html)} bytes reconstructed, identical to Desktop')
