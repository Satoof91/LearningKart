# بطة — duck. Same footprint as the code-built duck (body centre y ~1.3, height ~2.9 before the 1.1 game scale).
# Built with true-size metaballs: every size below is the real surface size.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'models')
reset()
BODY, BELLY, HEAD, WING, WING2, BILL, FEET = 0xfff1a8, 0xfffdf2, 0xffe066, 0xffd84d, 0xffbf2e, 0xff922b, 0xff9f1c
M = mat('fur')
root = empty('root')
T = dict(true_size=True)

BY = 1.25
b = Blob('body', res=0.04, **T)
b.ellipsoid(0, BY, -0.05, 0.82, 0.72, 1.0)
b.ellipsoid(0, BY - 0.08, 0.42, 0.66, 0.62, 0.62)                       # round chest
b.ellipsoid(0, BY + 0.28, -0.95, 0.32, 0.22, 0.4, rot=(-0.55, 0, 0))     # perky tail
body = b.mesh(1400)
paint(body, lambda p, n: mix(hexrgb(BODY), hexrgb(BELLY), smooth(0.1, -0.6, n.y) * 0.85))
set_mat(body, M); pivot(body, 0, BY, 0); parent_keep(body, root)

# wings: soft paddles lying on the body's sides, hinged at the shoulder so they flap
for s, nm in ((1, 'wing_L'), (-1, 'wing_R')):
    w = Blob(nm, res=0.03, **T)
    w.ellipsoid(s * 0.72, BY + 0.05, -0.2, 0.15, 0.42, 0.6, rot=(0.2, 0, -s * 0.12))
    w.ellipsoid(s * 0.7, BY - 0.08, -0.68, 0.12, 0.24, 0.3, rot=(0.55, 0, -s * 0.12))
    wing = w.mesh(300)
    paint(wing, lambda p, n: mix(hexrgb(WING), hexrgb(WING2), smooth(-0.2, -0.8, p.z) * 0.7))
    set_mat(wing, M); pivot(wing, s * 0.62, BY + 0.38, 0.1); parent_keep(wing, root)

# legs: short orange legs with three-toed webbed feet
for s, nm in ((1, 'leg_L'), (-1, 'leg_R')):
    x = s * 0.34
    L = Blob(nm, res=0.025, **T)
    L.capsule((x, BY - 0.5, 0.12), (x, 0.14, 0.16), 0.09)
    L.ellipsoid(x, 0.07, 0.36, 0.22, 0.06, 0.26)
    for k in (-1, 0, 1): L.ellipsoid(x + k * 0.13, 0.065, 0.58, 0.08, 0.05, 0.1)
    leg = L.mesh(200); flat(leg, FEET); set_mat(leg, M); pivot(leg, x, BY - 0.5, 0.12); parent_keep(leg, root)

# head: big round head on a short neck
HX, HY, HZ = 0, 2.3, 0.72
h = Blob('head', res=0.035, **T)
h.capsule((0, BY + 0.35, 0.45), (0, HY - 0.25, HZ - 0.05), 0.36)
h.ellipsoid(HX, HY, HZ, 0.6, 0.58, 0.58)
head = h.mesh(1100)
paint(head, lambda p, n: mix(hexrgb(BODY), hexrgb(HEAD), smooth(BY + 0.55, BY + 0.85, p.y)))
bl = Blob('bill', res=0.025, **T)
bl.ellipsoid(0, HY - 0.17, HZ + 0.66, 0.32, 0.09, 0.3)           # upper bill, wide and flat
bl.ellipsoid(0, HY - 0.27, HZ + 0.6, 0.27, 0.07, 0.25)           # lower bill
bill = bl.mesh(300); flat(bill, BILL)
cheeks = [flat(uv_sphere('cheek', s * 0.4, HY - 0.15, HZ + 0.42, 0.1, 1, 0.6, 0.4, 10, 6), 0xff9eb5) for s in (1, -1)]
tuft = Blob('tuft', res=0.02, **T)
for k, (dx, dz, tilt) in enumerate(((0.0, 0.05, -0.2), (0.07, -0.05, -0.5), (-0.07, -0.08, -0.7))):
    tuft.ellipsoid(HX + dx, HY + 0.62, HZ + dz, 0.05, 0.14, 0.05, rot=(tilt, 0, dx * 4))
tf = tuft.mesh(150); flat(tf, HEAD)
head = join([head, bill, tf] + cheeks, 'head'); set_mat(head, M)
pivot(head, 0, BY + 0.45, 0.45); parent_keep(head, root)

eye('eye_L', head, 0.27, HY + 0.12, HZ + 0.44, 0.17, yaw=0.35)
eye('eye_R', head, -0.27, HY + 0.12, HZ + 0.44, 0.17, yaw=-0.35)

# tail wiggle: a small separate feather tuft on the rump
t = Blob('tail', res=0.025, **T)
t.ellipsoid(0, BY + 0.5, -1.18, 0.2, 0.08, 0.22, rot=(-0.75, 0, 0))
tail = t.mesh(150); flat(tail, WING2); set_mat(tail, M); pivot(tail, 0, BY + 0.35, -0.95); parent_keep(tail, root)

export(root, os.path.join(OUT, 'duck.glb'), kind='bird')
preview(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview', 'duck.png'), root)
