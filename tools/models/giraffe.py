# زرافة — giraffe. Same footprint as the code-built giraffe (height ~8, body centre y 3.6, legs at x ±0.6, z ±0.87).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
COAT, PATCH, BELLY, HOOF, MANE, OSSI, MUZZLE, INNER = 0xffd166, 0xc96f1e, 0xfff0c2, 0x6b3e1a, 0x8a4b17, 0x6b3e1a, 0xffe3a3, 0xffb3a7
coat, patch, belly = hexrgb(COAT), hexrgb(PATCH), hexrgb(BELLY)
M = mat('fur')
root = empty('root')

# giraffe patches: rounded cells (Voronoi) with light coat lines between them
random.seed(7)
PTS = [Vector((random.uniform(-1.6, 1.6), random.uniform(0.0, 8.4), random.uniform(-2.0, 2.6))) for _ in range(200)]
def cells(p, scale=1.0):
    q = p / scale
    ds = sorted(((q - c).length for c in PTS))[:2]
    return smooth(0.07, 0.13, ds[1] - ds[0])          # 1 inside a patch, 0 on the lines
def coat_col(p, n, scale=0.55, under=True):
    c = mix(coat, patch, cells(Vector((p.x, p.y, p.z)) * (1 / scale) * 0.55))
    if under: c = mix(c, belly, smooth(-0.2, -0.8, n.y) * 0.85)
    return c

BY = 3.5
T = dict(true_size=True)
b = Blob('body', res=0.05, **T)
b.ellipsoid(0, BY, 0.0, 0.85, 0.78, 1.2)
b.ellipsoid(0, BY + 0.2, 0.55, 0.78, 0.75, 0.72)      # high shoulders
body = b.mesh(2200); paint(body, coat_col); set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

for (sx, sz, nm) in ((1, 1, 'leg_FL'), (-1, 1, 'leg_FR'), (1, -1, 'leg_BL'), (-1, -1, 'leg_BR')):
    x, z = sx * 0.5, sz * 0.82
    L = Blob(nm, res=0.035, **T)
    L.capsule((x, BY - 0.35, z), (x, 1.6, z), 0.24)          # upper leg
    L.capsule((x, 1.6, z), (x, 0.4, z), 0.17)                # lower leg
    L.ellipsoid(x, 1.6, z, 0.2, 0.17, 0.2)                    # knee
    L.ellipsoid(x, 0.2, z + 0.03, 0.22, 0.2, 0.25)            # hoof
    leg = L.mesh(340)
    paint(leg, lambda p, n: mix(coat_col(p, n, 0.45, False), hexrgb(HOOF), smooth(0.4, 0.32, p.y)))
    set_mat(leg, M); pivot(leg, x, BY - 0.35, z); parent_keep(leg, root)

# neck + head as one part (the neck nods with the head): long neck leaning forward, mane along the back
NB = Vector((0, BY + 0.35, 0.8)); NT = Vector((0, 6.9, 1.75))
n = Blob('head', res=0.045, **T)
n.chain([tuple(NB), tuple(NB.lerp(NT, 0.5) + Vector((0, 0, -0.06))), tuple(NT)], 0.4, 0.27)
HX, HY, HZ = 0, 7.25, 1.95
n.ellipsoid(HX, HY, HZ, 0.58, 0.55, 0.62)
n.ellipsoid(HX, HY - 0.16, HZ + 0.55, 0.36, 0.32, 0.4)        # muzzle
head = n.mesh(2200)
MZ = Vector((HX, HY - 0.16, HZ + 0.62))
paint(head, lambda p, n: mix(coat_col(p, n, 0.5) if p.y < HY - 0.3 else coat, hexrgb(MUZZLE), smooth(0.4, 0.26, (p - MZ).length)))
mane = Blob('mane', res=0.03, **T)
dirn = (NT - NB).normalized(); back = Vector((0, dirn.z, -dirn.y))
mane.chain([tuple(NB + back * 0.5 + dirn * 0.4), tuple(NB.lerp(NT, 0.5) + back * 0.42), tuple(NT + back * 0.33 + dirn * 0.1)], 0.07, 0.055)
mn = mane.mesh(300); flat(mn, MANE)
nostrils = [flat(uv_sphere('nos', s * 0.14, HY - 0.08, HZ + 0.94, 0.045, 1, 0.7, 0.5, 8, 6), 0x5a3418) for s in (1, -1)]
ossicones = []
for s in (1, -1):
    o = Blob('ossi', res=0.02, **T); o.capsule((s * 0.2, HY + 0.3, HZ - 0.12), (s * 0.24, HY + 0.72, HZ - 0.16), 0.06)
    o.ball(s * 0.24, HY + 0.76, HZ - 0.16, 0.1)
    oc = o.mesh(150); paint(oc, lambda p, n: mix(coat, hexrgb(OSSI), smooth(HY + 0.62, HY + 0.68, p.y))); ossicones.append(oc)
cheeks = [flat(uv_sphere('cheek', s * 0.38, HY - 0.12, HZ + 0.38, 0.09, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
head = join([head, mn] + nostrils + ossicones + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, BY + 0.4, 0.75); parent_keep(head, root)

for s, nm in ((1, 'ear_L'), (-1, 'ear_R')):
    ex, ey, ez = s * 0.58, HY + 0.24, HZ - 0.2
    e = Blob(nm, res=0.02, **T); e.ellipsoid(ex + s * 0.1, ey, ez, 0.22, 0.08, 0.11, rot=(0, 0, s * 0.35))
    ear = e.mesh(140)
    paint(ear, lambda p, n: mix(coat, hexrgb(INNER), smooth(0.2, 0.7, n.z)))
    set_mat(ear, M); pivot(ear, ex - s * 0.06, ey, ez); parent_keep(ear, head)

eye_on('eye_L', head, 0.32, HY + 0.14, 0.2, yaw=0.45, sink=0.3)
eye_on('eye_R', head, -0.32, HY + 0.14, 0.2, yaw=-0.45, sink=0.3)

t = Blob('tail', res=0.02, **T)
t.tube([(0, BY + 0.3, -1.25), (0, BY - 0.4, -1.45), (0, BY - 1.1, -1.5)], 0.05, 0.04, segs=3)
t.ellipsoid(0, BY - 1.25, -1.5, 0.09, 0.18, 0.09)
tail = t.mesh(200); paint(tail, lambda p, n: mix(coat, hexrgb(MANE), smooth(BY - 1.05, BY - 1.12, p.y)))
set_mat(tail, M); pivot(tail, 0, BY + 0.3, -1.25); parent_keep(tail, root)
export(root, os.path.join(OUT, 'giraffe.glb'))
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'giraffe.png'), root)
