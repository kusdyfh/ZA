/**
 * Packs the ZA doll for the homepage: reads public/brand/za-doll/za-doll.glb
 * and writes za-doll.bin.gz beside it, the small file the hero's own viewer
 * (src/components/brand/doll-3d) downloads. Run it again after the model
 * changes: `node scripts/pack-doll.mjs`.
 *
 * Layout, before gzip (little endian):
 *   u32 length of the JSON header, the header, then its sections in order
 *   position  u16 x 3 per vertex, 0..STEPS within `min`..`min + size`
 *   normal    i8 x 2 per vertex, octahedral
 *   material  u8 per vertex
 *   uv        u16 x 2 per vertex, 0..1
 *   index     u32 per corner, as how far it is behind the next new vertex
 *             (0 is that vertex itself), not as a difference
 *   skin      the skin texture, as the PNG it came in
 * Every other number section is stored as the difference from the vertex before
 * it, one byte plane after another, which is what makes gzip bite.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/** A quarter of a pixel, with her at her tallest on a sharp screen. */
const STEPS = 8191;

const folder = new URL('../public/brand/za-doll/', import.meta.url);
const glb = readFileSync(new URL('za-doll.glb', folder));
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
const bin = glb.subarray(28 + jsonLength);

const KINDS = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array };
const WIDTHS = { SCALAR: 1, VEC2: 2, VEC3: 3 };

function read(index) {
  const accessor = gltf.accessors[index];
  const view = gltf.bufferViews[accessor.bufferView];
  const Kind = KINDS[accessor.componentType];
  if (!Kind || (view.byteStride && accessor.type !== 'SCALAR')) {
    throw new Error(`Accessor ${index} is laid out in a way this cannot read`);
  }
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const length = accessor.count * WIDTHS[accessor.type];
  const bytes = bin.subarray(start, start + length * Kind.BYTES_PER_ELEMENT);
  return new Kind(new Uint8Array(bytes).buffer);
}

const placed = gltf.nodes.find(
  (node) => node.matrix || node.translation || node.rotation || node.scale,
);
if (placed) throw new Error(`"${placed.name}" is moved by its node`);

const points = [];
const corners = [];
for (const mesh of gltf.meshes) {
  for (const primitive of mesh.primitives) {
    const position = read(primitive.attributes.POSITION);
    const normal = read(primitive.attributes.NORMAL);
    const uv =
      primitive.attributes.TEXCOORD_0 === undefined
        ? null
        : read(primitive.attributes.TEXCOORD_0);
    // Vertices are renumbered in the order the triangles meet them, so each
    // is close to the one before it.
    const renumbered = new Map();
    for (const old of read(primitive.indices)) {
      let fresh = renumbered.get(old);
      if (fresh === undefined) {
        fresh = points.length;
        renumbered.set(old, fresh);
        points.push({
          position: position.subarray(old * 3, old * 3 + 3),
          normal: normal.subarray(old * 3, old * 3 + 3),
          uv: uv ? uv.subarray(old * 2, old * 2 + 2) : [0, 0],
          material: primitive.material,
        });
      }
      corners.push(fresh);
    }
  }
}

const min = [0, 1, 2].map((axis) =>
  points.reduce((low, p) => Math.min(low, p.position[axis]), Infinity),
);
const size = Math.max(
  ...[0, 1, 2].map(
    (axis) =>
      points.reduce((high, p) => Math.max(high, p.position[axis]), -Infinity) -
      min[axis],
  ),
);

function octahedral([x, y, z]) {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum;
  let v = y / sum;
  if (z < 0) {
    [u, v] = [
      (1 - Math.abs(v)) * (u < 0 ? -1 : 1),
      (1 - Math.abs(u)) * (v < 0 ? -1 : 1),
    ];
  }
  return [Math.round(u * 127), Math.round(v * 127)];
}

/** Differences along each component, split into byte planes. */
function planes(values, width, bytes, isStepped = true) {
  const count = values.length / width;
  const out = new Uint8Array(values.length * bytes);
  let at = 0;
  for (let part = 0; part < width; part++) {
    for (let plane = 0; plane < bytes; plane++) {
      let before = 0;
      for (let i = 0; i < count; i++) {
        const value = values[i * width + part];
        // Zigzag: a small step back is as cheap as a small step on.
        const step = ((value - before) << (32 - bytes * 8)) >> (32 - bytes * 8);
        const folded = isStepped ? (step << 1) ^ (step >> 31) : value;
        out[at++] = (folded >>> (plane * 8)) & 255;
        before = value;
      }
    }
  }
  return out;
}

let next = 0;
const behind = corners.map((corner) => {
  const distance = next - corner;
  if (distance === 0) next++;
  return distance;
});

const skin = gltf.bufferViews[gltf.images[0].bufferView];
const sections = [
  planes(
    points.flatMap((p) =>
      [0, 1, 2].map((axis) =>
        Math.round(((p.position[axis] - min[axis]) / size) * STEPS),
      ),
    ),
    3,
    2,
  ),
  planes(
    points.flatMap((p) => octahedral(p.normal)),
    2,
    1,
  ),
  planes(
    points.map((p) => p.material),
    1,
    1,
  ),
  planes(
    points.flatMap((p) => [...p.uv].map((n) => Math.round(n * 65535))),
    2,
    2,
  ),
  planes(behind, 1, 4, false),
  bin.subarray(skin.byteOffset ?? 0, (skin.byteOffset ?? 0) + skin.byteLength),
];

const header = Buffer.from(
  JSON.stringify({
    vertices: points.length,
    corners: corners.length,
    min,
    size,
    steps: STEPS,
    skinBytes: skin.byteLength,
    // Linear red, green and blue, how rough it is, and whether it is painted
    // with the skin texture instead.
    materials: gltf.materials.map(({ pbrMetallicRoughness: look }) => [
      ...(look.baseColorFactor ?? [1, 1, 1]).slice(0, 3),
      look.roughnessFactor ?? 1,
      look.baseColorTexture ? 1 : 0,
    ]),
  }),
);
const length = Buffer.alloc(4);
length.writeUInt32LE(header.length);
const packed = gzipSync(Buffer.concat([length, header, ...sections]), {
  level: 9,
});
writeFileSync(new URL('za-doll.bin.gz', folder), packed);
console.log(
  `${points.length} vertices, ${corners.length / 3} triangles: ${Math.round(glb.length / 1024)} KB -> ${Math.round(packed.length / 1024)} KB`,
);
