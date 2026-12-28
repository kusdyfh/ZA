/** The doll as `scripts/pack-doll.mjs` packs her; its header says how. */
export interface DollModel {
  vertices: number;
  /** 0..`steps`, within `min`..`min + size`. */
  position: Uint16Array<ArrayBuffer>;
  steps: number;
  min: readonly number[];
  size: number;
  /** Octahedral, -127..127. */
  normal: Int8Array<ArrayBuffer>;
  material: Uint8Array<ArrayBuffer>;
  uv: Uint16Array<ArrayBuffer>;
  index: Uint32Array<ArrayBuffer>;
  /** Linear red, green, blue, how rough it is, and 1 where the skin texture paints it. */
  materials: ReadonlyArray<readonly number[]>;
  /** The skin texture, a PNG. */
  skin: Uint8Array<ArrayBuffer>;
}

interface Header {
  vertices: number;
  corners: number;
  steps: number;
  min: number[];
  size: number;
  skinBytes: number;
  materials: number[][];
}

export function unpackDoll(data: ArrayBuffer): DollModel {
  const bytes = new Uint8Array(data);
  const headerLength = new DataView(data).getUint32(0, true);
  const header = JSON.parse(
    new TextDecoder().decode(bytes.subarray(4, 4 + headerLength)),
  ) as Header;
  const { vertices, corners } = header;
  let at = 4 + headerLength;

  /** Undoes the packing's `planes`: byte planes back to values, steps back to sums. */
  function fill<
    T extends
      | Uint8Array<ArrayBuffer>
      | Int8Array<ArrayBuffer>
      | Uint16Array<ArrayBuffer>,
  >(out: T, width: number): T {
    const count = out.length / width;
    for (let part = 0; part < width; part++) {
      let sum = 0;
      for (let i = 0; i < count; i++) {
        let folded = 0;
        for (let plane = 0; plane < out.BYTES_PER_ELEMENT; plane++) {
          folded |= (bytes[at + plane * count + i] ?? 0) << (plane * 8);
        }
        sum += (folded >>> 1) ^ -(folded & 1);
        out[i * width + part] = sum;
      }
      at += count * out.BYTES_PER_ELEMENT;
    }
    return out;
  }

  const position = fill(new Uint16Array(vertices * 3), 3);
  const normal = fill(new Int8Array(vertices * 2), 2);
  const material = fill(new Uint8Array(vertices), 1);
  const uv = fill(new Uint16Array(vertices * 2), 2);

  const index = new Uint32Array(corners);
  let next = 0;
  for (let i = 0; i < corners; i++) {
    let behind = 0;
    for (let plane = 0; plane < 4; plane++) {
      behind |= (bytes[at + plane * corners + i] ?? 0) << (plane * 8);
    }
    index[i] = next - behind;
    if (behind === 0) next++;
  }
  at += corners * 4;

  return {
    vertices,
    position,
    steps: header.steps,
    min: header.min,
    size: header.size,
    normal,
    material,
    uv,
    index,
    materials: header.materials,
    skin: bytes.slice(at, at + header.skinBytes),
  };
}

/** Downloads and unpacks her; the browser undoes the gzip itself. */
export async function loadDoll(
  url: string,
  signal: AbortSignal,
): Promise<DollModel> {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`The doll answered ${response.status}`);
  }
  const packed = await response.arrayBuffer();
  const start = new Uint8Array(packed, 0, 2);
  // Some servers label a .gz file as already compressed, and the browser
  // hands it over unzipped.
  if (start[0] !== 0x1f || start[1] !== 0x8b) return unpackDoll(packed);
  const stream = new Blob([packed])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'));
  return unpackDoll(await new Response(stream).arrayBuffer());
}
