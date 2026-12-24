import type { FieldStats } from './types';
import { MISSING, STRIDE } from './types';

/** Localizations per chunk, a power of two. */
const CHUNK_BITS = 18;
const CHUNK_SIZE = 1 << CHUNK_BITS;
const CHUNK_MASK = CHUNK_SIZE - 1;

const HISTOGRAM_BINS = 48;
const PERCENTILE_SAMPLE_SIZE = 200_000;
/** `MISSING` as it's read back from a `Float32Array`. */
const MISSING_F32 = Math.fround(MISSING);

/**
 * Keep up to `capacity` localizations. From a longer file, it keeps a uniform random sample.
 */
export class LocalizationStore {
  chunks: Float32Array[] = [];
  count = 0;
  private seen = 0;

  constructor(private capacity: number) {}

  add(values: Float32Array) {
    let index = this.count;
    this.seen++;
    if (this.count === this.capacity) {
      index = Math.floor(Math.random() * this.seen); // reservoir sampling
      if (index >= this.capacity) return;
    } else {
      if ((index & CHUNK_MASK) === 0) this.chunks.push(new Float32Array(CHUNK_SIZE * STRIDE));
      this.count++;
    }
    this.chunks[index >> CHUNK_BITS].set(values, (index & CHUNK_MASK) * STRIDE);
  }

  /** Put localizations in random order, so that the first ones are a uniform sample of all. */
  shuffle() {
    for (let i = this.count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = this.chunks[i >> CHUNK_BITS];
      const b = this.chunks[j >> CHUNK_BITS];
      let p = (i & CHUNK_MASK) * STRIDE;
      let q = (j & CHUNK_MASK) * STRIDE;
      for (let k = 0; k < STRIDE; k++, p++, q++) {
        const value = a[p];
        a[p] = b[q];
        b[q] = value;
      }
    }
  }

  /** Release the unused end of the last chunk. */
  trim() {
    const rest = this.count & CHUNK_MASK;
    if (rest) this.chunks.push(this.chunks.pop()!.slice(0, rest * STRIDE));
  }

  /** Must be called after `shuffle`, because percentiles are taken from the first localizations. */
  stats(field: number): FieldStats | undefined {
    let min = Infinity;
    let max = -Infinity;
    const sample: number[] = [];
    this.forEach(field, (value) => {
      if (value < min) min = value;
      if (value > max) max = value;
      if (sample.length < PERCENTILE_SAMPLE_SIZE) sample.push(value);
    });
    if (!sample.length) return undefined;

    const sorted = Float32Array.from(sample).sort();
    const percentile = (p: number) => sorted[Math.round((p / 100) * (sorted.length - 1))];
    const low = percentile(0.1);
    const high = percentile(99.9);

    const histogram: number[] = new Array(HISTOGRAM_BINS).fill(0);
    const scale = HISTOGRAM_BINS / (high - low || 1);
    this.forEach(field, (value) => {
      if (value < low || value > high) return;
      histogram[Math.min(HISTOGRAM_BINS - 1, Math.floor((value - low) * scale))]++;
    });

    return {
      min,
      max,
      low,
      high,
      colorLow: percentile(1),
      colorHigh: percentile(99),
      histogram,
    };
  }

  private forEach(field: number, visit: (value: number) => void) {
    let left = this.count;
    for (const chunk of this.chunks) {
      const end = Math.min(left * STRIDE, chunk.length);
      for (let p = field; p < end; p += STRIDE) {
        if (chunk[p] !== MISSING_F32) visit(chunk[p]);
      }
      left -= chunk.length / STRIDE;
    }
  }
}
