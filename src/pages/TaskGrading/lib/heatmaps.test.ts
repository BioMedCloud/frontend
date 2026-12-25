import { findPanels, getSampledRows } from './heatmaps';

describe('getSampledRows', () => {
  // expected values are from np.linspace(0, total - 1, count).astype(int)
  it.each([
    [8, 507, [0, 72, 144, 216, 289, 361, 433, 506]],
    [8, 5590, [0, 798, 1596, 2395, 3193, 3992, 4790, 5589]],
    [1, 507, [0]],
    [3, 3, [0, 1, 2]],
    [0, 507, []],
  ])('gives the rows of %i heat maps among %i images', (count, total, rows) => {
    expect(getSampledRows(count, total)).toEqual(rows);
  });
});

/** A white sheet with colored rectangles. */
const draw = (width: number, height: number, boxes: number[][]) => {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  boxes.forEach(([left, top, w, h]) => {
    for (let y = top; y < top + h; y++) {
      for (let x = left; x < left + w; x++)
        pixels.fill(40, (y * width + x) * 4, (y * width + x) * 4 + 3);
    }
  });
  return pixels;
};

describe('findPanels', () => {
  const row = (top: number, count: number) =>
    Array.from({ length: count }, (_, i) => [5 + i * 50, top, 46, 46]);

  it('finds pairs in full and partial rows and ignores titles', () => {
    const title = [
      [10, 4, 4, 5],
      [16, 4, 4, 5],
    ];
    const pixels = draw(400, 130, [...title, ...row(12, 8), ...row(74, 2)]);
    const panels = findPanels(pixels, 400, 130);
    expect(panels).toHaveLength(5);
    expect(panels[0]).toEqual({
      image: { x: 5, y: 12, width: 46, height: 46 },
      heatmap: { x: 55, y: 12, width: 46, height: 46 },
    });
    expect(panels[4].heatmap).toEqual({ x: 55, y: 74, width: 46, height: 46 });
  });

  it('gives nothing for another layout', () => {
    expect(findPanels(draw(400, 70, row(12, 3)), 400, 70)).toEqual([]);
    expect(
      findPanels(
        draw(400, 70, [
          [5, 12, 200, 46],
          [215, 12, 46, 46],
        ]),
        400,
        70,
      ),
    ).toEqual([]);
    expect(findPanels(draw(400, 70, []), 400, 70)).toEqual([]);
  });
});
