export type ImageResult = {
  /** Position in predictions.csv. */
  index: number;
  image: string;
  /** One value per class, in the order of `Predictions.classNames`. */
  probabilities: number[];
  predicted: number;
  /** Only when the input had labels. */
  actual?: number;
};

export type Predictions = {
  classNames: string[];
  images: ImageResult[];
  isLabelled: boolean;
};

type Interval = [number | null, number | null];

type Endpoint = {
  sensitivity: number | null;
  specificity: number | null;
  sensitivity_ci95?: Interval;
  specificity_ci95?: Interval;
};

/** The parts of metrics.json which the page shows. A value is null if it can't be calculated. */
export type Metrics = {
  n_images: number;
  accuracy: number | null;
  macro_auc: number | null;
  quadratic_weighted_kappa?: number | null;
  referable_dr_auc?: number | null;
  confusion_matrix?: number[][];
  ci95?: Record<string, Interval>;
  'referable_dr(>=moderate)'?: Endpoint;
};

/** Area of a picture, in pixels. */
export type Box = { x: number; y: number; width: number; height: number };

/** The two pictures of one image in gradcam.png. */
export type HeatmapPanel = { image: Box; heatmap: Box };

export type Heatmaps = {
  /** gradcam.png, always shown as a whole when the panels can't be separated. */
  url: string;
  bitmap: ImageBitmap;
  /** By position in predictions.csv. Empty if the panels can't be separated. */
  panels: Map<number, HeatmapPanel>;
};

export type LoadErrorCode = 'network' | 'missing' | 'format' | 'empty' | 'unknown';
