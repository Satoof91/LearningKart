# زرافة — giraffe, chibi proportions to match the family (big head, short sturdy legs, shorter neck).
# True-size metaballs: every size below is the real surface size.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
COAT, PATCH, BELLY, HOOF, MANE, OSSI, MUZZLE, INNER = 0xffd88a, 0xc0661f, 0xfff1cf, 0x6b3e1a, 0x9a5420, 0x6b3e1a, 0xfff1cf, 0xffb3a7
coat, patch, belly = hexrgb(COAT), hexrgb(PATCH), hexrgb(BELLY)
M = mat('fur')
root = empty('root')
T = dict(true_size=True)

# crisp rounded patches: Voronoi cells, shrunk so a clear cream line runs between them
random.seed(11)
PTS = [Vector((random.uniform(-1.4, 1.4), random.uniform(0.0, 6.6), random.uniform(-1.8, 2.6))) for _ in range(260)]
def patchiness(p):
    ds = sorted(((p - c).length for c in PTS))[:2]
    return smooth(0.05, 0.08, ds[1] - ds[0])
def coat_col(p, n):
    c = mix(coat, patch, patchiness(Vector((p.x, p.y, p.z))))
    return mix(c, belly, smooth(-0.15, -0.7, n.y))

BY = 2.05
b = Blob('body', res=0.04, **T)
b.ellipsoid(0, BY, -0.1, 0.9, 0.8, 1.15)
b.ellipsoid(0, BY + 0.15, 0.45, 0.82, 0.8, 0.75)                 # chest rises into the neck
body = b.mesh(3000); paint(body, coat_col); set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

for (sx, sz, nm) in ((1, 1, 'leg_FL'), (-1, 1, 'leg_FR'), (1, -1, 'leg_BL'), (-1, -1, 'leg_BR')):
    x, z = sx * 0.48, sz * 0.7
    L = Blob(nm, res=0.035, **T)
    L.capsule((x, BY - 0.3, z), (x, 0.35, z), 0.3)
    L.ellipsoid(x, 0.2, z + 0.04, 0.3, 0.2, 0.33)                  # hoof
    leg = L.mesh(320)
    paint(leg, lambda p, n: mix(mix(coat, coat_col(p, n), smooth(0.9, 1.3, p.y)), hexrgb(HOOF), smooth(0.36, 0.3, p.y)))
    set_mat(leg, M); pivot(leg, x, BY - 0.3, z); parent_keep(leg, root)

# neck + head are one part (they nod together). Neck grows smoothly out of the chest.
NB = Vector((0, BY + 0.45, 0.6)); NT = Vector((0, 4.45, 1.15))
HX, HY, HZ = 0, 4.95, 1.3
n = Blob('head', res=0.04, **T)
n.chain([tuple(NB), tuple(NB.lerp(NT, 0.5) + Vector((0, 0, -0.05))), tuple(NT)], 0.36, 0.3)
n.ellipsoid(HX, HY, HZ, 0.82, 0.75, 0.8)
n.ellipsoid(HX, HY - 0.28, HZ + 0.62, 0.55, 0.45, 0.5)            # muzzle
head = n.mesh(2200)
MZ = Vector((HX, HY - 0.3, HZ + 0.72))
def head_col(p, nn):
    c = coat_col(p, nn) if p.y < HY - 0.7 else coat               # clean face, patches on the neck
    return mix(c, hexrgb(MUZZLE), smooth(0.55, 0.4, (p - MZ).length))
paint(head, head_col)
# soft tufted mane ridge down the back of the neck
dirn = (NT - NB).normalized(); back = Vector((0, dirn.z, -dirn.y))
mane = Blob('mane', res=0.025, **T)
for k in range(7):
    t = 0.08 + k * 0.14; q = NB.lerp(NT, t) + back * (0.5 - t * 0.08)
    mane.ellipsoid(q.x, q.y, q.z, 0.12, 0.17, 0.14, rot=(-0.4, 0, 0))
mn = mane.mesh(400); flat(mn, MANE)
nostrils = [flat(uv_sphere('nos', s * 0.17, HY - 0.2, HZ + 1.1, 0.055, 1, 0.7, 0.5, 8, 6), 0x5a3418) for s in (1, -1)]
smile = Blob('smile', res=0.015, **T)
for k in range(7):
    a = -0.6 + k * 0.2; smile.ball(math.sin(a) * 0.22, HY - 0.48 + (1 - math.cos(a)) * 0.25, HZ + 1.04 - abs(math.sin(a)) * 0.08, 0.025)
sm = smile.mesh(120); flat(sm, 0x7a3e16)
ossicones = []
for s in (1, -1):
    o = Blob('ossi', res=0.02, **T); o.capsule((s * 0.28, HY + 0.55, HZ - 0.15), (s * 0.33, HY + 0.95, HZ - 0.2), 0.08)
    o.ball(s * 0.33, HY + 1.0, HZ - 0.2, 0.15)
    oc = o.mesh(160); paint(oc, lambda p, nn: mix(coat, hexrgb(OSSI), smooth(HY + 0.86, HY + 0.9, p.y))); ossicones.append(oc)
cheeks = [flat(uv_sphere('cheek', s * 0.55, HY - 0.25, HZ + 0.5, 0.13, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
head = join([head, mn, sm] + nostrils + ossicones + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, BY + 0.5, 0.55); parent_keep(head, root)

for s, nm in ((1, 'ear_L'), (-1, 'ear_R')):
    ex, ey, ez = s * 0.78, HY + 0.32, HZ - 0.25
    e = Blob(nm, res=0.02, **T); e.ellipsoid(ex + s * 0.12, ey, ez, 0.28, 0.12, 0.16, rot=(0, 0, s * 0.4))
    ear = e.mesh(160)
    paint(ear, lambda p, nn: mix(coat, hexrgb(INNER), smooth(0.2, 0.7, nn.z)))
    set_mat(ear, M); pivot(ear, ex - s * 0.08, ey, ez); parent_keep(ear, head)

eye_on('eye_L', head, 0.36, HY + 0.12, 0.27, yaw=0.38, sink=0.35)
eye_on('eye_R', head, -0.36, HY + 0.12, 0.27, yaw=-0.38, sink=0.35)

t = Blob('tail', res=0.02, **T)
t.chain([(0, BY + 0.35, -1.2), (0, BY - 0.15, -1.38), (0, BY - 0.7, -1.42)], 0.04, 0.035)
t.ellipsoid(0, BY - 0.85, -1.42, 0.11, 0.2, 0.11)
tail = t.mesh(200); paint(tail, lambda p, nn: mix(coat, hexrgb(MANE), smooth(BY - 0.66, BY - 0.72, p.y)))
set_mat(tail, M); pivot(tail, 0, BY + 0.35, -1.2); parent_keep(tail, root)

export(root, os.path.join(OUT, 'giraffe.glb'))
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'giraffe.png'), root)
