import type { Plane } from './types';

export type Vec3 = [number, number, number];
/** Rows are the directions of the screen: right, down, and away from the viewer. */
export type Mat3 = [Vec3, Vec3, Vec3];
export type Box = { min: Vec3; max: Vec3 };

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mix = (a: Vec3, s: number, b: Vec3, t: number): Vec3 => [
  a[0] * s + b[0] * t,
  a[1] * s + b[1] * t,
  a[2] * s + b[2] * t,
];

// y points down, like rows of the camera image
const PLANES: Record<Plane, Mat3> = {
  xy: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  xz: [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
  yz: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
};

export const boxCorners = ({ min, max }: Box): Vec3[] =>
  Array.from({ length: 8 }, (_, i) => [
    i & 1 ? max[0] : min[0],
    i & 2 ? max[1] : min[1],
    i & 4 ? max[2] : min[2],
  ]);

/**
 * Orthographic camera, so that the scale bar holds everywhere in the view.
 */
export class Camera {
  target: Vec3 = [0, 0, 0];
  rotation: Mat3 = PLANES.xy;
  /** CSS pixels per micrometer. */
  scale = 1;
  zScale = 1;
  width = 1;
  height = 1;

  /** Position on screen in CSS pixels. */
  project(p: Vec3): [number, number] {
    const d = this.relative(p);
    return [
      this.width / 2 + dot(this.rotation[0], d) * this.scale,
      this.height / 2 + dot(this.rotation[1], d) * this.scale,
    ];
  }

  /** The inverse of `project`, on the plane through the target. */
  unproject(x: number, y: number): Vec3 {
    const offset = mix(
      this.rotation[0],
      (x - this.width / 2) / this.scale,
      this.rotation[1],
      (y - this.height / 2) / this.scale,
    );
    return [
      this.target[0] + offset[0],
      this.target[1] + offset[1],
      this.target[2] + offset[2] / this.zScale,
    ];
  }

  setPlane(plane: Plane) {
    this.rotation = PLANES[plane];
  }

  /** Look at the sample obliquely. */
  setOblique() {
    this.rotation = PLANES.xy;
    this.turn(0.5, 0, 0);
    this.turn(0, 0, -0.95);
  }

  /** `spin` is around the viewing direction, `yaw` and `pitch` follow a drag right and down. */
  turn(spin: number, yaw: number, pitch: number) {
    const [r, d, a] = this.rotation;
    const r1 = mix(r, Math.cos(spin), d, -Math.sin(spin));
    const d1 = mix(r, Math.sin(spin), d, Math.cos(spin));
    const r2 = mix(r1, Math.cos(yaw), a, -Math.sin(yaw));
    const a2 = mix(r1, Math.sin(yaw), a, Math.cos(yaw));
    const d3 = mix(d1, Math.cos(pitch), a2, -Math.sin(pitch));
    // remove the rounding errors which add up while dragging
    const right = normalize(r2);
    const down = normalize(mix(d3, 1, right, -dot(d3, right)));
    this.rotation = [right, down, cross(right, down)];
  }

  pan(dx: number, dy: number) {
    this.target = this.unproject(this.width / 2 - dx, this.height / 2 - dy);
  }

  /** Zoom while keeping what is at (x, y) in place. */
  zoom(factor: number, x = this.width / 2, y = this.height / 2) {
    const before = this.unproject(x, y);
    this.scale = Math.min(1e5, Math.max(1e-3, this.scale * factor));
    const after = this.unproject(x, y);
    this.target = [
      this.target[0] + before[0] - after[0],
      this.target[1] + before[1] - after[1],
      this.target[2] + before[2] - after[2],
    ];
  }

  fit(box: Box) {
    this.target = [0, 1, 2].map((i) => (box.min[i] + box.max[i]) / 2) as Vec3;
    let halfWidth = 1e-3;
    let halfHeight = 1e-3;
    boxCorners(box).forEach((corner) => {
      const d = this.relative(corner);
      halfWidth = Math.max(halfWidth, Math.abs(dot(this.rotation[0], d)));
      halfHeight = Math.max(halfHeight, Math.abs(dot(this.rotation[1], d)));
    });
    this.scale = 0.45 * Math.min(this.width / halfWidth, this.height / halfHeight);
  }

  private relative(p: Vec3): Vec3 {
    return [p[0] - this.target[0], p[1] - this.target[1], (p[2] - this.target[2]) * this.zScale];
  }
}
