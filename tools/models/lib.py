# Shared helpers for building LearningKart animals in Blender (run headless: blender -b -P <animal>.py).
# Everything is authored in GAME coordinates (x = animal's left, y = up, z = forward) and converted to
# Blender's (x, -z, y) here, so the glTF export (+Y up, -Y forward -> +Z) lands facing +Z in the game.
#
# Look: "soft toy". Bodies are metaball blobs (smooth, organic joins), converted to meshes, decimated to a
# triangle budget and painted with vertex colours (no textures, no UVs). Eyes are separate unlit meshes.
# Parts the game animates are separate objects whose origins sit at their pivots (see src/models.js).
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Matrix, Quaternion, Euler

def G(x, y, z):            # game coords -> Blender coords
    return Vector((x, -z, y))

def hexrgb(h):
    return ((h >> 16 & 255) / 255.0, (h >> 8 & 255) / 255.0, (h & 255) / 255.0)

def mix(a, b, t):
    t = max(0.0, min(1.0, t)); return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))

def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0))) if e1 != e0 else (1.0 if x >= e1 else 0.0)
    return t * t * (3 - 2 * t)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.objects, bpy.data.metaballs):
        for x in list(c): c.remove(x)

_count = [0]
def _link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob

# ---------------- metaball parts ----------------
class Blob:
    """one smooth part made of metaball elements, in game coordinates"""
    # A lone metaball element's surface sits at ~0.575 of its radius (field (1-d^2/r^2)^3 * stiffness 2 = threshold 0.6).
    # true_size=True scales elements so a lone ball / ellipsoid / capsule has exactly the size you give.
    def __init__(self, name, res=0.07, threshold=0.6, true_size=False):
        _count[0] += 1
        self.name = name; self.k = 1 / 0.575 if true_size else 1.0
        self.mb = bpy.data.metaballs.new('mb%s%d' % (name.replace('_', ''), _count[0]))
        self.mb.resolution = res; self.mb.render_resolution = res; self.mb.threshold = threshold
        self.ob = _link(bpy.data.objects.new('mb%s%d' % (name.replace('_', ''), _count[0]), self.mb))

    def ball(self, x, y, z, r, stiff=2.0, neg=False):
        e = self.mb.elements.new(type='BALL'); e.co = G(x, y, z); e.radius = r * self.k; e.stiffness = stiff; e.use_negative = neg; return e

    def ellipsoid(self, x, y, z, sx, sy, sz, r=1.0, rot=(0, 0, 0), stiff=2.0, neg=False):
        """sx, sy, sz = half sizes in game axes; rot = game euler (x, y, z) radians"""
        e = self.mb.elements.new(type='ELLIPSOID'); e.co = G(x, y, z); e.radius = r * self.k
        e.size_x, e.size_y, e.size_z = sx, sz, sy        # Blender y = game -z, Blender z = game y
        e.rotation = game_quat(rot); e.stiffness = stiff; e.use_negative = neg; return e

    def capsule(self, a, b, r, stiff=2.0):
        """a tube with round ends from game point a to b, radius r"""
        A, B = G(*a), G(*b); d = B - A; L = d.length
        e = self.mb.elements.new(type='CAPSULE'); e.co = (A + B) / 2; e.radius = r * self.k; e.size_x = L / 2; e.stiffness = stiff
        e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized()); return e

    def chain(self, pts, r0, r1=None, step=None, stiff=2.0):
        """a smooth tube through game points, radius going r0 -> r1 (balls along the path)"""
        r1 = r0 if r1 is None else r1
        P = [Vector(p) for p in pts]; total = sum((P[i + 1] - P[i]).length for i in range(len(P) - 1))
        step = step or min(r0, r1) * 0.45; n = max(2, int(total / step) + 1)
        for k in range(n + 1):
            s = total * k / n; acc = 0
            for i in range(len(P) - 1):
                seg = (P[i + 1] - P[i]).length
                if acc + seg >= s or i == len(P) - 2:
                    t = 0 if seg == 0 else min(1, (s - acc) / seg); p = P[i].lerp(P[i + 1], t); break
                acc += seg
            self.ball(p.x, p.y, p.z, r0 + (r1 - r0) * k / n, stiff)

    def tube(self, pts, r0, r1=None, segs=None, stiff=2.0):
        """a tube through game points made of a few capsules (true radius with true_size), radius r0 -> r1;
        the path is smoothed (Catmull-Rom) so bends stay round"""
        r1 = r0 if r1 is None else r1
        P = [Vector(p) for p in pts]
        def cr(t):
            n = len(P) - 1; f = min(n - 1e-6, max(0.0, t * n)); i = int(f); u = f - i
            p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n)]
            return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
        total = sum((P[i + 1] - P[i]).length for i in range(len(P) - 1))
        n = segs or max(1, min(8, int(total / (max(r0, r1) * 2.2)) + 1))
        Q = [cr(k / n) for k in range(n + 1)]
        for k in range(n):
            r = r0 + (r1 - r0) * (k + 0.5) / n
            self.capsule(tuple(Q[k]), tuple(Q[k + 1]), r, stiff)

    def mesh(self, tris=None):
        """convert to a mesh object (decimated to about `tris` triangles), smooth shaded"""
        dg = bpy.context.evaluated_depsgraph_get()
        ev = self.ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        ob = _link(bpy.data.objects.new(self.name, me))
        bpy.data.objects.remove(self.ob); bpy.data.metaballs.remove(self.mb)
        return finish(ob, tris)

def game_quat(rot):
    # game euler (rx, ry, rz) about game axes -> Blender quaternion
    gx, gy, gz = rot
    q = Quaternion((1, 0, 0), gx) @ Quaternion((0, 0, 1), gy) @ Quaternion((0, -1, 0), gz)
    return q

TRI_SCALE = 0.7     # one knob for the whole family's triangle budget (target: under ~6000 per animal)
def finish(ob, tris=None):
    if tris: tris = max(60, int(tris * TRI_SCALE))
    me = ob.data
    if tris and len(me.polygons):
        cur = sum(len(p.vertices) - 2 for p in me.polygons)
        if cur > tris:
            m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / cur
            dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
            ob.modifiers.clear(); old = ob.data; ob.data = me2; bpy.data.meshes.remove(old); me = me2
    for p in me.polygons: p.use_smooth = True
    return ob

# ---------------- simple primitives (for small hard parts: beaks, hooves, horns, eyes) ----------------
def uv_sphere(name, x, y, z, r, sx=1, sy=1, sz=1, seg=16, rings=10):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector((r * sx, r * sz, r * sy)), verts=bm.verts)   # game (x, y, z) sizes
    bmesh.ops.translate(bm, vec=G(x, y, z), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    ob = _link(bpy.data.objects.new(name, me)); return finish(ob)

def cone(name, a, b, r0, r1=0.0, seg=12):
    """a cone / truncated cone from game point a (radius r0) to b (radius r1)"""
    A, B = G(*a), G(*b); d = B - A
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=max(r1, 0.0001), depth=d.length)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bmesh.ops.rotate(bm, cent=Vector(), matrix=q.to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(A + B) / 2, verts=bm.verts)
    bm.to_mesh(me); bm.free()
    ob = _link(bpy.data.objects.new(name, me)); return finish(ob)

def deform(ob, fn):
    """move every vertex: fn(game_vec) -> game_vec"""
    for v in ob.data.vertices:
        g = Vector((v.co.x, v.co.z, -v.co.y)); n = fn(g); v.co = G(n.x, n.y, n.z)
    ob.data.update()

# ---------------- colour ----------------
def paint(ob, fn):
    """vertex colours: fn(pos, normal) -> (r, g, b) in 0..1 (sRGB), both in game coordinates"""
    me = ob.data
    if not me.color_attributes.get('Col'): me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
    ca = me.color_attributes['Col']; me.color_attributes.active_color = ca
    bpy.context.view_layer.update(); W = ob.matrix_world; R = W.to_3x3().normalized()
    for v in me.vertices:
        w = W @ v.co; nn = (R @ v.normal).normalized()
        p = Vector((w.x, w.z, -w.y)); n = Vector((nn.x, nn.z, -nn.y))
        c = fn(p, n); ca.data[v.index].color_srgb = (c[0], c[1], c[2], 1.0)
    return ob

def flat(ob, h):
    c = hexrgb(h); return paint(ob, lambda p, n: c)

MATS = {}
def mat(name, unlit=False):
    """'fur' (white base, vertex colours, cartoon shaded in game) or 'unlit_*' (eye parts)"""
    key = name
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    if bsdf is None:
        bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.get('Material Output') or nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs['Roughness'].default_value = 0.8
    if not unlit:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    MATS[key] = m; return m

def set_mat(ob, m):
    ob.data.materials.clear(); ob.data.materials.append(m); return ob

def unlit(ob, h, name):
    m = bpy.data.materials.get(name) or mat(name, unlit=True)
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*[c ** 2.2 for c in hexrgb(h)], 1)
    return set_mat(ob, m)

def join(obs, name):
    """join meshes into one object (one draw call per material)"""
    obs = [o for o in obs if o]
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join(); obs[0].name = name; obs[0].data.name = name
    return obs[0]

# ---------------- hierarchy ----------------
def empty(name, x=0, y=0, z=0, parent=None):
    ob = _link(bpy.data.objects.new(name, None)); ob.location = G(x, y, z)
    if parent: parent_keep(ob, parent)
    return ob

def pivot(ob, x, y, z):
    """move the object's origin to game point (x, y, z) without moving its geometry"""
    P = G(x, y, z)
    bpy.context.view_layer.update()
    W = ob.matrix_world.copy(); Pl = W.inverted() @ P
    ob.data.transform(Matrix.Translation(-Pl)); ob.matrix_world = W @ Matrix.Translation(Pl); bpy.context.view_layer.update(); return ob

def parent_keep(child, parent):
    bpy.context.view_layer.update()
    w = child.matrix_world.copy(); child.parent = parent; child.matrix_world = w; return child

def eye(name, parent, x, y, z, r, iris=0x1b1b1b, yaw=0.0, pupil=0.62, shine=True):
    """big cute eye: white, dark iris and a shine, grouped under an empty at the eye centre (blink = scale y)"""
    g = empty(name, x, y, z)
    fx, fz = math.sin(yaw), math.cos(yaw)
    w = uv_sphere(name + '_w', x, y, z, r, 1, 1.08, 0.7); unlit(w, 0xffffff, 'unlit_eye_white')
    pz = r * 0.42
    i = uv_sphere(name + '_i', x + fx * pz, y - r * 0.05, z + fz * pz, r * pupil, 1, 1.1, 0.6); unlit(i, iris, 'unlit_eye_iris')
    parts = [w, i]
    if shine:
        s = uv_sphere(name + '_s', x + fx * r * 0.75 + fz * r * 0.22, y + r * 0.25, z + fz * r * 0.75 - fx * r * 0.22, r * 0.2, 1, 1, 0.5, 8, 6); unlit(s, 0xffffff, 'unlit_eye_white')
        parts.append(s)
    if abs(yaw) > 1e-4:
        for o in parts:
            o.data.transform(Matrix.Translation(G(x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Translation(-G(x, y, z)))
    for o in parts: parent_keep(o, g)
    if parent: parent_keep(g, parent)
    return g

def split_chain(ob, pts, names, overlap=0.06):
    """cut one smooth mesh into len(pts)-1 pieces with planes through the inner joints pts[1..-2]
    (plane normal = mean path direction there). Pieces share their cut edges exactly, so the chain looks seamless
    at rest. Returns the new objects (the source is removed). pts are game coordinates."""
    import bmesh
    bpy.context.view_layer.update()
    P = [Vector(p) for p in pts]; out = []
    Wi = ob.matrix_world.inverted()
    for k, nm in enumerate(names):
        bm = bmesh.new(); bm.from_mesh(ob.data)
        for j, keep_after in ((k, True), (k + 1, False)):
            if j == 0 or j == len(P) - 1: continue
            d = ((P[j] - P[j - 1]).normalized() + (P[j + 1] - P[j]).normalized()).normalized()
            co = Wi @ G(*(P[j] + d * (-overlap if keep_after else overlap))); no = (Wi.to_3x3() @ (G(*(P[j] + d)) - G(*P[j]))).normalized()
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_inner=keep_after, clear_outer=not keep_after)
        me = bpy.data.meshes.new(nm); bm.to_mesh(me); bm.free()
        for poly in me.polygons: poly.use_smooth = True
        o = bpy.data.objects.new(nm, me); bpy.context.collection.objects.link(o)
        o.matrix_world = ob.matrix_world.copy()
        for m in ob.data.materials: o.data.materials.append(m)
        out.append(o)
    bpy.data.objects.remove(ob, do_unlink=True)
    return out

def surface_z(ob, x, y, z_from=50.0):
    """game z where a ray going backwards (-z) from (x, y, z_from) first hits the object's surface"""
    bpy.context.view_layer.update()
    W = ob.matrix_world; Wi = W.inverted()
    o = Wi @ G(x, y, z_from); d = (Wi.to_3x3() @ (G(x, y, z_from - 1) - G(x, y, z_from))).normalized()
    ok, loc, nrm, idx = ob.ray_cast(o, d)
    if not ok: return None
    w = W @ loc; return -w.y

def eye_on(name, head, x, y, r, yaw=0.0, sink=0.4, **kw):
    """an eye placed on the head's surface at (x, y): its centre sits r*sink behind the surface"""
    z = surface_z(head, x, y)
    if z is None: raise RuntimeError('eye %s misses the head' % name)
    return eye(name, head, x, y, z - r * sink, r, yaw=yaw, **kw)

# ---------------- checks, export, preview ----------------
def stats(root):
    tris = 0; mats = set(); parts = []
    for o in [root] + list(root.children_recursive):
        if o.type == 'MESH':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
            for m in o.data.materials: mats.add(m.name)
        parts.append(o.name)
    return tris, sorted(mats), parts

def bounds(root):
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for o in [root] + list(root.children_recursive):
        if o.type != 'MESH': continue
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            g = Vector((w.x, w.z, -w.y))
            lo = Vector(map(min, lo, g)); hi = Vector(map(max, hi, g))
    return lo, hi

def export(root, path, kind='quad'):
    root['kind'] = kind
    lo, hi = bounds(root)
    if abs(lo.y) > 0.005:                 # stand exactly on the ground (y = 0)
        root.location.z -= lo.y; bpy.context.view_layer.update(); lo, hi = bounds(root)
    root['height'] = round(hi.y, 3)
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root] + list(root.children_recursive): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_extras=True, export_animations=False,
                              export_vertex_color='ACTIVE', export_normals=True, export_texcoords=False,
                              export_materials='EXPORT', export_cameras=False, export_lights=False)
    tris, mats, parts = stats(root)
    info = dict(file=os.path.basename(path), bytes=os.path.getsize(path), tris=tris, materials=mats, parts=parts,
                size=[round(hi.x - lo.x, 2), round(hi.y, 2), round(hi.z - lo.z, 2)], ground=round(lo.y, 3))
    print('MODEL', json.dumps(info))
    return info

def preview(path, root, views=((0, 'front'), (90, 'left'), (35, 'three-quarter'), (180, 'back')), size=420):
    """renders a 2x2 sheet of the model (Workbench, vertex colours) for review"""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_cavity = False; sh.show_shadows = False
    sh.show_specular_highlight = True
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.film_transparent = False
    sc.world = sc.world or bpy.data.worlds.new('w')
    lo, hi = bounds(root); c = (lo + hi) / 2; R = max(hi - lo) * 1.25
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); _link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = R
    out = []
    for deg, label in views:
        a = math.radians(deg)
        pos = Vector((c.x + math.sin(a) * 30, c.y + 30 * math.tan(math.radians(14)), c.z + math.cos(a) * 30))
        cam.location = G(pos.x, pos.y, pos.z)
        d = G(c.x, c.y, c.z) - cam.location
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        f = path.replace('.png', '_%s.png' % label); sc.render.filepath = f
        bpy.ops.render.render(write_still=True); out.append(f)
    return out
