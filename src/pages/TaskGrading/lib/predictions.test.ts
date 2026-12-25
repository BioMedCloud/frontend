import { countByClass, parseCsv, parsePredictions, PredictionFormatError } from './predictions';

const HEADER = 'image,prob_0_No_DR,prob_1_Mild_NPDR,pred_idx,pred_class';

describe('parseCsv', () => {
  it('reads quoted cells, both line endings and a byte order mark', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""\nz",2\n,3')).toEqual([
      ['a', 'b'],
      ['x, "y"\nz', '2'],
      ['', '3'],
    ]);
  });

  it('keeps empty cells at the end and skips empty lines', () => {
    expect(parseCsv('a,\n\nb,c\n')).toEqual([
      ['a', ''],
      ['b', 'c'],
    ]);
    expect(parseCsv('a,')).toEqual([['a', '']]);
    expect(parseCsv('')).toEqual([]);
  });

  it('rejects text after a quoted cell', () => {
    expect(() => parseCsv('"a"b,c')).toThrow(PredictionFormatError);
  });
});

describe('parsePredictions', () => {
  it('reads a file without labels', () => {
    const result = parsePredictions(`${HEADER}\ntest/a.jpg,0.25,7.5e-01,1,1_Mild_NPDR\n`);
    expect(result).toEqual({
      classNames: ['0_No_DR', '1_Mild_NPDR'],
      isLabelled: false,
      images: [{ index: 0, image: 'test/a.jpg', probabilities: [0.25, 0.75], predicted: 1 }],
    });
  });

  it('reads labels and counts both kinds of classes', () => {
    const result = parsePredictions(
      `${HEADER},true_idx,true_class\n` +
        'a.jpg,0.9,0.1,0,0_No_DR,1,1_Mild_NPDR\nb.jpg,0.8,0.2,0,0_No_DR,0,0_No_DR\n',
    );
    expect(result.isLabelled).toBe(true);
    expect(countByClass(result, 'predicted')).toEqual([2, 0]);
    expect(countByClass(result, 'actual')).toEqual([1, 1]);
  });

  it.each([
    ['other columns', 'x,y,frame\n1,2,3\n'],
    ['a class that does not exist', `${HEADER}\na.jpg,0.9,0.1,2,?\n`],
    ['a missing probability', `${HEADER}\na.jpg,,0.1,0,0_No_DR\n`],
    ['a cut-off row', `${HEADER}\na.jpg,0.9\n`],
  ])('rejects %s', (_, text) => {
    expect(() => parsePredictions(text)).toThrow(PredictionFormatError);
  });

  it('reads an empty file', () => {
    expect(parsePredictions('').images).toEqual([]);
    expect(parsePredictions(`${HEADER}\n`).images).toEqual([]);
  });
});
