import { Flex, Slider, Typography, theme } from 'antd';
import React from 'react';
import type { FieldStats, Range } from '../lib/types';

type Props = {
  label: string;
  limits: Range;
  stats: FieldStats;
  step: number;
  value?: Range;
  format: (value: number) => string;
  onChange: (value?: Range) => void;
};

/**
 * A range slider under a histogram. An end of the slider means no limit in that direction, so
 * outliers beyond it are kept.
 */
const RangeFilter: React.FC<Props> = ({ label, limits, stats, step, value, format, onChange }) => {
  const { token } = theme.useToken();
  // the slider works with whole steps, which avoids rounding errors at both ends
  const last = Math.max(1, Math.ceil((limits[1] - limits[0]) / step));
  const toValue = (index: number) => Math.min(limits[1], limits[0] + index * step);
  const toIndex = (v: number, fallback: number) =>
    Math.abs(v) > 1e30 ? fallback : Math.round((v - limits[0]) / step);
  const from = value ? toIndex(value[0], 0) : 0;
  const to = value ? toIndex(value[1], last) : last;

  const peak = Math.max(...stats.histogram, 1);
  const bins = stats.histogram.length;

  return (
    <div style={{ marginBottom: 12 }}>
      <Flex justify="space-between">
        <Typography.Text>{label}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {format(toValue(from))} – {format(toValue(to))}
        </Typography.Text>
      </Flex>
      <svg
        viewBox={`0 0 ${bins} 24`}
        preserveAspectRatio="none"
        aria-hidden
        style={{ display: 'block', width: '100%', height: 28, marginTop: 4 }}
      >
        {stats.histogram.map((count, i) => {
          const height = (count / peak) * 24;
          const position = ((i + 0.5) / bins) * last;
          const isKept = position >= from && position <= to;
          return (
            <rect
              key={i}
              x={i + 0.1}
              y={24 - height}
              width={0.8}
              height={height}
              fill={isKept ? token.colorPrimary : token.colorFill}
            />
          );
        })}
      </svg>
      <Slider
        range
        min={0}
        max={last}
        value={[from, to]}
        tooltip={{ formatter: (index) => format(toValue(index ?? 0)) }}
        ariaLabelForHandle={[label, label]}
        style={{ margin: '4px 0' }}
        onChange={([a, b]) =>
          onChange(
            a === 0 && b === last
              ? undefined
              : [a === 0 ? -3e38 : toValue(a), b === last ? 3e38 : toValue(b)],
          )
        }
      />
    </div>
  );
};

export default RangeFilter;
