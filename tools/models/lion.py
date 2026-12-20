# أسد — lion. Chibi family proportions: big head in a soft scalloped mane, chunky body, short legs.
# True-size metaballs: every size below is the real surface size.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
FUR, CREAM, MANE, MANE2, MANE3, PAW, NOSE, INNER = 0xf5bb4e, 0xffe6b3, 0xc4651c, 0xe08a30, 0x9c4a16, 0xffefcc, 0x4a2a22, 0xffb3c1
fur, cream = hexrgb(FUR), hexrgb(CREAM)
M = mat('fur')
root = empty('root')
T = dict(true_size=True)

# ---- body: chunky and rounded ----
BY = 1.3
def body_col(p, n):
    belly = smooth(0.0, -0.75, n.y)
    chest = smooth(0.6, 1.2, p.z) * smooth(BY + 0.3, BY - 0.3, p.y)
    return mix(fur, cream, max(belly, chest))
b = Blob('body', res=0.045, **T)
b.ellipsoid(0, BY, -0.05, 0.92, 0.82, 1.22)
b.ellipsoid(0, BY + 0.08, 0.5, 0.86, 0.8, 0.8)
body = b.mesh(1500); paint(body, body_col); set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

# ---- legs: short, chubby, big round paws; origin at the hip ----
for (sx, sz, nm) in ((1, 1, 'leg_FL'), (-1, 1, 'leg_FR'), (1, -1, 'leg_BL'), (-1, -1, 'leg_BR')):
    x, z = sx * 0.52, sz * 0.78
    L = Blob(nm, res=0.035, **T)
    L.capsule((x, BY - 0.25, z), (x, 0.3, z + 0.02), 0.3)
    L.ellipsoid(x, 0.2, z + 0.1, 0.33, 0.2, 0.38)
    leg = L.mesh(300)
    paint(leg, lambda p, n: mix(fur, hexrgb(PAW), smooth(0.38, 0.24, p.y)))
    set_mat(leg, M); pivot(leg, x, BY - 0.25, z); parent_keep(leg, root)

# ---- head: big round head, muzzle pads sunk into it ----
HX, HY, HZ = 0, 2.7, 1.15
h = Blob('head', res=0.035, **T)
h.ellipsoid(HX, HY, HZ, 0.86, 0.8, 0.76)
PADS = [Vector((0.19, HY - 0.3, HZ + 0.62)), Vector((-0.19, HY - 0.3, HZ + 0.62)), Vector((0, HY - 0.45, HZ + 0.54))]
for c, r in zip(PADS, (0.25, 0.25, 0.19)): h.ball(c.x, c.y, c.z, r)
head = h.mesh(1300)
paint(head, lambda p, n: mix(fur, cream, smooth(0.4, 0.28, min((p - c).length for c in PADS))))

# ---- mane: one soft dome behind the head and down onto the shoulders, scalloped by 10 big round tufts ----
m = Blob('mane', res=0.045, **T)
m.ellipsoid(HX, HY - 0.05, HZ - 0.5, 1.08, 1.04, 0.75)                  # the dome behind the face
m.ellipsoid(HX, HY - 0.55, HZ - 0.55, 0.95, 0.7, 0.65)                   # flowing down onto the shoulders
NT = 10
for k in range(NT):
    t = math.pi / 2 + k / NT * math.tau
    m.ellipsoid(HX + math.cos(t) * 0.98, HY - 0.05 + math.sin(t) * 0.94, HZ - 0.3, 0.36, 0.36, 0.34)
mane = m.mesh(1200)
def mane_col(p, n):
    a = math.atan2(p.y - HY, p.x - HX); r = ((p.x - HX) ** 2 + (p.y - HY) ** 2) ** 0.5
    c = mix(hexrgb(MANE), hexrgb(MANE2), (0.5 + 0.5 * math.cos((a - math.pi / 2) * NT)) * smooth(0.8, 1.2, r) * 0.6)
    return mix(c, hexrgb(MANE3), smooth(-0.2, -0.85, n.z) * 0.35)
paint(mane, mane_col)

nose = uv_sphere('nose', 0, HY - 0.13, HZ + 0.86, 0.14, 1.25, 0.78, 0.8, 12, 8); flat(nose, NOSE)
smile = Blob('smile', res=0.015, **T)
for k in range(9):
    a = -0.8 + k * 0.2; smile.ball(math.sin(a) * 0.17, HY - 0.42 + (1 - math.cos(a)) * 0.2 - (0.06 if abs(a) < 0.05 else 0), HZ + 0.8 - abs(math.sin(a)) * 0.07, 0.024)
sm = smile.mesh(140); flat(sm, NOSE)
cheeks = [flat(uv_sphere('cheek', s * 0.5, HY - 0.2, HZ + 0.56, 0.12, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
head = join([head, mane, nose, sm] + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, BY + 0.55, 0.75)          # neck: nodding and turning happen here
parent_keep(head, root)

# ---- ears: round, on top of the head, just in front of the mane ----
for s, nm in ((1, 'ear_L'), (-1, 'ear_R')):
    ex, ey, ez = s * 0.5, HY + 0.64, HZ + 0.2
    e = Blob(nm, res=0.025, **T); e.ellipsoid(ex, ey, ez, 0.24, 0.23, 0.11)
    ear = e.mesh(160)
    paint(ear, lambda p, n, ex=ex, ey=ey: mix(fur, hexrgb(INNER), smooth(0.3, 0.8, n.z) * smooth(0.16, 0.07, ((p.x - ex) ** 2 + (p.y - ey) ** 2) ** 0.5)))
    set_mat(ear, M); pivot(ear, ex, ey - 0.15, ez); parent_keep(ear, head)

# ---- eyes: big and friendly, set into the face ----
eye_on('eye_L', head, 0.3, HY + 0.12, 0.24, yaw=0.22, sink=0.35)
eye_on('eye_R', head, -0.3, HY + 0.12, 0.24, yaw=-0.22, sink=0.35)

# ---- tail: rises from the rump in a soft curve to a dark tuft; origin at the root ----
t = Blob('tail', res=0.025, **T)
t.chain([(0, BY + 0.2, -1.1), (0, BY - 0.05, -1.6), (0, BY + 0.2, -2.0), (0, BY + 0.62, -2.12)], 0.06, 0.05)
t.ellipsoid(0, BY + 0.8, -2.14, 0.17, 0.21, 0.17)
tail = t.mesh(300)
paint(tail, lambda p, n: mix(fur, hexrgb(MANE3), smooth(BY + 0.6, BY + 0.68, p.y)))
set_mat(tail, M); pivot(tail, 0, BY + 0.2, -1.1); parent_keep(tail, root)

info = export(root, os.path.join(OUT, 'lion.glb'))
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'lion.png'), root)
