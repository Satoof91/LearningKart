// Packs the exporter's GLB files into a compact form for the game: node tools/models/toon/pack.mjs <dir with .glb/.webp>
// <id>.lkm = u32 header length, JSON header, then per part: int16 positions, int8 normals, uint16 uvs, uint16 indices.
import fs from 'fs'; import path from 'path';
const src = process.argv[2], out = 'assets/models'; fs.mkdirSync(out, { recursive: true }); let total = 0;
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.glb'))) {
  const id = f.slice(0, -4), b = fs.readFileSync(path.join(src, f)), jl = b.readUInt32LE(12), g = JSON.parse(b.slice(20, 20 + jl)), bin = b.slice(28 + jl);
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(new Uint8Array(bin.slice(o, o + n * T.BYTES_PER_ELEMENT)).buffer); };
  const parent = {}; g.nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
  const root = g.nodes.find(n => n.name === 'animal'), head = { height: root.extras.height, shade: [...root.extras.shade], parts: [] }, chunks = [];
  const order = g.nodes.map((n, i) => i).filter(i => g.nodes[i].mesh != null).sort((x, y) => (g.nodes[parent[x]].mesh != null) - (g.nodes[parent[y]].mesh != null));
  for (const i of order) {
    const n = g.nodes[i], p = g.meshes[n.mesh].primitives[0], P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), U = acc(p.attributes.TEXCOORD_0), I = acc(p.indices);
    if (P.length / 3 > 65535) throw new Error(id + ' too many points');
    const s = P.reduce((m, v) => Math.max(m, Math.abs(v)), 0), par = g.nodes[parent[i]];
    head.parts.push({ name: n.name, parent: par.mesh != null ? par.name : '', pos: (n.translation || [0, 0, 0]).map(v => +v.toFixed(4)), s, v: P.length / 3, i: I.length });
    const pad = u => { const x = Buffer.from(u.buffer); return Buffer.concat([x, Buffer.alloc((4 - x.length % 4) % 4)]); };
    chunks.push(pad(Int16Array.from(P, v => Math.round(v / s * 32767))), pad(Int8Array.from(N, v => Math.round(Math.max(-1, Math.min(1, v)) * 127))), pad(Uint16Array.from(U, v => Math.round(Math.max(0, Math.min(1, v)) * 65535))), pad(Uint16Array.from(I)));
  }
  let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
  const all = Buffer.concat([l, h, ...chunks]); fs.writeFileSync(path.join(out, id + '.lkm'), all); fs.copyFileSync(path.join(src, id + '.webp'), path.join(out, id + '.webp'));
  total += all.length + fs.statSync(path.join(src, id + '.webp')).size; console.log(id, (all.length / 1024) | 0, 'KB', head.parts.map(p => p.name).join(' '));
}
console.log('total', (total / 1048576).toFixed(1), 'MB');
