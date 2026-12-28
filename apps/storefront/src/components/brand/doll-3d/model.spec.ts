import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { TextDecoder } from 'node:util';
import { unpackDoll } from './model';

interface Gltf {
  meshes: {
    primitives: {
      indices: number;
      material: number;
      attributes: { POSITION: number };
    }[];
  }[];
  accessors: {
    bufferView: number;
    byteOffset?: number;
    componentType: number;
    count: number;
  }[];
  bufferViews: { byteOffset?: number }[];
}

const FOLDER = join(process.cwd(), 'public/brand/za-doll');

describe('the packed doll', () => {
  beforeAll(() => {
    // jsdom has none.
    Object.assign(globalThis, { TextDecoder });
  });

  it('unpacks to the triangles of the model it was made from', () => {
    const bytes = gunzipSync(readFileSync(join(FOLDER, 'za-doll.bin.gz')));
    const model = unpackDoll(new Uint8Array(bytes).buffer);

    const glb = readFileSync(join(FOLDER, 'za-doll.glb'));
    const jsonLength = glb.readUInt32LE(12);
    const gltf = JSON.parse(
      glb.subarray(20, 20 + jsonLength).toString(),
    ) as Gltf;
    const start = 28 + jsonLength;

    let corner = 0;
    let farthest = 0;
    let wrongMaterials = 0;
    for (const mesh of gltf.meshes) {
      const primitive = mesh.primitives[0]!;
      const at = (index: number) => {
        const accessor = gltf.accessors[index]!;
        const view = gltf.bufferViews[accessor.bufferView]!;
        return {
          count: accessor.count,
          wide: accessor.componentType === 5125,
          offset: start + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0),
        };
      };
      const indices = at(primitive.indices);
      const positions = at(primitive.attributes.POSITION);
      for (let i = 0; i < indices.count; i++, corner++) {
        const original = indices.wide
          ? glb.readUInt32LE(indices.offset + i * 4)
          : glb.readUInt16LE(indices.offset + i * 2);
        const packed = model.index[corner] as number;
        if (model.material[packed] !== primitive.material) wrongMaterials++;
        for (let axis = 0; axis < 3; axis++) {
          const was = glb.readFloatLE(
            positions.offset + (original * 3 + axis) * 4,
          );
          const is =
            (model.min[axis] as number) +
            ((model.position[packed * 3 + axis] as number) / model.steps) *
              model.size;
          farthest = Math.max(farthest, Math.abs(was - is));
        }
      }
    }

    expect(model.index).toHaveLength(corner);
    expect(wrongMaterials).toBe(0);
    expect(farthest).toBeLessThan(model.size / model.steps);
    // The PNG arrives whole.
    expect([...model.skin.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect([...model.skin.subarray(-8, -4)]).toEqual([0x49, 0x45, 0x4e, 0x44]);
  });
});
