import type { Camera } from './camera';
import { createLut } from './colormaps';
import type { ColorBy, Filters, LocalizationData, Range } from './types';
import { STRIDE } from './types';

const POINT_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec3 a_values; // frame, intensity, sigma
uniform mat3 u_view;
uniform vec3 u_target;
uniform vec2 u_scale;
uniform float u_pointSize;
uniform int u_colorBy;
uniform vec2 u_colorRange;
uniform vec2 u_zRange;
uniform vec2 u_frameRange;
uniform vec2 u_intensityRange;
uniform vec2 u_sigmaRange;
uniform sampler2D u_lut;
flat out vec3 v_color;

bool inside(float value, vec2 range) {
  return value >= range.x && value <= range.y;
}

void main() {
  if (!(inside(a_position.z, u_zRange) && inside(a_values.x, u_frameRange) &&
        inside(a_values.y, u_intensityRange) && inside(a_values.z, u_sigmaRange))) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // outside of the view
    gl_PointSize = 1.0;
    v_color = vec3(0.0);
    return;
  }
  vec3 p = u_view * (a_position - u_target);
  gl_Position = vec4(p.xy * u_scale, 0.0, 1.0);
  gl_PointSize = u_pointSize;
  if (u_colorBy == 0) {
    v_color = vec3(1.0);
  } else {
    float value = u_colorBy == 1 ? a_position.z : u_colorBy == 2 ? a_values.x : a_values.y;
    float t = clamp((value - u_colorRange.x) / (u_colorRange.y - u_colorRange.x), 0.0, 1.0);
    v_color = texture(u_lut, vec2(t * 255.0 / 256.0 + 0.5 / 256.0, 0.5)).rgb;
  }
}`;

const POINT_FRAGMENT = `#version 300 es
precision highp float;
flat in vec3 v_color;
uniform float u_weight;
out vec4 color;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float g = exp(-18.0 * r2) * u_weight; // the point is 6 sigmas wide
  color = vec4(v_color * g, g);
}`;

const SCREEN_VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const SCREEN_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_sum;
uniform sampler2D u_lut;
uniform float u_gain;
uniform bool u_isDensity;
out vec4 color;
void main() {
  vec4 sum = texelFetch(u_sum, ivec2(gl_FragCoord.xy), 0);
  float t = clamp(log(1.0 + 10.0 * sum.a * u_gain) / log(11.0), 0.0, 1.0);
  if (u_isDensity) {
    color = vec4(texture(u_lut, vec2(t * 255.0 / 256.0 + 0.5 / 256.0, 0.5)).rgb, 1.0);
  } else {
    // the mean color of the localizations here, dimmed where there are few of them
    color = vec4(sum.rgb / max(sum.a, 1e-6) * t, 1.0);
  }
}`;

const NO_LIMIT: Range = [-3e38, 3e38];
const COLOR_BY_INDEX: Record<ColorBy, number> = { density: 0, z: 1, frame: 2, intensity: 3 };
const BYTES_PER_LOCALIZATION = STRIDE * 4;

export class WebGLUnavailableError extends Error {}

export type RenderOptions = {
  camera: Camera;
  /** Device pixels per CSS pixel. */
  pixelRatio: number;
  colorBy: ColorBy;
  colorRange: Range;
  colormap: string;
  sigmaNm: number;
  brightness: number;
  filters: Filters;
  /** Draw at most this many localizations. */
  limit: number;
  /** Set the automatic brightness level from what is in the view. */
  updateLevel: boolean;
};

/**
 * Draw each localization as a Gaussian, add them all up in a floating point texture, and then map
 * the sums to colors.
 */
export class LocalizationRenderer {
  private gl: WebGL2RenderingContext;
  private points: WebGLProgram;
  private screen: WebGLProgram;
  private uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private chunks: { vao: WebGLVertexArrayObject; count: number }[] = [];
  private count = 0;
  private lut: WebGLTexture;
  private lutName = '';
  private sum: WebGLTexture;
  private framebuffer: WebGLFramebuffer;
  private sumFormat: number;
  private sumSize = [0, 0];
  private maxPointSize: number;
  private level = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!gl) throw new WebGLUnavailableError('WebGL 2 is not available');
    this.gl = gl;

    const hasFloat = gl.getExtension('EXT_color_buffer_float');
    const canUseFloat32 = hasFloat && gl.getExtension('EXT_float_blend');
    if (!hasFloat && !gl.getExtension('EXT_color_buffer_half_float')) {
      throw new WebGLUnavailableError('Floating point textures are not supported');
    }
    this.sumFormat = canUseFloat32 ? gl.RGBA32F : gl.RGBA16F;
    this.maxPointSize = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];

    this.points = this.createProgram(POINT_VERTEX, POINT_FRAGMENT);
    this.screen = this.createProgram(SCREEN_VERTEX, SCREEN_FRAGMENT);
    this.lut = this.createTexture(gl.LINEAR);
    this.sum = this.createTexture(gl.NEAREST);
    this.framebuffer = gl.createFramebuffer()!;
  }

  setData({ chunks, count }: LocalizationData) {
    const { gl } = this;
    this.count = count;
    this.chunks = chunks.map((chunk) => {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, chunk, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES_PER_LOCALIZATION, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, BYTES_PER_LOCALIZATION, 12);
      return { vao, count: chunk.length / STRIDE };
    });
    gl.bindVertexArray(null);
  }

  render(options: RenderOptions) {
    this.resize(options);
    this.setLut(options.colormap);
    this.addUpLocalizations(options);
    if (options.updateLevel) this.level = this.measureLevel();
    this.mapToColors(options);
  }

  /** Free the GPU memory at once, instead of waiting for the garbage collection. */
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private resize({ camera, pixelRatio }: RenderOptions) {
    const { gl, canvas } = this;
    const width = Math.max(1, Math.round(camera.width * pixelRatio));
    const height = Math.max(1, Math.round(camera.height * pixelRatio));
    if (this.sumSize[0] === width && this.sumSize[1] === height) return;
    this.sumSize = [width, height];
    canvas.width = width;
    canvas.height = height;
    gl.bindTexture(gl.TEXTURE_2D, this.sum);
    const type = this.sumFormat === gl.RGBA32F ? gl.FLOAT : gl.HALF_FLOAT;
    gl.texImage2D(gl.TEXTURE_2D, 0, this.sumFormat, width, height, 0, gl.RGBA, type, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sum, 0);
  }

  private setLut(name: string) {
    if (name === this.lutName) return;
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.lut);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      256,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      createLut(name),
    );
    this.lutName = name;
  }

  private addUpLocalizations(options: RenderOptions) {
    const { gl, canvas, points } = this;
    const { camera, pixelRatio, filters } = options;
    const drawn = Math.min(this.count, options.limit);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(points);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.lut);

    // WebGL takes the columns of the matrix one after another
    const { rotation: r, zScale: s } = camera;
    const view = [r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1]];
    view.push(r[0][2] * s, r[1][2] * s, r[2][2] * s);
    gl.uniformMatrix3fv(this.uniform(points, 'u_view'), false, view);
    gl.uniform3fv(this.uniform(points, 'u_target'), camera.target);
    gl.uniform2f(
      this.uniform(points, 'u_scale'),
      (2 * camera.scale) / camera.width,
      (-2 * camera.scale) / camera.height,
    );
    // a localization stays visible when the view is zoomed out
    const sigmaPixels = Math.max(0.6, (options.sigmaNm / 1000) * camera.scale * pixelRatio);
    const pointSize = Math.min(this.maxPointSize, 6 * sigmaPixels);
    gl.uniform1f(this.uniform(points, 'u_pointSize'), pointSize);
    gl.uniform1f(this.uniform(points, 'u_weight'), this.count / drawn);
    gl.uniform1i(this.uniform(points, 'u_lut'), 0);
    gl.uniform1i(this.uniform(points, 'u_colorBy'), COLOR_BY_INDEX[options.colorBy]);
    const [low, high] = options.colorRange;
    gl.uniform2f(this.uniform(points, 'u_colorRange'), low, high > low ? high : low + 1e-6);
    gl.uniform2fv(this.uniform(points, 'u_zRange'), filters.z ?? NO_LIMIT);
    gl.uniform2fv(this.uniform(points, 'u_frameRange'), filters.frame ?? NO_LIMIT);
    gl.uniform2fv(this.uniform(points, 'u_intensityRange'), filters.intensity ?? NO_LIMIT);
    gl.uniform2fv(this.uniform(points, 'u_sigmaRange'), filters.sigma ?? NO_LIMIT);

    let left = drawn;
    for (const chunk of this.chunks) {
      if (left <= 0) break;
      gl.bindVertexArray(chunk.vao);
      gl.drawArrays(gl.POINTS, 0, Math.min(left, chunk.count));
      left -= chunk.count;
    }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  /** The sum which gets the brightest color: the 99th percentile of pixels with localizations. */
  private measureLevel() {
    const { gl, canvas } = this;
    const pixels = new Float32Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.FLOAT, pixels);
    const values: number[] = [];
    // an odd step doesn't follow the columns of the image
    const step = 4 * (Math.floor(pixels.length / 4 / 300_000) * 2 + 1);
    for (let i = 3; i < pixels.length; i += step) {
      if (pixels[i] > 0.05) values.push(pixels[i]);
    }
    if (!values.length) return this.level;
    const sorted = Float32Array.from(values).sort();
    return Math.max(0.5, sorted[Math.floor(0.99 * (sorted.length - 1))]);
  }

  private mapToColors({ colorBy, brightness }: RenderOptions) {
    const { gl, canvas, screen } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(screen);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.lut);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.sum);
    gl.uniform1i(this.uniform(screen, 'u_lut'), 0);
    gl.uniform1i(this.uniform(screen, 'u_sum'), 1);
    gl.uniform1f(this.uniform(screen, 'u_gain'), Math.pow(2, brightness) / this.level);
    gl.uniform1i(this.uniform(screen, 'u_isDensity'), colorBy === 'density' ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  private uniform(program: WebGLProgram, name: string) {
    const cache = this.uniforms.get(program)!;
    if (!cache.has(name)) cache.set(name, this.gl.getUniformLocation(program, name));
    return cache.get(name)!;
  }

  private createTexture(filter: number) {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  private createProgram(vertex: string, fragment: string) {
    const { gl } = this;
    const program = gl.createProgram()!;
    [[gl.VERTEX_SHADER, vertex] as const, [gl.FRAGMENT_SHADER, fragment] as const].forEach(
      ([type, source]) => {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      },
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Failed to link the shaders');
    }
    this.uniforms.set(program, new Map());
    return program;
  }
}
