type Rgb = [number, number, number];

const parse = (hexes: string): Rgb[] =>
  hexes
    .split(' ')
    .map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb);

/**
 * Evenly spaced colors of the matplotlib color maps with the same names.
 * Viridis starts later, because its darkest colors can't be seen on black.
 */
const STOPS: Record<string, Rgb[]> = {
  viridis: parse('3b528b 2c728e 21918c 28ae80 5ec962 addc30 fde725'),
  turbo: parse(
    '30123b 4145ab 4675ed 39a2fc 1bcfd4 24eca6 61fc6c a4fc3b d1e834 f3c63a fe9b2d f36315 d93806 b11901 7a0402',
  ),
  inferno: parse('000004 210c4a 57106e 8a226a bc3754 e45a31 f98e09 f9cb35 fcffa4'),
  hot: parse('000000 550000 aa0000 ff0000 ff5500 ffaa00 ffff00 ffff80 ffffff'),
  gray: parse('000000 ffffff'),
};

/** For the density, black means no localization. */
export const DENSITY_COLORMAPS = ['inferno', 'hot', 'gray'];
/** For a value, such as depth. */
export const VALUE_COLORMAPS = ['viridis', 'turbo'];

const LUT_SIZE = 256;

/** RGBA bytes of a lookup table with 256 colors. */
export const createLut = (name: string): Uint8Array => {
  const stops = STOPS[name];
  const lut = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const t = (i / (LUT_SIZE - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    for (let c = 0; c < 3; c++) {
      lut[i * 4 + c] = Math.round(stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (t - k));
    }
    lut[i * 4 + 3] = 255;
  }
  return lut;
};

export const cssGradientStops = (name: string): string[] =>
  STOPS[name].map(([r, g, b]) => `rgb(${r}, ${g}, ${b})`);
