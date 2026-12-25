import { parseResults } from './results';

const HEADER =
  'case,status,volume_ml,reference_volume_ml,dice,hd95_mm,shape,spacing_mm,segmentation_seconds,error';

test('reads cases with and without a reference mask', () => {
  const text = `${HEADER}\r\na,ok,255.7,253.1,0.954,2.76,512x512x55,1x1x5,37.7,\r\nb,ok,100,,,,512x512x55,1x1x5,30,\r\n`;
  expect(parseResults(text)).toEqual([
    {
      name: 'a',
      isFailed: false,
      volume: 255.7,
      referenceVolume: 253.1,
      dice: 0.954,
      hd95: 2.76,
      error: '',
    },
    { name: 'b', isFailed: false, volume: 100, error: '' },
  ]);
});

test('keeps failed cases', () => {
  const text = `${HEADER}\na,failed,,,0.0,,,,,"ValueError: 4D, not 3D"\n`;
  expect(parseResults(text)).toEqual([
    { name: 'a', isFailed: true, dice: 0, error: 'ValueError: 4D, not 3D' },
  ]);
});

test('rejects other tables', () => {
  expect(() => parseResults('image,pred_idx\na,1\n')).toThrow('Missing columns');
  expect(() => parseResults(`${HEADER}\na,ok\n`)).toThrow('Row 2');
  expect(() => parseResults(`${HEADER}\na,ok,x,,,,,,,\n`)).toThrow('Row 2');
});
