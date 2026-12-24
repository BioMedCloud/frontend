import { MISSING, STRIDE } from './types';

const LF = 10;
const CR = 13;
const SPACE = 32;
const QUOTE = 34;
const PLUS = 43;
const COMMA = 44;
const MINUS = 45;
const DOT = 46;
const ZERO = 48;
const NINE = 57;
const UPPER_E = 69;
const LOWER_E = 101;

export class CsvFormatError extends Error {}

// Where a column goes. The first values are the positions in a stored localization.
const X = 0;
const Y = 1;
const Z = 2;
const FRAME = 3;
const INTENSITY = 4;
const SIGMA_X = 5;
const SIGMA_Y = 6;
const SLOTS = 7;
const IGNORED = -1;

// The 2D algorithm writes `intensity`, the 3D one writes `intensity_sum`.
const COLUMN_SLOTS: Record<string, number> = {
  x: X,
  y: Y,
  z: Z,
  frame: FRAME,
  'frame-id': FRAME,
  intensity: INTENSITY,
  intensity_sum: INTENSITY,
  sigma_x_um: SIGMA_X,
  sigma_y_um: SIGMA_Y,
};

const UNIT_TO_UM: Record<string, number> = { um: 1, µm: 1, μm: 1, nm: 1e-3 };

/**
 * Parse `coordinates.csv` piece by piece, without keeping its text in memory.
 * Both algorithms write micrometers; a unit in the header, such as `x [nm]`, is converted.
 */
export class LocalizationCsvParser {
  total = 0;
  skipped = 0;
  hasSlot: boolean[] = new Array(SLOTS).fill(false);

  private header: number[] | null = [];
  private slots: number[] = [];
  private scales: number[] = [];

  private row = new Float64Array(SLOTS).fill(NaN);
  private out = new Float32Array(STRIDE);
  private column = 0;
  private slot = IGNORED;
  private rowHasContent = false;

  // the number being read
  private mantissa = 0;
  private digits = 0;
  private decimals = 0;
  private negative = false;
  private afterDot = false;
  private inExponent = false;
  private exponent = 0;
  private exponentNegative = false;
  private invalid = false;

  /** `onRow` must copy the values, because the array is reused. */
  constructor(private onRow: (values: Float32Array) => void) {}

  get hasZ() {
    return this.hasSlot[Z];
  }

  push(bytes: Uint8Array) {
    let i = 0;
    if (this.header) {
      while (i < bytes.length && bytes[i] !== LF) this.header.push(bytes[i++]);
      if (i === bytes.length) {
        if (this.header.length > 65536) throw new CsvFormatError('The header line is too long');
        return;
      }
      i++;
      this.readHeader();
    }

    for (; i < bytes.length; i++) {
      const c = bytes[i];
      if (c === COMMA) {
        this.endField();
        this.column++;
        this.slot = this.slots[this.column] ?? IGNORED;
        this.rowHasContent = true;
      } else if (c === LF) {
        this.endRow();
      } else if (c !== CR && c !== SPACE && c !== QUOTE) {
        this.rowHasContent = true;
        if (this.slot !== IGNORED) this.readNumberByte(c);
      }
    }
  }

  finish() {
    if (this.header) this.readHeader();
    this.endRow();
  }

  private readHeader() {
    const text = new TextDecoder().decode(new Uint8Array(this.header!));
    this.header = null;
    text.split(',').forEach((cell, index) => {
      const match = /^([^[]*)(?:\[(.*)\])?$/.exec(cell.replace(/"/g, '').trim().toLowerCase());
      const slot = COLUMN_SLOTS[match?.[1].trim() ?? ''] ?? IGNORED;
      const unit = match?.[2]?.trim();
      let scale = 1;
      if (slot === X || slot === Y || slot === Z) {
        scale = unit ? UNIT_TO_UM[unit] : 1;
        if (!scale) throw new CsvFormatError(`Unsupported unit: ${cell.trim()}`);
      }
      const isDuplicate = slot !== IGNORED && this.hasSlot[slot];
      this.slots[index] = isDuplicate ? IGNORED : slot;
      this.scales[index] = scale;
      if (slot !== IGNORED) this.hasSlot[slot] = true;
    });
    if (!this.hasSlot[X] || !this.hasSlot[Y]) {
      throw new CsvFormatError('Columns "x" and "y" are required');
    }
    this.slot = this.slots[0];
  }

  private readNumberByte(c: number) {
    if (c >= ZERO && c <= NINE) {
      if (this.inExponent) {
        this.exponent = this.exponent * 10 + (c - ZERO);
      } else {
        this.mantissa = this.mantissa * 10 + (c - ZERO);
        this.digits++;
        if (this.afterDot) this.decimals++;
      }
    } else if (c === DOT) {
      this.afterDot = true;
    } else if (c === MINUS) {
      if (this.inExponent) this.exponentNegative = true;
      else this.negative = true;
    } else if ((c === LOWER_E || c === UPPER_E) && this.digits > 0) {
      this.inExponent = true;
    } else if (c !== PLUS) {
      this.invalid = true; // such as "nan" and "inf"
    }
  }

  private endField() {
    if (this.slot === IGNORED) return;
    if (this.digits > 0 && !this.invalid) {
      const power = (this.exponentNegative ? -this.exponent : this.exponent) - this.decimals;
      const value =
        power < 0 ? this.mantissa / Math.pow(10, -power) : this.mantissa * Math.pow(10, power);
      this.row[this.slot] = (this.negative ? -value : value) * this.scales[this.column];
    }
    this.mantissa = 0;
    this.digits = 0;
    this.decimals = 0;
    this.negative = false;
    this.afterDot = false;
    this.inExponent = false;
    this.exponent = 0;
    this.exponentNegative = false;
    this.invalid = false;
  }

  private endRow() {
    this.endField();
    if (this.rowHasContent) this.emitRow();
    this.row.fill(NaN);
    this.column = 0;
    this.slot = this.slots[0];
    this.rowHasContent = false;
  }

  private emitRow() {
    const { row, out } = this;
    const z = this.hasZ ? row[Z] : 0;
    if (!Number.isFinite(row[X]) || !Number.isFinite(row[Y]) || !Number.isFinite(z)) {
      this.skipped++;
      return;
    }
    // the lateral precision is the root mean square of both directions
    const sigma = Math.sqrt((row[SIGMA_X] * row[SIGMA_X] + row[SIGMA_Y] * row[SIGMA_Y]) / 2);
    out[0] = row[X];
    out[1] = row[Y];
    out[2] = z;
    out[3] = Number.isFinite(row[FRAME]) ? row[FRAME] : MISSING;
    out[4] = Number.isFinite(row[INTENSITY]) ? row[INTENSITY] : MISSING;
    out[5] = Number.isFinite(sigma) ? sigma : MISSING;
    this.total++;
    this.onRow(out);
  }
}
