import type { Box, HeatmapPanel } from './types';

/**
 * The algorithm draws heat maps for images at even distances in predictions.csv, and doesn't write
 * down which. This is the same calculation as `np.linspace(0, total - 1, count).astype(int)`.
 */
export const getSampledRows = (count: number, total: number): number[] => {
  const step = count > 1 ? (total - 1) / (count - 1) : 0;
  return Array.from({ length: count }, (_, i) =>
    i > 0 && i === count - 1 ? total - 1 : Math.trunc(i * step),
  );
};

// Panels are at least 11% of the width, and letters of the titles are far smaller.
const MIN_PANEL_WIDTH = 0.08;
const WHITE = 245;
// Share of a column that must be colored, because a photo may have some white pixels.
const MIN_COVERAGE = 0.8;

const getRuns = (length: number, isInside: (i: number) => boolean): [number, number][] => {
  const runs: [number, number][] = [];
  let start = -1;
  for (let i = 0; i <= length; i++) {
    const inside = i < length && isInside(i);
    if (inside && start < 0) start = i;
    if (!inside && start >= 0) {
      runs.push([start, i]);
      start = -1;
    }
  }
  return runs;
};

/**
 * Find the pictures in gradcam.png, which is a white sheet with up to 4 pairs per row: the image,
 * then the same image with its heat map. Returns no panels if the sheet looks different.
 */
export const findPanels = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): HeatmapPanel[] => {
  const isColored = (x: number, y: number) => {
    const p = (y * width + x) * 4;
    return pixels[p] < WHITE || pixels[p + 1] < WHITE || pixels[p + 2] < WHITE;
  };
  const minWidth = width * MIN_PANEL_WIDTH;

  const bands = getRuns(height, (y) =>
    getRuns(width, (x) => isColored(x, y)).some(([start, end]) => end - start >= minWidth),
  ).filter(([top, bottom]) => bottom - top >= minWidth);

  const panels: HeatmapPanel[] = [];
  for (const [top, bottom] of bands) {
    const boxes = getRuns(width, (x) => {
      let colored = 0;
      for (let y = top; y < bottom; y++) if (isColored(x, y)) colored++;
      return colored >= (bottom - top) * MIN_COVERAGE;
    })
      .filter(([left, right]) => right - left >= minWidth)
      .map(
        ([left, right]): Box => ({
          x: left,
          y: top,
          width: right - left,
          height: bottom - top,
        }),
      );
    const isSquare = boxes.every((box) => Math.abs(box.width / box.height - 1) < 0.1);
    if (!boxes.length || boxes.length % 2 || !isSquare) return [];
    for (let i = 0; i < boxes.length; i += 2) {
      panels.push({ image: boxes[i], heatmap: boxes[i + 1] });
    }
  }
  return panels;
};
