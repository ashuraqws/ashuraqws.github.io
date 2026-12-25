// Oyundaki uçağın dokularını atar, yalnız şekli bırakır (krom kaplama sitede yapılıyor)
import fs from 'node:fs';
const [, , gir, cik] = process.argv, b = fs.readFileSync(gir), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
const kul = new Set(); j.meshes.forEach(m => m.primitives.forEach(p => { p.attributes = { POSITION: p.attributes.POSITION, NORMAL: p.attributes.NORMAL }; kul.add(p.indices).add(p.attributes.POSITION).add(p.attributes.NORMAL); }));
const acc = [], bv = [], par = [], am = {}; let of = 0;
for (const i of kul) { const a = j.accessors[i], v = j.bufferViews[a.bufferView], w = { SCALAR: 1, VEC3: 3 }[a.type] * { 5121: 1, 5123: 2, 5125: 4, 5126: 4, 5120: 1, 5122: 2 }[a.componentType];
  if (v.byteStride && v.byteStride !== w) throw Error('stride'); const s = (v.byteOffset || 0) + (a.byteOffset || 0), d = bin.subarray(s, s + w * a.count), dolgu = Buffer.alloc((4 - d.length % 4) % 4);
  am[i] = acc.length; acc.push({ ...a, bufferView: bv.length, byteOffset: 0 }); bv.push({ buffer: 0, byteOffset: of, byteLength: d.length }); par.push(d, dolgu); of += d.length + dolgu.length; }
j.meshes.forEach(m => m.primitives.forEach(p => { p.indices = am[p.indices]; for (const k in p.attributes) p.attributes[k] = am[p.attributes[k]]; }));
j.accessors = acc; j.bufferViews = bv; j.buffers = [{ byteLength: of }]; j.materials = j.materials.map(m => ({ name: m.name, doubleSided: true })); delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const h = Buffer.alloc(20), c = Buffer.alloc(8);
h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + of, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); c.writeUInt32LE(of, 0); c.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(cik, Buffer.concat([h, js, c, ...par]));
