import type { Box, Camera, Vec3 } from './camera';
import { boxCorners } from './camera';
import { cssGradientStops } from './colormaps';

const FONT = '12px -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const INK = 'rgba(255, 255, 255, 0.9)';
const FAINT_INK = 'rgba(255, 255, 255, 0.35)';
const MARGIN = 20;
const SCALE_BAR_TARGET_WIDTH = 140;
const COLOR_BAR_WIDTH = 160;

export type Legend = { title: string; low: string; high: string; colormap: string };

/** The largest of 1, 2, 5, 10, 20... which is not above `value`. */
const roundDown = (value: number) => {
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  const step = [5, 2, 1].find((s) => s * power <= value) ?? 1;
  return step * power;
};

const formatLength = (um: number) =>
  um < 1 ? `${Number((um * 1000).toPrecision(3))} nm` : `${Number(um.toPrecision(3))} µm`;

const drawText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign,
) => {
  ctx.textAlign = align;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = INK;
  ctx.fillText(text, x, y);
};

const drawBox = (ctx: CanvasRenderingContext2D, camera: Camera, box: Box) => {
  const corners = boxCorners(box);
  const points = corners.map((corner) => camera.project(corner));
  ctx.strokeStyle = FAINT_INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  // corners which differ in one coordinate are connected
  for (let i = 0; i < 8; i++) {
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      ctx.moveTo(...points[i]);
      ctx.lineTo(...points[i | bit]);
    }
  }
  ctx.stroke();

  // label the edges which start at the first corner
  ['X', 'Y', 'Z'].forEach((name, axis) => {
    const [x0, y0] = points[0];
    const [x1, y1] = points[1 << axis];
    if (Math.hypot(x1 - x0, y1 - y0) < 12) return; // the axis points to the viewer
    const middle = corners[0].slice() as Vec3;
    middle[axis] = (box.min[axis] + box.max[axis]) / 2;
    const [x, y] = camera.project(middle);
    const length = formatLength(box.max[axis] - box.min[axis]);
    drawText(ctx, `${name}  ${length}`, x, y - 6, 'center');
  });
};

const drawScaleBar = (ctx: CanvasRenderingContext2D, camera: Camera) => {
  const length = roundDown(SCALE_BAR_TARGET_WIDTH / camera.scale);
  const y = camera.height - MARGIN;
  ctx.fillStyle = INK;
  ctx.fillRect(MARGIN, y - 4, length * camera.scale, 4);
  drawText(ctx, formatLength(length), MARGIN, y - 12, 'left');
};

const drawLegend = (ctx: CanvasRenderingContext2D, camera: Camera, legend: Legend) => {
  const x = camera.width - MARGIN - COLOR_BAR_WIDTH;
  const y = camera.height - MARGIN - 16;
  const gradient = ctx.createLinearGradient(x, 0, x + COLOR_BAR_WIDTH, 0);
  const stops = cssGradientStops(legend.colormap);
  stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y - 10, COLOR_BAR_WIDTH, 10);
  ctx.strokeStyle = FAINT_INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 0.5, y - 10.5, COLOR_BAR_WIDTH + 1, 11);
  drawText(ctx, legend.title, x, y - 18, 'left');
  drawText(ctx, legend.low, x, y + 16, 'left');
  drawText(ctx, legend.high, x + COLOR_BAR_WIDTH, y + 16, 'right');
};

/** Draw what isn't data. The context must be scaled to CSS pixels. */
export const drawOverlay = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  legend: Legend,
  box?: Box,
) => {
  ctx.font = FONT;
  ctx.textBaseline = 'alphabetic';
  if (box) drawBox(ctx, camera, box);
  drawScaleBar(ctx, camera);
  drawLegend(ctx, camera, legend);
};
