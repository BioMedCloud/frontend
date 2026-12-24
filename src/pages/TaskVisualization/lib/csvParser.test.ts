import { TextDecoder } from 'util';
import { LocalizationCsvParser } from './csvParser';
import { LocalizationStore } from './store';
import { MISSING } from './types';

// jsdom doesn't have it
Object.assign(globalThis, { TextDecoder });

const parse = (text: string, pieceSize = text.length) => {
  const rows: number[][] = [];
  const parser = new LocalizationCsvParser((values) => rows.push(Array.from(values)));
  const bytes = Uint8Array.from(Buffer.from(text, 'utf-8'));
  for (let i = 0; i < bytes.length; i += pieceSize) parser.push(bytes.subarray(i, i + pieceSize));
  parser.finish();
  return { rows, parser };
};

const expectRow = (actual: number[], expected: number[]) =>
  expected.forEach((value, i) => expect(actual[i] / value || 1).toBeCloseTo(1, 5));

const TWO_D =
  'x,y,sub_x,sub_y,frame,LLR,intensity,background\n' +
  '1.25,-2.5e-1,0.1,0.2,0,-92516.0,1.5E+3,4\r\n' +
  '3,4,0,0,12,1,250.125,4';

const BIPLANE =
  'x,y,z,sub_x,sub_y,sub_z,sigma_x_um,sigma_y_um,sigma_z_um,intensity_p1,intensity_p2,' +
  'intensity_sum,background_p1,background_p2,background_sum,LLR,frame\n' +
  '10,20,-0.3,0,0,0,0.006,0.008,0.02,100,200,300,1,2,3,50,7.0\n';

describe('LocalizationCsvParser', () => {
  it('reads the output of the 2D algorithm', () => {
    const { rows, parser } = parse(TWO_D);
    expect(parser.hasZ).toBe(false);
    expect(rows).toHaveLength(2);
    expectRow(rows[0], [1.25, -0.25, 0, 0, 1500, MISSING]);
    expectRow(rows[1], [3, 4, 0, 12, 250.125, MISSING]);
  });

  it('reads the output of the biplane algorithm', () => {
    const { rows, parser } = parse(BIPLANE);
    expect(parser.hasZ).toBe(true);
    expectRow(rows[0], [10, 20, -0.3, 7, 300, Math.sqrt((0.006 ** 2 + 0.008 ** 2) / 2)]);
  });

  it('gives the same result wherever the file is split', () => {
    const expected = parse(TWO_D).rows;
    for (let size = 1; size < 40; size++) expect(parse(TWO_D, size).rows).toEqual(expected);
  });

  it('converts nanometers to micrometers', () => {
    const { rows } = parse(
      '\uFEFF"Frame-ID","x [nm]","y [nm]","z [nm]"\n1,1500.5,-4250.2,125.75\n',
    );
    expectRow(rows[0], [1.5005, -4.2502, 0.12575, 1]);
  });

  it('skips rows without a valid position and blank lines', () => {
    const { rows, parser } = parse('x,y,z,intensity\n1,2,nan,4\n\n,2,3,4\n1,2,inf,4\n1,2,3,\n');
    expect(parser.skipped).toBe(3);
    expect(rows).toHaveLength(1);
    expectRow(rows[0], [1, 2, 3, MISSING, MISSING, MISSING]);
  });

  it('rejects files with other columns or units', () => {
    expect(() => parse('<html>\n')).toThrow();
    expect(() => parse('x [px],y [px]\n1,2\n')).toThrow();
  });
});

describe('LocalizationStore', () => {
  it('keeps a uniform sample when the file is too long', () => {
    const store = new LocalizationStore(5000);
    for (let i = 0; i < 20000; i++) store.add(Float32Array.of(i, 0, 0, 0, 0, MISSING));
    store.shuffle();
    store.trim();
    expect(store.count).toBe(5000);
    expect(store.chunks[0]).toHaveLength(5000 * 6);
    const stats = store.stats(0)!;
    const kept = new Set(Array.from({ length: 5000 }, (_, i) => store.chunks[0][i * 6]));
    expect(kept.size).toBe(5000);
    const mean = Array.from(kept).reduce((a, b) => a + b, 0) / 5000;
    expect(Math.abs(mean - 10000)).toBeLessThan(500);
    expect(stats.histogram.reduce((a, b) => a + b, 0)).toBeGreaterThan(4900);
    expect(store.stats(5)).toBeUndefined();
  });
});
