# فيل — elephant. Same footprint as the code-built elephant (height ~6, legs at x ±0.9, z ±1.25).
# True-size metaballs: every size below is the real surface size.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
SKIN, SKIN_D, BELLY, NAIL, INNER, TUSK = 0xa5b4c8, 0x8797ad, 0xc3cedb, 0xf2ecdf, 0xf7c6d0, 0xfffbf0
skin, skind, belly = hexrgb(SKIN), hexrgb(SKIN_D), hexrgb(BELLY)
M = mat('fur')
root = empty('root')
T = dict(true_size=True)

BY = 2.55
b = Blob('body', res=0.06, **T)
b.ellipsoid(0, BY, -0.15, 1.42, 1.3, 1.85)
b.ellipsoid(0, BY + 0.12, 0.75, 1.3, 1.22, 1.05)          # shoulders
body = b.mesh(1500)
paint(body, lambda p, n: mix(mix(skin, skind, smooth(0.6, 1.0, n.y) * 0.25), belly, smooth(-0.1, -0.8, n.y) * 0.6))
set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

# legs: thick round pillars, a wider foot and cream toenails at the front
for (sx, sz, nm) in ((1, 1, 'leg_FL'), (-1, 1, 'leg_FR'), (1, -1, 'leg_BL'), (-1, -1, 'leg_BR')):
    x, z = sx * 0.88, sz * 1.25
    L = Blob(nm, res=0.05, **T)
    L.capsule((x, BY - 0.5, z), (x, 0.55, z), 0.5)
    L.ellipsoid(x, 0.36, z + 0.04, 0.56, 0.32, 0.56)
    leg = L.mesh(360)
    def leg_col(p, n, x=x, z=z):
        a = math.atan2(p.x - x, p.z - z)
        nails = smooth(0.55, 0.38, p.y) * smooth(0.1, 0.25, p.y) * (0.5 + 0.5 * math.cos(a * 5)) * smooth(1.2, 0.5, abs(a))
        return mix(skin, hexrgb(NAIL), smooth(0.35, 0.6, nails))
    paint(leg, leg_col); set_mat(leg, M); pivot(leg, x, BY - 0.5, z); parent_keep(leg, root)

# head: big domed head low in front of the shoulders
HX, HY, HZ = 0, 3.75, 2.15
h = Blob('head', res=0.05, **T)
h.ellipsoid(HX, HY, HZ, 1.08, 1.0, 0.95)
h.ellipsoid(0, HY + 0.38, HZ + 0.12, 0.85, 0.62, 0.7)     # forehead dome
h.ellipsoid(0, HY - 0.45, HZ + 0.7, 0.42, 0.42, 0.4)      # trunk root
head = h.mesh(1300)
paint(head, lambda p, n: mix(skin, skind, smooth(0.7, 1.0, n.y) * 0.2))
tusks = []
for s in (1, -1):
    tk = Blob('tusk', res=0.025, **T)
    tk.tube([(s * 0.36, HY - 0.6, HZ + 0.88), (s * 0.42, HY - 0.85, HZ + 1.05), (s * 0.38, HY - 0.9, HZ + 1.25)], 0.14, 0.09, segs=3)
    tu = tk.mesh(160); flat(tu, TUSK); tusks.append(tu)
cheeks = [flat(uv_sphere('cheek', s * 0.66, HY - 0.25, HZ + 0.72, 0.16, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
head = join([head] + tusks + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, HY - 0.3, HZ - 0.6); parent_keep(head, root)

# ears: big soft fans with pink fronts, hinged at the side of the head so they flap
for s, nm in ((1, 'ear_L'), (-1, 'ear_R')):
    ex, ey, ez = s * 1.18, HY + 0.1, HZ - 0.45
    e = Blob(nm, res=0.04, **T)
    e.ellipsoid(ex, ey, ez, 0.8, 0.95, 0.12, rot=(0, -s * 0.5, 0))
    ear = e.mesh(320)
    def ear_col(p, n, ex=ex, ey=ey):
        front = smooth(0.0, 0.4, n.z)
        r = ((p.y - ey) ** 2 / 0.95 + (p.x - ex) ** 2 / 0.7) ** 0.5
        return mix(skin, hexrgb(INNER), front * smooth(0.85, 0.55, r))
    paint(ear, ear_col); set_mat(ear, M); pivot(ear, s * 0.82, ey, ez + 0.25); parent_keep(ear, head)

# trunk: 6 nested segments (trunk_0 at the root ... trunk_5 at the tip), a gentle forward curl at the end
pts = [Vector((0, HY - 0.5, HZ + 0.95))]
for k in range(6): pts.append(pts[-1] + Vector((0, -0.36 + max(0, k - 3) * 0.1, 0.07 + max(0, k - 3) * 0.07)))
tb = Blob('trunk', res=0.03, **T)
tb.chain([tuple(p) for p in pts], 0.2, 0.13)                       # one smooth tapered tube...
tb.ellipsoid(pts[-1].x, pts[-1].y - 0.02, pts[-1].z + 0.03, 0.2, 0.15, 0.2)   # ...with a soft rounded tip
trunk = tb.mesh(1000)
crease = lambda q: sum(math.exp(-((q.y - yy) / 0.035) ** 2) for yy in (pts[2].y, pts[3].y + 0.02))
set_mat(trunk, M)
segs = split_chain(trunk, pts, ['trunk_%d' % k for k in range(6)])   # trunk_0 at the root ... trunk_5 at the tip
parent = head
for k, sg in enumerate(segs):
    paint(sg, lambda q, n: mix(mix(skin, skind, 0.1 + 0.25 * crease(q)), belly, smooth(0.0, -0.6, n.z) * 0.35))
    pivot(sg, pts[k].x, pts[k].y, pts[k].z); parent_keep(sg, parent); parent = sg
eye_on('eye_L', head, 0.4, HY + 0.12, 0.33, yaw=0.28, sink=0.35)
eye_on('eye_R', head, -0.4, HY + 0.12, 0.33, yaw=-0.28, sink=0.35)

t = Blob('tail', res=0.025, **T)
t.tube([(0, BY + 0.55, -1.95), (0, BY + 0.05, -2.2), (0, BY - 0.6, -2.25)], 0.06, 0.05, segs=3)
t.ellipsoid(0, BY - 0.75, -2.25, 0.1, 0.16, 0.1)
tail = t.mesh(200); paint(tail, lambda p, n: mix(skin, hexrgb(0x5c677d), smooth(BY - 0.55, BY - 0.68, p.y)))
set_mat(tail, M); pivot(tail, 0, BY + 0.55, -1.95); parent_keep(tail, root)

export(root, os.path.join(OUT, 'elephant.glb'))
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'elephant.png'), root)
