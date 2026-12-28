import type { DollModel } from './model';

/**
 * Draws the doll with plain WebGL 2: one mesh, one light that stays with the
 * viewer, and the shadow it throws on her. It draws only when asked, so a
 * doll standing still costs nothing.
 */
export interface DollViewer {
  /** `angle` in radians, 0 facing the visitor. */
  draw: (angle: number) => void;
  dispose: () => void;
}

const SHADOW_SIZE = 1024;
const MAX_PIXEL_RATIO = 2;
/** From just under her shoes, which reach lower as they turn to the front, to just over her hair. */
const FRAME_HEIGHT = 0.19;
const FRAME_BOTTOM = -0.0068;
const CAMERA_DISTANCE = 0.75;
/** Towards the light: above the visitor's right shoulder. */
const LIGHT = normalized([0.42, 0.72, 0.68]);
/** Half the width of what the light sees; all of her, whichever way she faces. */
const LIGHT_REACH = 0.105;

const GEOMETRY = /* glsl */ `
  uniform float uSteps;
  uniform vec3 uMin;
  uniform float uSize;
  uniform vec2 uTurn;
  vec3 turned(vec3 v) {
    return vec3(uTurn.x * v.x + uTurn.y * v.z, v.y, uTurn.x * v.z - uTurn.y * v.x);
  }
  vec3 placed(vec3 stored) { return turned(uMin + stored / uSteps * uSize); }
`;

const SHADOW_VERTEX = /* glsl */ `#version 300 es
  layout(location = 0) in vec3 aPosition;
  uniform mat4 uLightView;
  ${GEOMETRY}
  void main() { gl_Position = uLightView * vec4(placed(aPosition), 1.0); }
`;

const SHADOW_FRAGMENT = /* glsl */ `#version 300 es
  precision mediump float;
  void main() {}
`;

const VERTEX = /* glsl */ `#version 300 es
  layout(location = 0) in vec3 aPosition;
  layout(location = 1) in vec2 aNormal;
  layout(location = 2) in float aMaterial;
  layout(location = 3) in vec2 aUv;
  uniform mat4 uView;
  uniform mat4 uLightView;
  uniform vec4 uMaterials[MATERIALS];
  uniform float uSkinned[MATERIALS];
  out vec3 vPlace;
  out vec3 vNormal;
  out vec3 vShadow;
  out vec2 vUv;
  flat out vec4 vMaterial;
  flat out float vSkinned;
  ${GEOMETRY}
  void main() {
    vec3 n = vec3(aNormal, 1.0 - abs(aNormal.x) - abs(aNormal.y));
    float under = max(-n.z, 0.0);
    n.xy -= vec2(n.x >= 0.0 ? under : -under, n.y >= 0.0 ? under : -under);
    int material = int(aMaterial + 0.5);
    vMaterial = uMaterials[material];
    vSkinned = uSkinned[material];
    vUv = aUv;
    vNormal = turned(normalize(n));
    vPlace = placed(aPosition);
    // A step out along the normal keeps her from shading herself in stripes.
    vShadow = (uLightView * vec4(vPlace + vNormal * 0.0006, 1.0)).xyz * 0.5 + 0.5;
    gl_Position = uView * vec4(vPlace, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;
  in vec3 vPlace;
  in vec3 vNormal;
  in vec3 vShadow;
  in vec2 vUv;
  flat in vec4 vMaterial;
  flat in float vSkinned;
  uniform sampler2D uSkin;
  uniform sampler2DShadow uShadow;
  uniform vec3 uLight;
  uniform vec3 uEye;
  out vec4 color;

  float lit() {
    float sum = 0.0;
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec2 aside = vec2(float(x), float(y)) * 1.3 / ${SHADOW_SIZE}.0;
        sum += texture(uShadow, vec3(vShadow.xy + aside, vShadow.z - 0.0012));
      }
    }
    // Never full dark: on white socks that read as dirt.
    return mix(0.35, 1.0, sum / 9.0);
  }

  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 base = vMaterial.rgb;
    if (vSkinned > 0.5) base = pow(texture(uSkin, vUv).rgb, vec3(2.2));

    float facing = dot(n, uLight);
    float light = smoothstep(-0.15, 0.85, facing) * mix(1.0, lit(), smoothstep(-0.1, 0.25, facing));
    // Shade stays rosy, never grey, like the store's own drawings.
    vec3 around = mix(vec3(0.61, 0.52, 0.55), vec3(0.71, 0.675, 0.69), n.y * 0.5 + 0.5);
    vec3 result = base * (around + light * vec3(0.35, 0.35, 0.335));

    vec3 toEye = normalize(uEye - vPlace);
    float shine = pow(max(dot(n, normalize(uLight + toEye)), 0.0), mix(90.0, 8.0, vMaterial.a));
    result += light * shine * 0.16 * (1.0 - vMaterial.a) * (0.35 + base);

    color = vec4(pow(min(result, 1.0), vec3(1.0 / 2.2)), 1.0);
  }
`;

function normalized([x = 0, y = 0, z = 0]: number[]): [number, number, number] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** Looks from `eye` along `-back`, as three rows of a view matrix. */
function lookFrom(eye: readonly number[], back: readonly number[]) {
  const [bx = 0, by = 0, bz = 0] = back;
  const right = normalized([bz, 0, -bx]);
  const up = [
    by * right[2] - bz * right[1],
    bz * right[0] - bx * right[2],
    bx * right[1] - by * right[0],
  ];
  return [right, up, [bx, by, bz]].map((row) => [
    ...row,
    -row.reduce((sum, part, axis) => sum + part * (eye[axis] ?? 0), 0),
  ]);
}

/** Column-major, as WebGL takes it. */
function columns(rows: number[][]): Float32Array<ArrayBuffer> {
  return new Float32Array(
    [0, 1, 2, 3].flatMap((column) => rows.map((row) => row[column] ?? 0)),
  );
}

function scaled(row: number[] | undefined, by: number, shift = 0): number[] {
  return [0, 1, 2, 3].map((i) => (row?.[i] ?? 0) * by + (i === 3 ? shift : 0));
}

function program(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): WebGLProgram {
  const made = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source.trim());
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(made) ?? 'The shaders do not link');
  }
  return made;
}

export async function createDollViewer(
  canvas: HTMLCanvasElement,
  model: DollModel,
): Promise<DollViewer> {
  const skin = await createImageBitmap(
    new Blob([model.skin], { type: 'image/png' }),
  );
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) throw new Error('No WebGL 2');

  const count = model.materials.length;
  const shadowProgram = program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
  const mainProgram = program(
    gl,
    VERTEX.replaceAll('MATERIALS', String(count)),
    FRAGMENT,
  );

  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const attribute = (
    location: number,
    data: AllowSharedBufferSource,
    width: number,
    type: number,
    isNormalized: boolean,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, width, type, isNormalized, 0, 0);
  };
  // Four numbers a vertex, though it needs three: GPUs want each on a
  // 4-byte step.
  const position = new Uint16Array(model.vertices * 4);
  for (let i = 0; i < model.vertices; i++) {
    position.set(model.position.subarray(i * 3, i * 3 + 3), i * 4);
  }
  attribute(0, position, 4, gl.UNSIGNED_SHORT, false);
  attribute(1, model.normal, 2, gl.BYTE, true);
  attribute(2, model.material, 1, gl.UNSIGNED_BYTE, false);
  attribute(3, model.uv, 2, gl.UNSIGNED_SHORT, true);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.index, gl.STATIC_DRAW);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skin);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  skin.close();

  gl.activeTexture(gl.TEXTURE1);
  const depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(
    gl.TEXTURE_2D,
    1,
    gl.DEPTH_COMPONENT24,
    SHADOW_SIZE,
    SHADOW_SIZE,
  );
  for (const [name, value] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  const shadowTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    depth,
    0,
  );
  gl.drawBuffers([gl.NONE]);

  // The light sees her straight on, without perspective.
  const middle = FRAME_BOTTOM + FRAME_HEIGHT / 2;
  const [side, above, towards] = lookFrom([0, middle, 0], LIGHT);
  const lightView = columns([
    scaled(side, 1 / LIGHT_REACH),
    scaled(above, 1 / LIGHT_REACH),
    scaled(towards, -1 / LIGHT_REACH),
    [0, 0, 0, 1],
  ]);

  const eye = [0, middle, CAMERA_DISTANCE];
  const near = CAMERA_DISTANCE - 0.12;
  const far = CAMERA_DISTANCE + 0.12;
  const [right, up, back] = lookFrom(eye, [0, 0, 1]);
  const zoom = CAMERA_DISTANCE / (FRAME_HEIGHT / 2);

  for (const each of [shadowProgram, mainProgram]) {
    gl.useProgram(each);
    const at = (name: string) => gl.getUniformLocation(each, name);
    gl.uniform1f(at('uSteps'), model.steps);
    gl.uniform3fv(at('uMin'), model.min);
    gl.uniform1f(at('uSize'), model.size);
    gl.uniformMatrix4fv(at('uLightView'), false, lightView);
  }
  const main = (name: string) => gl.getUniformLocation(mainProgram, name);
  gl.uniform4fv(
    main('uMaterials'),
    model.materials.flatMap((look) => look.slice(0, 4)),
  );
  gl.uniform1fv(
    main('uSkinned'),
    model.materials.map((look) => look[4] ?? 0),
  );
  gl.uniform1i(main('uSkin'), 0);
  gl.uniform1i(main('uShadow'), 1);
  gl.uniform3fv(main('uLight'), LIGHT);
  gl.uniform3fv(main('uEye'), eye);
  const view = main('uView');
  const turn = main('uTurn');
  const shadowTurn = gl.getUniformLocation(shadowProgram, 'uTurn');
  gl.enable(gl.DEPTH_TEST);

  return {
    draw(angle) {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const facing = [Math.cos(angle), Math.sin(angle)] as const;

      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadowProgram);
      gl.uniform2f(shadowTurn, ...facing);
      gl.drawElements(gl.TRIANGLES, model.index.length, gl.UNSIGNED_INT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(mainProgram);
      gl.uniform2f(turn, ...facing);
      gl.uniformMatrix4fv(
        view,
        false,
        columns([
          scaled(right, (zoom * height) / width),
          scaled(up, zoom),
          scaled(
            back,
            -(far + near) / (far - near),
            (-2 * far * near) / (far - near),
          ),
          scaled(back, -1),
        ]),
      );
      gl.drawElements(gl.TRIANGLES, model.index.length, gl.UNSIGNED_INT, 0);
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
