"""Builds stream.json: the endless wall of explorations that opens the film.

Tiles come from two places:
  - mood (optional): a folder of images of past rounds (screenshots or exports, any size). If an image shows a device
    on a background, the device is found by scanning for its dark edge along the middle row and column; a plain
    screenshot is used whole. Path is relative to film.html (the film loads them from there).
  - frames: recorded shots. Stills (1 frame) show that frame, others their last frame.

Look-alikes are then spread apart: each tile gets a 4x8 colour thumbnail and a swap optimiser (simulated annealing)
pushes similar tiles away from each other. Rows wrap, because the stream loops. The first tile is pinned in the middle.

Usage (from the film folder; defaults come from film.config.mjs's stream: { mood, first, rows }):
  python3 build-stream.py [--mood DIR] [--first NAME] [--rows 6] [--shots id,id,...] [--edge 190]
Then look at it: render a still at the end of the camera pull (STILLS=8 node render-film.mjs).
"""
import argparse, glob, json, math, os, random, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
cfg_src = open(os.path.join(HERE, 'film.config.mjs')).read()
def cfg(key, default):  # reads the simple stream values from the config without running JS
    m = re.search(r"stream\s*:\s*\{([^}]*)\}", cfg_src)
    v = m and re.search(key + r"\s*:\s*(['\"]?)([^,'\"}]*)\1", m.group(1))
    return v.group(2).strip() if v else default

ap = argparse.ArgumentParser()
ap.add_argument('--mood', default=cfg('mood', ''))
ap.add_argument('--first', default=cfg('first', ''))
ap.add_argument('--rows', type=int, default=int(cfg('rows', '6')))
ap.add_argument('--shots', default='', help='shot ids to include (default: every frames/<id> folder)')
ap.add_argument('--edge', type=int, default=190, help='grey level below which a pixel counts as the device edge')
a = ap.parse_args()
os.chdir(HERE)

def run(f, vf):
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', vf, '-f', 'rawvideo', '-'], capture_output=True).stdout
def size(f):
    w, h = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().split(',')
    return int(w), int(h)

cells = []  # [kind, name, box]  box = [x0, y0, x1, y1, w, h, framed] for mood images
if a.mood:
    for f in sorted(glob.glob(os.path.join(a.mood, '*'))):
        if not f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')): continue
        w, h = size(f)
        row = run(f, f'crop={w}:1:0:{int(h * .63)},format=gray'); col = run(f, f'crop=1:{h}:{w // 2}:0,format=gray')
        xs = [i for i, v in enumerate(row) if v < a.edge]; ys = [i for i, v in enumerate(col) if v < a.edge]
        framed = bool(xs and ys and xs[-1] - xs[0] > w * .3 and ys[-1] - ys[0] > h * .3 and (xs[0] > 2 or ys[0] > 2))  # a device on a background
        box = [xs[0], ys[0], xs[-1] + 1, ys[-1] + 1] if framed else [0, 0, w, h]  # framed: shown as-is; a bare screen gets the film's frame
        cells.append(['m', os.path.basename(f), box + [w, h, int(framed)]])
index = json.load(open('frames/index.json')) if os.path.exists('frames/index.json') else {}
ids = [s for s in a.shots.split(',') if s] or sorted(d for d in os.listdir('frames') if not d.startswith(('_', '.')) and os.path.isdir(os.path.join('frames', d)))
for sid in ids: cells.append(['s', sid, None])

def src(k, n, box):
    if k == 'm':
        x0, y0, x1, y1 = box[:4]
        return os.path.join(a.mood, n), f'crop={x1 - x0}:{y1 - y0}:{x0}:{y0},'
    fr = sorted(glob.glob(os.path.join('frames', n, '*.jpg')))
    return (fr[0] if index.get(n, len(fr)) == 1 else fr[-1]), ''
def feat(c):
    f, crop = src(*c)
    return list(run(f, f'{crop}scale=4:8:flags=area,format=rgb24'))

R = a.rows; N = len(cells) - len(cells) % R
if N < R * 3: raise SystemExit(f'only {len(cells)} tiles: the stream needs at least {R * 3} (record more stills, add mood images or use fewer rows)')
cells = cells[:N]; C = N // R  # a full grid; extras drop off the end
F = [feat(c) for c in cells]
D = [[math.sqrt(sum((F[i][k] - F[j][k]) ** 2 for k in range(96))) for j in range(N)] for i in range(N)]
def pairs(cell):
    r, c = divmod(cell, C); out = []
    for dr, dc, w in ((0, 1, 1), (0, -1, 1), (1, 0, .6), (-1, 0, .6), (1, 1, .3), (1, -1, .3), (-1, 1, .3), (-1, -1, .3)):
        rr, cc = r + dr, (c + dc) % C  # rows wrap: the stream is endless
        if 0 <= rr < R: out.append((rr * C + cc, w))
    return out
P = [pairs(i) for i in range(N)]
pos = list(range(N))
fc = (R // 2 - (1 if R % 2 == 0 else 0)) * C + C // 2
first = next((i for i, c in enumerate(cells) if c[1] == a.first), None)
if first is not None: i0 = pos.index(first); pos[i0], pos[fc] = pos[fc], pos[i0]
cost = lambda cell: sum(w * math.exp(-D[pos[cell]][pos[o]] / 260) for o, w in P[cell])
random.seed(2); T = 1.0
for _ in range(min(250000, N * 3000)):
    x, y = random.randrange(N), random.randrange(N)
    if x == y or fc in (x, y): continue
    before = cost(x) + cost(y); pos[x], pos[y] = pos[y], pos[x]; after = cost(x) + cost(y)
    if after > before and random.random() > math.exp((before - after) / max(T, 1e-4)): pos[x], pos[y] = pos[y], pos[x]
    T *= 0.99996
grid = [[cells[pos[r * C + c]] for c in range(C)] for r in range(R)]
json.dump(grid, open('stream.json', 'w'))
print(R, 'rows x', C, 'cols; first tile', cells[pos[fc]][1], '; closest neighbours', round(min(D[pos[r * C + c]][pos[r * C + (c + 1) % C]] for r in range(R) for c in range(C))))
