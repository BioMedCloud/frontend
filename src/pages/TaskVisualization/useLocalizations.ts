import { getTaskOutputFile } from '@/services/backend/tasks';
import { useCallback, useEffect, useState } from 'react';
import type { LoadErrorCode, LocalizationData, WorkerMessage } from './lib/types';

export type LoadState =
  | { status: 'loading'; loaded: number; total: number; rows: number }
  | { status: 'done'; data: LocalizationData }
  | { status: 'error'; code: LoadErrorCode | API.ErrorMessageId; detail: string };

const START: LoadState = { status: 'loading', loaded: 0, total: 0, rows: 0 };

/** Load the localizations of a task in a worker, so that the page stays responsive. */
export const useLocalizations = (taskId: string) => {
  const [state, setState] = useState<LoadState>(START);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;
    let worker: Worker | undefined;
    setState(START);

    const run = async () => {
      let url: string | undefined;
      try {
        // the link is valid for a short time, so it's requested for every attempt
        const file = await getTaskOutputFile(
          { id: taskId, file_path: 'coordinates.csv' },
          { skipErrorHandler: true },
        );
        url = file?.url;
      } catch (e: any) {
        if (!isActive) return;
        const code = e?.response?.data?.id ?? 'unknown';
        setState({ status: 'error', code, detail: e?.message ?? '' });
        return;
      }
      if (!isActive) return;
      if (!url) {
        setState({ status: 'error', code: 'missing', detail: '' });
        return;
      }

      worker = new Worker(new URL('./lib/loader.worker.ts', import.meta.url));
      worker.onmessage = ({ data: message }: MessageEvent<WorkerMessage>) => {
        if (message.type === 'progress') {
          setState({ ...message, status: 'loading' });
          return;
        }
        worker?.terminate();
        if (message.type === 'done') setState({ status: 'done', data: message.data });
        else setState({ status: 'error', code: message.code, detail: message.detail });
      };
      worker.onerror = (event) => {
        worker?.terminate();
        setState({ status: 'error', code: 'unknown', detail: event.message ?? '' });
      };
      worker.postMessage({ url });
    };
    run();

    return () => {
      isActive = false;
      worker?.terminate();
    };
  }, [taskId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
};
