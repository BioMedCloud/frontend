import { Request, Response } from 'express';

// Simulated result of the ResNet-50 algorithm, for a labelled and an unlabelled task.
const CLASS_NAMES = ['0_No_DR', '1_Mild_NPDR', '2_Moderate_NPDR', '3_Severe_NPDR', '4_PDR'];
const CLASS_SHARES = [0.45, 0.6, 0.82, 0.92, 1];
const CLASSES = CLASS_NAMES.map((_, i) => i);
const LABELLED_COUNT = 240;
const UNLABELLED_COUNT = 5600;

/** Random numbers that are the same every time. */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
};

const simulateImages = (count: number) => {
  const random = createRandom(2026);
  return Array.from({ length: count }, (_, i) => {
    const share = random();
    const actual = CLASS_SHARES.findIndex((limit) => share <= limit);
    const center = actual + (random() + random() + random() - 1.5) * 1.3;
    const weights = CLASSES.map((k) => Math.exp(-2.2 * (k - center) ** 2) + 0.002 * random());
    const sum = weights.reduce((a, b) => a + b, 0);
    const probabilities = weights.map((w) => w / sum);
    const predicted = probabilities.indexOf(Math.max(...probabilities));
    const image = `simulated/SIM_${String(i + 1).padStart(4, '0')}.jpg`;
    return { image, probabilities, predicted, actual };
  });
};

const toCsv = (count: number, isLabelled: boolean) => {
  const header = ['image', ...CLASS_NAMES.map((name) => `prob_${name}`), 'pred_idx', 'pred_class'];
  if (isLabelled) header.push('true_idx', 'true_class');
  const rows = simulateImages(count).map(({ image, probabilities, predicted, actual }) => [
    image,
    ...probabilities,
    predicted,
    CLASS_NAMES[predicted],
    ...(isLabelled ? [actual, CLASS_NAMES[actual]] : []),
  ]);
  return [header, ...rows].map((row) => row.join(',')).join('\n') + '\n';
};

const getMetrics = () => {
  const images = simulateImages(LABELLED_COUNT);
  const total = images.length;
  const matrix = CLASSES.map(() => CLASSES.map(() => 0));
  images.forEach(({ actual, predicted }) => {
    matrix[actual][predicted]++;
  });

  const predictedTotals = CLASSES.map((j) => matrix.reduce((sum, row) => sum + row[j], 0));
  let observed = 0;
  let expected = 0;
  matrix.forEach((row, i) => {
    const rowTotal = row.reduce((a, b) => a + b, 0);
    row.forEach((count, j) => {
      observed += (i - j) ** 2 * count;
      expected += ((i - j) ** 2 * rowTotal * predictedTotals[j]) / total;
    });
  });

  // area under the ROC curve of one class against the others
  const getAuc = (k: number) => {
    const positive = images.filter(({ actual }) => actual === k);
    const negative = images.filter(({ actual }) => actual !== k);
    const wins = positive.flatMap((a) =>
      negative.filter((b) => a.probabilities[k] > b.probabilities[k]),
    );
    return wins.length / (positive.length * negative.length);
  };

  const referable = images.filter(({ actual }) => actual >= 2);
  const other = images.filter(({ actual }) => actual < 2);
  return {
    n_images: total,
    accuracy: matrix.reduce((sum, row, i) => sum + row[i], 0) / total,
    macro_auc: CLASSES.reduce((sum, k) => sum + getAuc(k), 0) / CLASSES.length,
    quadratic_weighted_kappa: 1 - observed / expected,
    confusion_matrix: matrix,
    'referable_dr(>=moderate)': {
      sensitivity: referable.filter(({ predicted }) => predicted >= 2).length / referable.length,
      specificity: other.filter(({ predicted }) => predicted < 2).length / other.length,
    },
  };
};

const LABELLED_TASK = '10';
const sendUrl = (req: Request, res: Response, path: string) =>
  res.json({ url: `http://${req.headers.host}/mock/${path}` });

export default {
  'GET /api/tasks/:id/output/predictions.csv': (req: Request, res: Response) =>
    sendUrl(req, res, req.params.id === LABELLED_TASK ? 'labelled.csv' : 'unlabelled.csv'),
  'GET /api/tasks/:id/output/metrics.json': (req: Request, res: Response) =>
    sendUrl(req, res, req.params.id === LABELLED_TASK ? 'metrics.json' : 'missing'),
  'GET /api/tasks/:id/output/gradcam.png': (req: Request, res: Response) =>
    sendUrl(req, res, 'gradcam.png'),
  'GET /api/tasks/:id/output/unreadable_images.csv': (req: Request, res: Response) =>
    sendUrl(req, res, 'missing'),
  'GET /mock/labelled.csv': (req: Request, res: Response) => {
    res.type('text/csv').send(toCsv(LABELLED_COUNT, true));
  },
  'GET /mock/unlabelled.csv': (req: Request, res: Response) => {
    res.type('text/csv').send(toCsv(UNLABELLED_COUNT, false));
  },
  'GET /mock/metrics.json': (req: Request, res: Response) => {
    res.json(getMetrics());
  },
  // S3 answers 403 for a file that doesn't exist
  'GET /mock/missing': (req: Request, res: Response) => {
    res.status(403).end();
  },
};
