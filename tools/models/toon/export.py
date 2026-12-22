# Turns a cartoon animal (.blend made by the learningkart-review/*-blender scripts) into a light game model:
#   <out>/<id>.glb   parts body/head/tail/ear_*/wing_*/trunk/eye_*, origins at their pivots, one shared UV atlas
#   <out>/<id>.webp  baked colours (flat paint, no light: the game adds the two-tone shading and the ink outline)
# blender -b --factory-startup --python export.py -- <out dir> <id>=<file.blend> [<id>=<file.blend> ...]
import bpy, sys, os, re, math, numpy as np
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--') + 1:]; OUT = argv[0]; SIZE = 1024
TRIS = dict(body=2600, head=4200, tail=500, ear=260, wing=420, trunk=600, eye=130); TAILS = dict(peacock=4200, fox=700, wolf=700); HEADS = dict(lion=7600, tiger=5400, fox=5000, wolf=5400, sheep=5000, llama=5000, unicorn=6000, yak=6000, zebra=5200, jaguar=4600, iguana=4600); BODIES = dict(yak=6000, unicorn=3400, zebra=3400)
def group(n):
    b = re.sub(r'\.\d+$', '', n); side = 1 if n.endswith('.001') else 0
    if b == 'Eye': return 'eye_%d' % side
    if b == 'Ear': return 'ear_%d' % side
    if b.startswith('Wing'): return 'wing_%d' % side
    if b == 'Trunk': return 'trunk'
    if b.startswith('Tail'): return 'tail'
    if b in ('Body', 'Ruff', 'Wool', 'Feet', 'NeckMane', 'HumpTuft', 'Throat', 'Shell', 'Ridge'): return 'body'
    return 'head'
def V(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def only(objs, active=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = active or objs[0]
def albedo(m):                      # rewire a cartoon material so that it gives out its plain paint
    nt = m.node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION'); src = em.inputs[0].links[0].from_socket if em.inputs[0].links else None
    if src and src.node.type == 'MIX' and src.node.blend_type == 'MULTIPLY': nt.links.new(src.node.inputs[6].links[0].from_socket, em.inputs[0])
BIG = re.compile('Head$|Body$|HeadWool$|Wool$|Shell$|ManeForm$|Eye$|Ear$|TailFan|TailSpots|Beak$')
def unwrap(o, base):                 # UVs in world units x weight: the big shapes flat from the front and from behind (as they were painted), small locks tiny
    me = o.data; me.uv_layers.new(name='UVMap'); n = len(me.loops); uv = np.empty(n * 2, np.float32)
    if BIG.match(base):
        w = dict(Head=1.9, Eye=3.0, Beak=1.4, TailFan0=1.5, TailFan1=1.5, TailFan2=1.5).get(base, 1.0); P = V(o); li = np.empty(n, int); me.loops.foreach_get('vertex_index', li); F = len(me.polygons); no = np.empty(F * 3, np.float32); me.polygons.foreach_get('normal', no); no = no.reshape(-1, 3)
        ls = np.empty(F, int); lt = np.empty(F, int); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); fi = np.repeat(np.arange(F), lt); front = (no[:, 1] < (.12 if base in ('Head', 'Body') else 0))[fi]
        k = np.where(front, w, w * (.45 if base in ('Head', 'Eye') else .7)); uv = np.c_[P[li, 0] * k * np.where(front, 1, -1) + np.where(front, 0, 50), P[li, 2] * k].astype(np.float32).ravel()
    else:
        only([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(88), island_margin=0); bpy.ops.object.mode_set(mode='OBJECT')
        me.uv_layers[0].data.foreach_get('uv', uv); me.calc_loop_triangles(); T = np.array([t.loops for t in me.loop_triangles]); q = uv.reshape(-1, 2)[T]; a = q[:, 1] - q[:, 0]; b = q[:, 2] - q[:, 0]; A = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 2; S = sum(p.area for p in me.polygons)
        uv = uv * (S / max(A, 1e-9)) ** .5 * (1.5 if base in ('Nose', 'Lashes', 'TailSpots') else .55)
    me.uv_layers[0].data.foreach_set('uv', uv)
def simplify(o, n, tris, base):      # the decimater sometimes tears a shape (half an eye gone): check area and size, and keep more triangles if so
    full = o.data; size = lambda m: (sum(p.area for p in m.polygons), *np.ptp(np.array([v.co[:] for v in m.vertices]), axis=0)); A = size(full) if BIG.match(base) else None
    for k in (1, 1.5, 2.2, 3.5, 6, 10):
        o.data = full.copy(); only([o]); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, n * k / tris); bpy.ops.object.modifier_apply(modifier='d')
        if A is None: return
        B = size(o.data)
        if abs(B[0] / A[0] - 1) < .12 and all(abs(b - a) < .06 * max(A[1:]) for a, b in zip(A[1:], B[1:])): return
        print('RETRY', o.name, n * k, [round(x, 3) for x in A], [round(x, 3) for x in B])
    o.data = full
def run(aid, path):
    bpy.ops.wm.open_mainfile(filepath=path); sc = bpy.context.scene
    root = next(o for o in bpy.data.objects if o.type == 'EMPTY'); src = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == root]
    shade = [[.60, .55, .65], [.74, .43, .55]]
    for m in bpy.data.objects['Head'].data.materials:
        for n in (m.node_tree.nodes if m.node_tree else []):
            if n.type == 'MIX' and not n.inputs[6].is_linked and not n.inputs[7].is_linked: shade = [list(n.inputs[6].default_value)[:3], list(n.inputs[7].default_value)[:3]]
    for o in list(bpy.data.objects):
        if o not in src and o is not root: bpy.data.objects.remove(o)
    for m in bpy.data.materials:
        if m.name != 'Ink' and m.node_tree and any(n.type == 'EMISSION' for n in m.node_tree.nodes): albedo(m)
    parts = {}
    for o in src:
        o.modifiers.clear(); o.hide_render = False; g = group(o.name)
        if (o.name == 'Tail' or o.name.startswith('Tail')) and aid in ('bear',): g = 'body'
        c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); c.parent = None; parts.setdefault(g, []).append(c)
    low = {}
    if aid == 'peacock':                # the eye spots are baked onto the fan
        for o in [o for o in parts['tail'] if o.name.startswith('TailSpots')]: parts['tail'].remove(o); bpy.data.objects.remove(o)
    for g, objs in parts.items():
        want = TAILS.get(aid) if g == 'tail' and aid in TAILS else BODIES[aid] if g == 'body' and aid in BODIES else HEADS[aid] if g == 'head' and aid in HEADS else TRIS[g.split('_')[0]]; tot = sum(len(o.data.polygons) ** .5 * (6 if re.match('Head$|Body$|HeadWool|Wool|Shell|ManeForm', o.name.split('.')[0]) else 1) for o in objs)
        for o in objs:
            base = o.name.split('.')[0]; k = 6 if re.match('Head$|Body$|HeadWool|Wool|Shell|ManeForm', base) else 1
            n = max(60, want * len(o.data.polygons) ** .5 * k / tot); tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
            if base in ('Smile', 'Whiskers', 'Lashes'): n = max(n, 200)
            if tris > n: simplify(o, n, tris, base)
            for a in [a for a in o.data.attributes if a.name in ('Col', 'bk', 'spc', 'spr')]: o.data.attributes.remove(a)
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
            unwrap(o, base)
        only(objs); 
        if len(objs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = o.data.name = 'low_' + g; o.data.materials.clear(); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); low[g] = o
    # ---- one atlas: the face and the eyes get more room than the rest
    L = list(low.values()); mat = bpy.data.materials.new('toon'); mat.use_nodes = True; img = bpy.data.images.new('atlas', SIZE, SIZE); img.colorspace_settings.name = 'sRGB'; tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mat.node_tree.nodes.active = tn
    for o in L: o.data.materials.append(mat)
    only(L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.003, rotate=True, scale=True, shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
    # ---- bake the paint of the big model into it
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4; sc.view_settings.view_transform = 'Standard'; bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 6; bk.use_clear = False; bk.margin_type = 'EXTEND'

    for g, o in low.items():
        hi = [h for h in src if (group(h.name) == g or (g == 'body' and aid == 'bear' and h.name.startswith('Tail')))]
        for h in src: h.hide_render = h not in hi
        for q in L: q.hide_render = q is not o
        only(hi + [o], o); bk.cage_extrusion = .012 if g.startswith('eye') else .035; bk.max_ray_distance = .10; bpy.ops.object.bake(type='EMIT')
        # where a ray missed the big model (pure black), look again from further away
        a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(-1, 4); keep = a.copy(); bk.cage_extrusion = .12; bk.max_ray_distance = 0; bpy.ops.object.bake(type='EMIT'); b = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(b); b = b.reshape(-1, 4); miss = keep[:, :3].max(1) < 1e-4; keep[miss] = b[miss]; img.pixels.foreach_set(keep.ravel()); img.update()
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 88; sc.render.image_settings.color_mode = 'RGB'; img.save_render(os.path.join(OUT, aid + '.webp'), scene=sc)
    # ---- pivots
    P = {g: V(o) for g, o in low.items()}; hb = P['head']; H0 = V(bpy.data.objects['Head']); hz = H0[:, 2].min(); piv = {'body': (0, 0, 0), 'head': (0, float(np.median(H0[:, 1])) * .3, hz + .22)}; hc = H0.mean(0); bc = P['body'].mean(0)
    for g, p in P.items():
        if g in piv: continue
        if g.startswith('eye'): piv[g] = (p.max(0) + p.min(0)) / 2
        elif g.startswith('wing'): q = p[p[:, 2] > p[:, 2].max() - .18]; piv[g] = q.mean(0)
        elif g == 'tail' and aid == 'peacock': piv[g] = (0, p[:, 1].mean(), 1.0)
        else: c = hc if g.startswith('ear') or g == 'trunk' else np.array([0, bc[1], min(bc[2], p[:, 2].mean())]); d = np.linalg.norm(p - c, axis=1); piv[g] = p[d <= np.partition(d, max(4, len(d) // 14))[max(4, len(d) // 14)]].mean(0)
    names = {}
    for g in low:
        s = g.split('_')[0]; names[g] = s + ('_l' if P[g][:, 0].mean() > 0 else '_r') if '_' in g else s      # Blender x stays x in the game
    for h in src: bpy.data.objects.remove(h)
    root.name = 'animal'; root['height'] = float(max(p[:, 2].max() for p in P.values())); root['shade'] = shade[0] + shade[1]
    for g, o in low.items(): v = Vector([float(q) for q in piv[g]]); o.data.transform(Matrix.Translation(-v)); o.location = v; o.name = o.data.name = names[g]
    for g, o in low.items():
        par = low['head'] if g.startswith(('eye', 'ear', 'trunk')) else root; loc = o.location.copy(); o.parent = par; o.matrix_parent_inverse = Matrix(); o.location = loc - (par.location if par is not root else Vector())
    mat.node_tree.nodes.remove(tn); only(list(low.values()) + [root], root)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, aid + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_extras=True, export_animations=False, export_image_format='NONE', export_tangents=False)
    print('DONE', aid, {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in ((names[g], o) for g, o in low.items())}, os.path.getsize(os.path.join(OUT, aid + '.glb')) // 1024, os.path.getsize(os.path.join(OUT, aid + '.webp')) // 1024, flush=True)
for a in argv[1:]:
    i, p = a.split('=', 1)
    try: run(i, p)
    except Exception:
        import traceback; print('FAILED', i, traceback.format_exc(), flush=True)
