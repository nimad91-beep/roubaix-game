"""Measure horizontal transitions crossing the road and verge at 1280 × 800.
Use GROUP=solo DECK=0 with scripts/ride.py on 164117-0-sun, 164117-1-sun,
164117-2-sun, 45232-0-sun and 164115-0-rain. Repeat with DEPTH_BITS=11.
This scene-specific test excludes the rider and the silhouette at the horizon.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

def scan(path):
    image = np.asarray(Image.open(path).convert('L'), dtype=float)
    assert image.shape == (800, 1280), image.shape
    samples = image[427:791, np.r_[125:520, 768:1152]]
    steps = np.diff(samples, axis=0).mean(axis=1)
    return int(np.sum(steps > 5)), round(float(steps.max()), 2)

if __name__ == '__main__':
    baseline, candidate, *frames = map(Path, sys.argv[1:])
    for frame in frames or sorted(p.name for p in baseline.glob('*.png')):
        before, after = scan(baseline / frame), scan(candidate / frame)
        print(frame, 'count / peak brightness jump', before, '→', after)
        assert before[0] >= 4, 'Expected a positive control with reduced precision'
        assert after[0] == 0, 'Repeated bars in candidate'
