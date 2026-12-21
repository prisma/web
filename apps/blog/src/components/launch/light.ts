import { EIGHT } from "./eight";
import type { Numeral } from "./ribbon-path";

/** The opening ray: a straight band of three beams that passes through the 8. */
export type Ray = { start: number; y: number; rise: number; size: number; length: number };

type Scene = {
  ray: Ray;
  numeral: Numeral;
  /** How far along the ray each beam has been drawn. */
  reach: [number, number, number];
  /** How far along the ray the back end of each beam has got. */
  tail: [number, number, number];
  /** How far the whole scene has moved up the screen. */
  lift: number;
  ink: [number, number, number];
  dark: boolean;
  time: number;
};

const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uView;
uniform float uScale, uLift, uDark;
uniform vec4 uRay;
uniform vec3 uReach, uTail, uInk;
uniform float uBend, uMagnify, uShift;
uniform vec4 uBox;
uniform sampler2D uShape, uDepth;

const vec3 BEAM[3] = vec3[3](vec3(0.004, 0.843, 0.894), vec3(0.953, 0.765, 0.024), vec3(0.953, 0.290, 0.376));

vec4 over(vec4 a, vec4 b) { return a + b * (1.0 - a.a); }

/* The beams at a point, with their edges kept sharp at the given magnification. */
vec4 beams(vec2 p, float magnified, float halo) {
  float slope = inversesqrt(1.0 + uRay.y * uRay.y);
  float across = (p.y - (uRay.x - uRay.y * p.x)) * slope;
  float along = (p.x - uRay.w) / slope - across * uRay.y;
  vec4 solid = vec4(0.0);
  vec3 tint = vec3(0.0);
  float near = 0.0, weight = 0.0;
  for (int i = 0; i < 3; i++) {
    float c = across / uRay.z - float(i - 1);
    float edge = (0.5 - abs(c)) * uRay.z;
    float drawn = clamp((uReach[i] - along) * magnified + 0.5, 0.0, 1.0)
      * clamp((along - uTail[i]) * magnified + 0.5, 0.0, 1.0);
    float cover = clamp(edge * magnified + 0.5, 0.0, 1.0) * drawn;
    solid += vec4(BEAM[i], 1.0) * cover;
    float away = max(-edge, 0.0) + max(max(along - uReach[i], uTail[i] - along), 0.0);
    float g = 0.5 * exp(-away / (uRay.z * 0.22)) + 0.3 * exp(-away / (uRay.z * 0.85));
    tint += BEAM[i] * g * g;
    weight += g * g;
    near = max(near, g);
  }
  float a = near * halo;
  return over(min(solid, vec4(1.0)), vec4(tint / max(weight, 1e-4) * a, a));
}

/* Soft light with no hard edge between the beams. */
vec3 haze(vec2 p) {
  float slope = inversesqrt(1.0 + uRay.y * uRay.y);
  float across = (p.y - (uRay.x - uRay.y * p.x)) * slope / uRay.z;
  float along = (p.x - uRay.w) / slope;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++)
    sum += BEAM[i] * exp(-pow(across + 0.3 - float(i - 1), 2.0) * 1.6)
      * smoothstep(-uRay.z, uRay.z, along - uTail[i]);
  return sum;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uView.y * uScale - gl_FragCoord.y) / uScale;
  p.y += uLift;
  vec4 light = beams(p, 1.0, mix(0.34, 0.62, uDark));
  vec2 uv = (p - uBox.xy) / uBox.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) { color = light; return; }

  float grown = uBox.z * uScale / float(textureSize(uShape, 0).x);
  float sharp = max(grown, 1.0);
  vec2 shape = clamp((textureLod(uShape, uv, max(-log2(grown), 0.0)).rg - 0.5) * sharp + 0.5, 0.0, 1.0);
  float glass = shape.r, hole = shape.g;
  vec3 surface = texture(uDepth, uv).rgb;
  vec2 tilt = surface.xy;
  float steep = length(tilt);
  vec2 inward = tilt / max(steep, 1e-4);

  vec2 middle = uBox.xy + uBox.zw * 0.5;
  vec2 source = vec2(middle.x, uRay.x - uRay.y * middle.x);
  vec2 image = middle + vec2(0.0, uShift);
  vec2 seen = source + (p - image) / uMagnify + tilt * uRay.z * uBend;
  vec4 through = beams(seen, uMagnify, mix(0.7, 0.45, uDark));
  vec4 inside = over(through, vec4(uInk, 1.0));

  float lightward = dot(inward, normalize(vec2(0.5, 0.86)));
  float rim = smoothstep(0.35, 1.0, steep);
  inside.rgb += rim * pow(max(lightward, 0.0), 2.0) * mix(0.34, 0.4, uDark);
  inside.rgb *= 1.0 - rim * pow(max(-lightward, 0.0), 1.5) * mix(0.2, 0.26, uDark);
  inside = clamp(inside, 0.0, 1.0);

  float started = clamp(uReach.z / (uBox.x + uBox.z - uRay.w) - 0.6, 0.0, 0.4) * 2.5;
  vec4 spill = vec4(haze(p) * mix(0.0, 0.1, uDark) * started, 0.0);
  vec4 outside = mix(light, spill, hole);
  color = mix(outside, inside, glass);
}`;

/** The squared distance from each cell to the nearest one that holds 0 (Felzenszwalb and Huttenlocher). */
function distances(grid: Float32Array, width: number, height: number) {
  const size = Math.max(width, height);
  const line = new Float32Array(size);
  const spots = new Int32Array(size);
  const bounds = new Float32Array(size + 1);
  const pass = (length: number, start: number, step: number) => {
    for (let i = 0; i < length; i++) line[i] = grid[start + i * step];
    let k = 0;
    spots[0] = 0;
    bounds[0] = -Infinity;
    bounds[1] = Infinity;
    for (let q = 1; q < length; q++) {
      const cross = (r: number) => (line[q] + q * q - (line[r] + r * r)) / (2 * q - 2 * r);
      let s = cross(spots[k]);
      while (s <= bounds[k]) s = cross(spots[--k]);
      spots[++k] = q;
      bounds[k] = s;
      bounds[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < length; q++) {
      while (bounds[k + 1] < q) k++;
      grid[start + q * step] = (q - spots[k]) ** 2 + line[spots[k]];
    }
  };
  for (let x = 0; x < width; x++) pass(height, x, width);
  for (let y = 0; y < height; y++) pass(width, y * width, 1);
}

export const PAD = 12;
/** How much of the height of the 8 the enlarged beams take up. */
const FILL = 0.92;
/** Pixels per unit of the 8. Beyond this the shader sharpens the edge itself. */
const SHAPE_SCALE = 2.5;
/** How far in from its edge the glass curves, in the units of the 8. */
const BEVEL = 64;

function paintShape(scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((EIGHT.width + PAD * 2) * scale);
  canvas.height = Math.ceil((EIGHT.height + PAD * 2) * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale);
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "#f00";
  ctx.fill(new Path2D(EIGHT.edge + EIGHT.holes), "evenodd");
  ctx.fillStyle = "#0f0";
  ctx.fill(new Path2D(EIGHT.holes));
  return { canvas, ctx };
}

function soften(grid: Float32Array, width: number, height: number, radius: number) {
  const line = new Float32Array(Math.max(width, height));
  const pass = (length: number, start: number, step: number) => {
    const read = (i: number) => grid[start + Math.min(length - 1, Math.max(0, i)) * step];
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += read(i);
    for (let i = 0; i < length; i++) {
      line[i] = sum / (radius * 2 + 1);
      sum += read(i + radius + 1) - read(i - radius);
    }
    for (let i = 0; i < length; i++) grid[start + i * step] = line[i];
  };
  for (let round = 0; round < 3; round++) {
    for (let x = 0; x < width; x++) pass(height, x, width);
    for (let y = 0; y < height; y++) pass(width, y * width, 1);
  }
}

/** Which way the glass slopes at each point, and how thick it is there. */
function measureSurface() {
  const scale = 0.8;
  const shape = paintShape(scale);
  if (!shape) return;
  const { width, height } = shape.canvas;
  const { data } = shape.ctx.getImageData(0, 0, width, height);
  const grid = Float32Array.from({ length: width * height }, (_, i) =>
    data[i * 4] > 127 ? 1e9 : 0,
  );
  distances(grid, width, height);
  for (let i = 0; i < grid.length; i++) {
    const k = 1 - Math.min(1, Math.sqrt(grid[i]) / scale / BEVEL);
    grid[i] = Math.sqrt(1 - k * k);
  }
  soften(grid, width, height, 5);
  const surface = new Float32Array(width * height * 4);
  const slope = (scale * BEVEL) / 3;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const across = grid[i + (x < width - 1 ? 1 : 0)] - grid[i - (x ? 1 : 0)];
      const down = grid[i + (y < height - 1 ? width : 0)] - grid[i - (y ? width : 0)];
      surface.set([(across * slope) / 2, (down * slope) / 2, grid[i], 1], i * 4);
    }
  return { surface, width, height };
}

/**
 * How fast the enlarged beams move through the 8 as it leaves the ray. They start gently, so the 8 is
 * full of color at rest, and are gone at the moment the ray is no longer behind it.
 */
function pace(below: number, halfHeight: number, halfRay: number, magnify: number) {
  const apart = halfHeight + halfRay;
  const gone = (halfHeight + halfRay * magnify) / apart;
  const k = Math.min(1, Math.max(0, below / apart));
  return 0.35 + (gone - 0.35) * k * k * (3 - 2 * k);
}

/** Compiles the program and uploads the textures. Returns nothing if a step fails. */
function setUp(gl: WebGL2RenderingContext) {
  const measured = measureSurface();
  const shape = paintShape(SHAPE_SCALE);
  if (!measured || !shape) return;
  const program = gl.createProgram();
  const shaders: WebGLShader[] = [];
  const buffer = gl.createBuffer();
  const textures: WebGLTexture[] = [];
  const dispose = () => {
    for (const texture of textures) gl.deleteTexture(texture);
    for (const shader of shaders) gl.deleteShader(shader);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return dispose();
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost())
      console.warn("The launch post's light could not start", gl.getProgramInfoLog(program));
    return dispose();
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "at"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const place = (name: string) => gl.getUniformLocation(program, name);
  const at = Object.fromEntries(
    [
      "uView",
      "uScale",
      "uLift",
      "uDark",
      "uRay",
      "uReach",
      "uTail",
      "uInk",
      "uBox",
      "uBend",
      "uMagnify",
      "uShift",
    ].map((name) => [name, place(name)]),
  );
  const texture = (unit: number, name: string) => {
    const created = gl.createTexture();
    textures.push(created);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, created);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(place(name), unit);
  };
  texture(1, "uDepth");
  const { surface, width, height } = measured;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, surface);
  texture(0, "uShape");
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shape.canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const draw = (canvas: HTMLCanvasElement, scene: Scene) => {
    const { ray, numeral, reach, ink } = scene;
    const scale = canvas.width / canvas.clientWidth;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.uView, canvas.clientWidth, canvas.height / scale);
    gl.uniform1f(at.uScale, scale);
    gl.uniform1f(at.uLift, scene.lift);
    gl.uniform1f(at.uDark, scene.dark ? 1 : 0);
    gl.uniform4f(at.uRay, ray.y, ray.rise, ray.size, ray.start);
    gl.uniform3f(at.uReach, ...reach);
    gl.uniform3f(at.uTail, ...scene.tail);
    gl.uniform3f(at.uInk, ...ink);
    const height = EIGHT.height * numeral.scale;
    const magnify = (height * FILL) / (ray.size * 3);
    const centre = numeral.left + (EIGHT.width * numeral.scale) / 2;
    const below = ray.y - ray.rise * centre - (numeral.top + height / 2);
    gl.uniform1f(at.uMagnify, magnify);
    gl.uniform1f(at.uShift, below * pace(below, height / 2, ray.size * 1.5, magnify));
    gl.uniform1f(at.uBend, (-1 + 0.15 * Math.sin(scene.time * 0.55)) / magnify);
    gl.uniform4f(
      at.uBox,
      numeral.left - PAD * numeral.scale,
      numeral.top - PAD * numeral.scale,
      (EIGHT.width + PAD * 2) * numeral.scale,
      (EIGHT.height + PAD * 2) * numeral.scale,
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { draw, dispose };
}

/**
 * Draws the opening's glowing ray and the glass 8. Returns nothing where WebGL isn't available.
 * `ready` is false while the browser has taken the context away; `onChange` runs when that changes.
 */
export function createLight(canvas: HTMLCanvasElement, onChange: () => void) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  let scene = setUp(gl);
  if (!scene) return;
  const lost = (event: Event) => {
    event.preventDefault();
    scene = undefined;
    onChange();
  };
  const restored = () => {
    scene = setUp(gl);
    onChange();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  return {
    get ready() {
      return scene !== undefined;
    },
    draw: (state: Scene) => scene?.draw(canvas, state),
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      scene?.dispose();
      scene = undefined;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
