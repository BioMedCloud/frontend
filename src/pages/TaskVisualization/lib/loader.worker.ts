import { CsvFormatError, LocalizationCsvParser } from './csvParser';
import { LocalizationStore } from './store';
import type { LoadErrorCode, LocalizationData, WorkerMessage } from './types';
import { FIELDS } from './types';

/** 240 MB in memory and as much on the GPU. */
const MAX_LOCALIZATIONS = 10_000_000;
const PROGRESS_INTERVAL_MS = 100;

const post = (message: WorkerMessage, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer);

const fail = (code: LoadErrorCode, detail: string) => post({ type: 'error', code, detail });

const load = async (url: string) => {
  let response: Response;
  try {
    response = await fetch(url, { credentials: 'omit' });
  } catch (e) {
    // the browser gives the same error whether the network failed or CORS isn't configured
    fail('network', String(e));
    return;
  }
  if (!response.ok || !response.body) {
    // S3 may answer 403 instead of 404 when the object doesn't exist
    const isMissing = response.status === 403 || response.status === 404;
    fail(isMissing ? 'missing' : 'network', `HTTP ${response.status}`);
    return;
  }

  const store = new LocalizationStore(MAX_LOCALIZATIONS);
  const parser = new LocalizationCsvParser((values) => store.add(values));
  const reader = response.body.getReader();
  const total = Number(response.headers.get('Content-Length')) || 0;
  let loaded = 0;
  let reportedAt = 0;

  for (;;) {
    let piece: ReadableStreamReadResult<Uint8Array>;
    try {
      piece = await reader.read();
    } catch (e) {
      fail('network', String(e));
      return;
    }
    if (piece.done) break;
    parser.push(piece.value);
    loaded += piece.value.length;
    const now = performance.now();
    if (now - reportedAt > PROGRESS_INTERVAL_MS) {
      reportedAt = now;
      post({ type: 'progress', loaded, total, rows: parser.total });
    }
  }
  parser.finish();
  post({ type: 'progress', loaded, total: loaded, rows: parser.total });

  if (!store.count) {
    fail('empty', '');
    return;
  }

  store.shuffle();
  store.trim();
  const stats: LocalizationData['stats'] = {};
  FIELDS.forEach((field, index) => {
    if (field === 'z' && !parser.hasZ) return;
    const fieldStats = store.stats(index);
    if (fieldStats) stats[field] = fieldStats;
  });

  post(
    {
      type: 'done',
      data: {
        chunks: store.chunks,
        count: store.count,
        total: parser.total,
        skipped: parser.skipped,
        stats,
      },
    },
    store.chunks.map((chunk) => chunk.buffer),
  );
};

self.onmessage = async (event: MessageEvent<{ url: string }>) => {
  try {
    await load(event.data.url);
  } catch (e) {
    fail(e instanceof CsvFormatError ? 'format' : 'unknown', e instanceof Error ? e.message : '');
  }
};
