import { PredictionFormatError } from '@/pages/TaskGrading/lib/predictions';
import { download, LoadError, loadOptional } from '@/pages/TaskGrading/useGradingResult';
import { useCallback, useEffect, useState } from 'react';
import type { CaseResult } from './lib/results';
import { parseResults } from './lib/results';

export type LoadState =
  | { status: 'loading' }
  | { status: 'done'; cases: CaseResult[]; previewUrl?: string }
  | { status: 'error'; code: string; detail: string };

export const useSegmentationResult = (taskId: string) => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let previewUrl: string | undefined;
    setState({ status: 'loading' });

    const load = async () => {
      const response = await download(taskId, 'segmentation_results.csv', controller.signal);
      const cases = parseResults(await response.text());
      const preview = await loadOptional(async () =>
        (await download(taskId, 'preview_image.png', controller.signal)).blob(),
      );
      if (controller.signal.aborted) return;
      if (preview.status === 'done') previewUrl = URL.createObjectURL(preview.data);
      setState({ status: 'done', cases, previewUrl });
    };
    load().catch((e) => {
      if (controller.signal.aborted) return;
      const code =
        e instanceof LoadError ? e.code : e instanceof PredictionFormatError ? 'format' : 'unknown';
      setState({ status: 'error', code, detail: e?.message ?? '' });
    });

    return () => {
      controller.abort();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [taskId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
};
