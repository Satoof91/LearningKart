# أسد — lion. Same footprint as the code-built lion (height ~3.9, legs at x ±0.62, z ±1.0).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
FUR, CREAM, MANE, MANE2, MANE3, PAW, NOSE, INNER = 0xf2b84b, 0xffe6b3, 0xc4651c, 0xe48f32, 0x9c4a16, 0xffefcc, 0x4a2a22, 0xffb3c1
fur, cream = hexrgb(FUR), hexrgb(CREAM)
M = mat('fur')
root = empty('root')

# ---- body: chunky, rounded, fuller chest ----
BY = 1.5
def body_col(p, n):
    belly = smooth(0.0, -0.75, n.y)
    chest = smooth(0.7, 1.45, p.z) * smooth(BY + 0.4, BY - 0.3, p.y)
    back = smooth(0.75, 1.0, n.y) * 0.15
    return mix(mix(fur, (0.86, 0.6, 0.24), back), cream, max(belly, chest))
b = Blob('body', res=0.06)
b.ellipsoid(0, BY, 0.0, 1.02, 0.9, 1.4)
b.ball(0, BY + 0.12, 0.8, 0.95)
b.ball(0, BY - 0.05, -0.8, 0.9)
body = b.mesh(1300); paint(body, body_col); set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

# ---- legs: short, chubby, big round paws; origin at the hip ----
for (sx, sz, nm) in ((1, 1, 'leg_FL'), (-1, 1, 'leg_FR'), (1, -1, 'leg_BL'), (-1, -1, 'leg_BR')):
    x, z = sx * 0.6, sz * 0.98
    L = Blob(nm, res=0.05)
    L.capsule((x, BY - 0.2, z), (x, 0.42, z + 0.02), 0.42)
    L.ellipsoid(x, 0.27, z + 0.14, 0.4, 0.27, 0.48)
    leg = L.mesh(300)
    paint(leg, lambda p, n: mix(fur, hexrgb(PAW), smooth(0.5, 0.28, p.y)))
    set_mat(leg, M); pivot(leg, x, BY - 0.2, z); parent_keep(leg, root)

# ---- head: big round head (cute proportions), muzzle pads, chin ----
HX, HY, HZ = 0, 2.85, 1.5
h = Blob('head', res=0.05)
h.ellipsoid(HX, HY, HZ, 1.0, 0.92, 0.85)
PADS = [Vector((0.24, HY - 0.33, HZ + 0.74)), Vector((-0.24, HY - 0.33, HZ + 0.74)), Vector((0, HY - 0.52, HZ + 0.56))]
for c, r in zip(PADS, (0.36, 0.36, 0.27)): h.ball(c.x, c.y, c.z, r)
h.ball(0, HY + 0.02, HZ + 0.7, 0.24)           # bridge of the nose
head = h.mesh(1100)
paint(head, lambda p, n: mix(fur, cream, smooth(0.44, 0.3, min((p - c).length for c in PADS))))

# ---- mane: a deep, fluffy frame of rounded tufts that wraps back around the head ----
m = Blob('mane', res=0.06)
N = 20
# a hood of tufts: points on a shell around the head, everywhere except the face
golden = math.pi * (3 - math.sqrt(5)); K = 70
for k in range(K):
    yy = 1 - 2 * (k + 0.5) / K; rad = math.sqrt(1 - yy * yy); th = golden * k
    d = Vector((math.cos(th) * rad, yy, math.sin(th) * rad))      # unit direction (x, y, z)
    if d.z > 0.0: continue                                         # leave the face open
    R = 0.92 + 0.06 * math.cos(5 * th)
    m.ball(HX + d.x * R * 1.02, HY + 0.02 + d.y * R * 0.98, HZ - 0.1 + d.z * R * 0.95, 0.4)
# a ring of bigger tufts framing the face from the front
for k in range(N):
    t = k / N * math.tau
    m.ellipsoid(HX + math.cos(t) * 1.02, HY + 0.02 + math.sin(t) * 0.96, HZ - 0.08, 0.38, 0.3, 0.42, rot=(0, 0, t))
mane = m.mesh(1200)
def mane_col(p, n):
    a = math.atan2(p.y - HY, p.x - HX); r = ((p.x - HX) ** 2 + (p.y - HY) ** 2) ** 0.5
    tuft = 0.5 + 0.5 * math.cos(a * N)
    c = mix(hexrgb(MANE), hexrgb(MANE2), tuft * 0.55)
    return mix(c, hexrgb(MANE3), smooth(1.05, 1.55, r) * 0.55 + smooth(-0.2, -0.8, n.z) * 0.25)
paint(mane, mane_col)

nose = uv_sphere('nose', 0, HY - 0.1, HZ + 1.0, 0.17, 1.25, 0.78, 0.8, 12, 8); flat(nose, NOSE)
mouth = cone('mouth', (0, HY - 0.25, HZ + 0.97), (0, HY - 0.46, HZ + 0.9), 0.035, 0.035, 6); flat(mouth, NOSE)
cheeks = [flat(uv_sphere('cheek', s * 0.56, HY - 0.22, HZ + 0.62, 0.14, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
head = join([head, mane, nose, mouth] + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, 2.2, 0.95)          # neck: nodding and turning happen here
parent_keep(head, root)

# ---- ears: round, in front of the mane on top of the head ----
for s, nm in ((1, 'ear_L'), (-1, 'ear_R')):
    ex, ey, ez = s * 0.62, HY + 0.8, HZ + 0.18
    e = Blob(nm, res=0.04); e.ellipsoid(ex, ey, ez, 0.31, 0.3, 0.15)
    ear = e.mesh(160)
    paint(ear, lambda p, n, s=s, ex=ex, ey=ey: mix(fur, hexrgb(INNER), smooth(0.3, 0.8, n.z) * smooth(0.2, 0.08, ((p.x - ex) ** 2 + (p.y - ey) ** 2) ** 0.5)))
    set_mat(ear, M); pivot(ear, ex, ey - 0.2, ez); parent_keep(ear, head)

# ---- eyes: big and friendly, slightly apart, looking forward ----
eye('eye_L', head, 0.33, HY + 0.18, HZ + 0.72, 0.2, yaw=0.2)
eye('eye_R', head, -0.33, HY + 0.18, HZ + 0.72, 0.2, yaw=-0.2)

# ---- tail: rises from the rump in a soft curve to a dark tuft; origin at the root ----
t = Blob('tail', res=0.04)
t.chain([(0, BY + 0.3, -1.3), (0, BY + 0.05, -1.95), (0, BY + 0.3, -2.45), (0, BY + 0.8, -2.62)], 0.13, 0.1)
t.ellipsoid(0, BY + 1.0, -2.64, 0.25, 0.3, 0.25)
tail = t.mesh(300)
paint(tail, lambda p, n: mix(fur, hexrgb(MANE3), smooth(BY + 0.72, BY + 0.85, p.y)))
set_mat(tail, M); pivot(tail, 0, BY + 0.3, -1.3); parent_keep(tail, root)

info = export(root, os.path.join(OUT, 'lion.glb'))
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'lion.png'), root)
