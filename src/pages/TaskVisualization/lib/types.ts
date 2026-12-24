/**
 * Values of one localization, in the order they are stored in memory.
 * Positions and precision are in micrometers.
 */
export const FIELDS = ['x', 'y', 'z', 'frame', 'intensity', 'sigma'] as const;
export type Field = (typeof FIELDS)[number];
export const STRIDE = FIELDS.length;

/** Marks a value which is absent or not finite, so that it never reaches the GPU as NaN. */
export const MISSING = -1e30;

export type FieldStats = {
  min: number;
  max: number;
  /** Robust limits (0.1 and 99.9 percentiles), so that outliers don't dominate the view. */
  low: number;
  high: number;
  /** Limits of the color scale (1 and 99 percentiles), same as the preview image. */
  colorLow: number;
  colorHigh: number;
  /** Counts of localizations in equal bins between `low` and `high`. */
  histogram: number[];
};

export type LocalizationData = {
  /** Interleaved values in random order, `STRIDE` floats per localization. */
  chunks: Float32Array[];
  /** Number of localizations kept in memory. */
  count: number;
  /** Number of valid localizations in the file. */
  total: number;
  /** Number of rows without a usable position. */
  skipped: number;
  /** A field which the file doesn't have is left out. */
  stats: Partial<Record<Field, FieldStats>>;
};

export type LoadErrorCode = 'network' | 'missing' | 'format' | 'empty' | 'unknown';

export type WorkerMessage =
  | { type: 'progress'; loaded: number; total: number; rows: number }
  | { type: 'done'; data: LocalizationData }
  | { type: 'error'; code: LoadErrorCode; detail: string };

export type FilterField = 'frame' | 'z' | 'intensity' | 'sigma';
export type Range = [number, number];
/** A field without a range is not filtered. */
export type Filters = Partial<Record<FilterField, Range>>;

export type ColorBy = 'density' | 'z' | 'frame' | 'intensity';
export type ViewMode = '2d' | '3d';
export type Plane = 'xy' | 'xz' | 'yz';

export type ViewSettings = {
  mode: ViewMode;
  colorBy: ColorBy;
  colormap: string;
  /** Sigma of the Gaussian drawn for each localization, in nanometers. */
  sigmaNm: number;
  /** Brightness in stops, 0 is the automatic level. */
  brightness: number;
  zScale: number;
  filters: Filters;
};
