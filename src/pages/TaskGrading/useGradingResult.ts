import { getTaskOutputFile } from '@/services/backend/tasks';
import { useCallback, useEffect, useState } from 'react';
import { findPanels, getSampledRows } from './lib/heatmaps';
import { parseCsv, parsePredictions, PredictionFormatError } from './lib/predictions';
import type { Box, Heatmaps, LoadErrorCode, Metrics, Predictions } from './lib/types';

/** `missing` is normal, because the algorithm writes some files only in some cases. */
export type Optional<T> = { status: 'done'; data: T } | { status: 'missing' } | { status: 'error' };

export type GradingResult = {
  predictions: Predictions;
  metrics: Optional<Metrics>;
  heatmaps: Optional<Heatmaps>;
  /** Number of images that the algorithm couldn't read. */
  unreadable: Optional<number>;
};

export type LoadState =
  | { status: 'loading' }
  | { status: 'done'; data: GradingResult }
  | { status: 'error'; code: LoadErrorCode | API.ErrorMessageId; detail: string };

export class LoadError extends Error {
  constructor(public code: LoadErrorCode | API.ErrorMessageId, detail: string) {
    super(detail);
  }
}

export const download = async (id: string, fileName: string, signal: AbortSignal): Promise<Response> => {
  let url: string | undefined;
  try {
    // the link is valid for a short time, so it's requested for every attempt
    const file = await getTaskOutputFile({ id, file_path: fileName }, { skipErrorHandler: true });
    url = file?.url;
  } catch (e: any) {
    throw new LoadError(e?.response?.data?.id ?? 'unknown', e?.message ?? '');
  }
  if (!url) throw new LoadError('missing', '');

  let response: Response;
  try {
    response = await fetch(url, { credentials: 'omit', signal });
  } catch (e) {
    // the browser gives the same error whether the network failed or CORS isn't configured
    throw new LoadError('network', String(e));
  }
  if (!response.ok) {
    // S3 may answer 403 instead of 404 when the object doesn't exist
    const isMissing = response.status === 403 || response.status === 404;
    throw new LoadError(isMissing ? 'missing' : 'network', `HTTP ${response.status}`);
  }
  return response;
};

export const loadOptional = async <T>(load: () => Promise<T>): Promise<Optional<T>> => {
  try {
    return { status: 'done', data: await load() };
  } catch (e) {
    return { status: e instanceof LoadError && e.code === 'missing' ? 'missing' : 'error' };
  }
};

const MAX_SCAN_WIDTH = 1000;

const readHeatmaps = async (blob: Blob, imageCount: number): Promise<Heatmaps> => {
  const bitmap = await createImageBitmap(blob);
  // a small copy is enough to find the panels
  const scale = Math.min(1, MAX_SCAN_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const found = findPanels(data, canvas.width, canvas.height);

  // leave out the blurred edge of the small copy
  const toFullSize = ({ x, y, width, height }: Box) => ({
    x: (x + 1) / scale,
    y: (y + 1) / scale,
    width: (width - 2) / scale,
    height: (height - 2) / scale,
  });
  const rows = found.length <= imageCount ? getSampledRows(found.length, imageCount) : [];
  return {
    url: URL.createObjectURL(blob),
    bitmap,
    panels: new Map(
      rows.map((row, i) => [
        row,
        { image: toFullSize(found[i].image), heatmap: toFullSize(found[i].heatmap) },
      ]),
    ),
  };
};

const releaseHeatmaps = (heatmaps: Optional<Heatmaps>) => {
  if (heatmaps.status !== 'done') return;
  URL.revokeObjectURL(heatmaps.data.url);
  heatmaps.data.bitmap.close();
};

const loadResult = async (id: string, signal: AbortSignal): Promise<GradingResult> => {
  const text = await (await download(id, 'predictions.csv', signal)).text();
  const predictions = parsePredictions(text);
  const imageCount = predictions.images.length;
  if (!imageCount) throw new LoadError('empty', '');

  const [metrics, unreadable, heatmaps] = await Promise.all([
    loadOptional<Metrics>(async () => (await download(id, 'metrics.json', signal)).json()),
    loadOptional(async () => {
      const response = await download(id, 'unreadable_images.csv', signal);
      return Math.max(0, parseCsv(await response.text()).length - 1);
    }),
    loadOptional(async () =>
      readHeatmaps(await (await download(id, 'gradcam.png', signal)).blob(), imageCount),
    ),
  ]);
  return { predictions, metrics, heatmaps, unreadable };
};

export const useGradingResult = (taskId: string) => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let result: GradingResult | undefined;
    setState({ status: 'loading' });

    loadResult(taskId, controller.signal).then(
      (data) => {
        if (controller.signal.aborted) {
          releaseHeatmaps(data.heatmaps);
          return;
        }
        result = data;
        setState({ status: 'done', data });
      },
      (e) => {
        if (controller.signal.aborted) return;
        const code =
          e instanceof LoadError
            ? e.code
            : e instanceof PredictionFormatError
            ? 'format'
            : 'unknown';
        setState({ status: 'error', code, detail: e?.message ?? '' });
      },
    );

    return () => {
      controller.abort();
      if (result) releaseHeatmaps(result.heatmaps);
    };
  }, [taskId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
};
