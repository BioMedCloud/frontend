import type { ImageResult, Predictions } from './types';

export class PredictionFormatError extends Error {}

/** Split CSV text into rows. Image names may contain commas, quotes and line breaks. */
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  // a cell, quoted or not, and what ends it
  const pattern = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y;
  const source = text.replace(/^\uFEFF/, '');
  while (pattern.lastIndex < source.length) {
    const position = pattern.lastIndex;
    const match = pattern.exec(source);
    if (!match) throw new PredictionFormatError(`Invalid CSV at character ${position}`);
    const [, quoted, plain, end] = match;
    row.push(quoted === undefined ? plain : quoted.replace(/""/g, '"'));
    if (end !== ',') {
      if (row.length > 1 || row[0]) rows.push(row);
      row = [];
    }
  }
  // the text ended with a comma, so there's one more empty cell
  if (row.length) rows.push([...row, '']);
  return rows;
};

const PROBABILITY_PREFIX = 'prob_';

/** Read predictions.csv of a model which gives each image exactly one class. */
export const parsePredictions = (text: string): Predictions => {
  const [header, ...rows] = parseCsv(text);
  if (!header) return { classNames: [], images: [], isLabelled: false };

  const imageColumn = header.indexOf('image');
  const predictedColumn = header.indexOf('pred_idx');
  const actualColumn = header.indexOf('true_idx');
  const probabilityColumns = header.flatMap((name, i) =>
    name.startsWith(PROBABILITY_PREFIX) ? [i] : [],
  );
  if (imageColumn < 0 || predictedColumn < 0 || !probabilityColumns.length) {
    throw new PredictionFormatError(`Columns: ${header.join(', ')}`);
  }

  const classCount = probabilityColumns.length;
  const images = rows.map((row, index): ImageResult => {
    const fail = () => new PredictionFormatError(`Row ${index + 2}`);
    if (row.length !== header.length) throw fail();
    const readClass = (column: number) => {
      const value = row[column] === '' ? NaN : Number(row[column]);
      if (!Number.isInteger(value) || value < 0 || value >= classCount) throw fail();
      return value;
    };
    const probabilities = probabilityColumns.map((column) =>
      row[column] === '' ? NaN : Number(row[column]),
    );
    if (!probabilities.every(Number.isFinite)) throw fail();
    return {
      index,
      image: row[imageColumn],
      probabilities,
      predicted: readClass(predictedColumn),
      ...(actualColumn < 0 ? {} : { actual: readClass(actualColumn) }),
    };
  });

  return {
    classNames: probabilityColumns.map((column) => header[column].slice(PROBABILITY_PREFIX.length)),
    images,
    isLabelled: actualColumn >= 0,
  };
};

export const countByClass = ({ classNames, images }: Predictions, key: 'predicted' | 'actual') => {
  const counts = classNames.map(() => 0);
  images.forEach((image) => {
    const value = image[key];
    if (value !== undefined) counts[value]++;
  });
  return counts;
};
