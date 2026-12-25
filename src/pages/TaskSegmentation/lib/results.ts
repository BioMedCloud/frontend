import { parseCsv, PredictionFormatError } from '@/pages/TaskGrading/lib/predictions';

export type CaseResult = {
  name: string;
  isFailed: boolean;
  /** Undefined if the case failed. */
  volume?: number;
  /** The next three are undefined if the case has no reference mask. */
  referenceVolume?: number;
  dice?: number;
  /** Also undefined if one of the masks is empty. */
  hd95?: number;
  error: string;
};

/** Read segmentation_results.csv. */
export const parseResults = (text: string): CaseResult[] => {
  const [header, ...rows] = parseCsv(text);
  if (!header) return [];
  const missing = [
    'case',
    'status',
    'volume_ml',
    'reference_volume_ml',
    'dice',
    'hd95_mm',
    'error',
  ].filter((name) => !header.includes(name));
  if (missing.length) throw new PredictionFormatError(`Missing columns: ${missing.join(', ')}`);

  return rows.map((row, index) => {
    if (row.length !== header.length) throw new PredictionFormatError(`Row ${index + 2}`);
    const read = (name: string) => row[header.indexOf(name)];
    const readNumber = (name: string) => {
      const value = read(name);
      if (value === '') return undefined;
      if (!Number.isFinite(Number(value))) throw new PredictionFormatError(`Row ${index + 2}`);
      return Number(value);
    };
    return {
      name: read('case'),
      isFailed: read('status') !== 'ok',
      volume: readNumber('volume_ml'),
      referenceVolume: readNumber('reference_volume_ml'),
      dice: readNumber('dice'),
      hd95: readNumber('hd95_mm'),
      error: read('error'),
    };
  });
};
