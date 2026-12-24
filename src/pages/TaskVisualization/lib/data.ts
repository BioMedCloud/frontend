import type { Box, Vec3 } from './camera';
import type {
  ColorBy,
  Field,
  FilterField,
  Filters,
  LocalizationData,
  Range,
  ViewSettings,
} from './types';
import { FIELDS, STRIDE } from './types';

export const is3D = (data: LocalizationData) => Boolean(data.stats.z);

/** The box which holds nearly all localizations, without rare outliers. */
export const getBox = ({ stats }: LocalizationData): Box => {
  const bound = (key: 'low' | 'high') =>
    (['x', 'y', 'z'] as const).map((field) => stats[field]?.[key] ?? 0) as Vec3;
  return { min: bound('low'), max: bound('high') };
};

/** Limits of a filter. Frames are complete, other fields leave out rare outliers. */
export const getFilterLimits = (data: LocalizationData, field: FilterField): Range | undefined => {
  const stats = data.stats[field];
  if (!stats) return undefined;
  return field === 'frame' ? [stats.min, stats.max] : [stats.low, stats.high];
};

/** The color scale follows the filter, so that a narrow range uses all colors. */
export const getColorRange = (data: LocalizationData, by: ColorBy, filters: Filters): Range => {
  const stats = by === 'density' ? undefined : data.stats[by];
  if (!stats || by === 'density') return [0, 1];
  const [low, high]: Range =
    by === 'frame' ? [stats.min, stats.max] : [stats.colorLow, stats.colorHigh];
  const filter = filters[by];
  return filter ? [Math.max(low, filter[0]), Math.min(high, filter[1])] : [low, high];
};

/** Count what the filters keep, among the localizations in memory. */
export const countFiltered = (data: LocalizationData, filters: Filters): number => {
  const active = (Object.entries(filters) as [Field, Range | undefined][]).flatMap(
    ([field, range]) => (range ? [{ offset: FIELDS.indexOf(field), range }] : []),
  );
  if (!active.length) return data.count;
  let count = 0;
  for (const chunk of data.chunks) {
    for (let p = 0; p < chunk.length; p += STRIDE) {
      let isKept = true;
      for (const { offset, range } of active) {
        const value = chunk[p + offset];
        if (value < range[0] || value > range[1]) {
          isKept = false;
          break;
        }
      }
      if (isKept) count++;
    }
  }
  return count;
};

export const getInitialSettings = (data: LocalizationData): ViewSettings => ({
  mode: is3D(data) ? '3d' : '2d',
  colorBy: is3D(data) ? 'z' : 'density',
  colormap: is3D(data) ? 'viridis' : 'inferno',
  sigmaNm: 20,
  brightness: 0,
  zScale: 1,
  filters: {},
});
