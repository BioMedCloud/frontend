import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Button, Card, Flex, Segmented, Select, Slider, Typography } from 'antd';
import React from 'react';
import { DENSITY_COLORMAPS, VALUE_COLORMAPS, cssGradientStops } from '../lib/colormaps';
import { getFilterLimits, is3D } from '../lib/data';
import type { ColorBy, FilterField, LocalizationData, ViewSettings } from '../lib/types';
import RangeFilter from './RangeFilter';

type Props = {
  data: LocalizationData;
  settings: ViewSettings;
  onChange: (changes: Partial<ViewSettings>) => void;
};

const LabeledSlider: React.FC<{
  label: string;
  text: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}> = ({ label, text, ...slider }) => (
  <div>
    <Flex justify="space-between">
      <Typography.Text>{label}</Typography.Text>
      <Typography.Text type="secondary">{text}</Typography.Text>
    </Flex>
    <Slider
      {...slider}
      tooltip={{ open: false }}
      ariaLabelForHandle={label}
      style={{ margin: '8px 0 12px' }}
    />
  </div>
);

const ControlPanel: React.FC<Props> = ({ data, settings, onChange }) => {
  const intl = useIntl();
  const { mode, colorBy, colormap, sigmaNm, brightness, zScale, filters } = settings;
  const { stats } = data;

  const fieldLabels: Record<FilterField, string> = {
    frame: intl.formatMessage({ id: MID('pages.visualization.field.frame') }),
    z: intl.formatMessage({ id: MID('pages.visualization.field.z') }),
    intensity: intl.formatMessage({ id: MID('pages.visualization.field.intensity') }),
    sigma: intl.formatMessage({ id: MID('pages.visualization.field.sigma') }),
  };

  const colorOptions: { value: ColorBy; label: string }[] = [
    { value: 'density', label: intl.formatMessage({ id: MID('pages.visualization.density') }) },
    ...(['z', 'frame', 'intensity'] as const)
      .filter((field) => stats[field])
      .map((field) => ({ value: field, label: fieldLabels[field] })),
  ];

  const colormapOptions = (colorBy === 'density' ? DENSITY_COLORMAPS : VALUE_COLORMAPS).map(
    (name) => ({
      value: name,
      label: (
        <Flex align="center" gap={8}>
          <span
            style={{
              width: 64,
              height: 12,
              borderRadius: 2,
              background: `linear-gradient(to right, ${cssGradientStops(name).join(', ')})`,
            }}
          />
          {name[0].toUpperCase() + name.slice(1)}
        </Flex>
      ),
    }),
  );

  const formats: Record<FilterField, (value: number) => string> = {
    frame: (v) => Math.round(v).toLocaleString(),
    z: (v) => `${v.toFixed(3)} µm`,
    intensity: (v) => Math.round(v).toLocaleString(),
    sigma: (v) => `${(v * 1000).toFixed(1)} nm`,
  };

  return (
    <Flex vertical gap={16}>
      <Card size="small" title={intl.formatMessage({ id: MID('pages.visualization.display') })}>
        {is3D(data) && (
          <Segmented
            block
            value={mode}
            options={[
              { value: '2d', label: intl.formatMessage({ id: MID('pages.visualization.mode2d') }) },
              { value: '3d', label: intl.formatMessage({ id: MID('pages.visualization.mode3d') }) },
            ]}
            onChange={(value) => onChange({ mode: value as ViewSettings['mode'] })}
            style={{ marginBottom: 12 }}
          />
        )}
        <Typography.Text>
          {intl.formatMessage({ id: MID('pages.visualization.colorBy') })}
        </Typography.Text>
        <Flex gap={8} style={{ margin: '4px 0 12px' }}>
          <Select
            value={colorBy}
            options={colorOptions}
            aria-label={intl.formatMessage({ id: MID('pages.visualization.colorBy') })}
            onChange={(value) => {
              const isSameKind = (value === 'density') === (colorBy === 'density');
              const first = value === 'density' ? DENSITY_COLORMAPS[0] : VALUE_COLORMAPS[0];
              onChange({ colorBy: value, colormap: isSameKind ? colormap : first });
            }}
            style={{ flex: 1, minWidth: 0 }}
          />
          <Select
            value={colormap}
            options={colormapOptions}
            aria-label={intl.formatMessage({ id: MID('pages.visualization.colormap') })}
            onChange={(value) => onChange({ colormap: value })}
            style={{ flex: 1.3, minWidth: 0 }}
          />
        </Flex>
        <LabeledSlider
          label={intl.formatMessage({ id: MID('pages.visualization.pointSize') })}
          text={`${sigmaNm} nm`}
          min={5}
          max={100}
          step={1}
          value={sigmaNm}
          onChange={(value) => onChange({ sigmaNm: value })}
        />
        <LabeledSlider
          label={intl.formatMessage({ id: MID('pages.visualization.brightness') })}
          text={`×${Number(Math.pow(2, brightness).toPrecision(2))}`}
          min={-4}
          max={4}
          step={0.25}
          value={brightness}
          onChange={(value) => onChange({ brightness: value })}
        />
        {mode === '3d' && (
          <LabeledSlider
            label={intl.formatMessage({ id: MID('pages.visualization.zScale') })}
            text={`×${zScale}`}
            min={1}
            max={10}
            step={0.5}
            value={zScale}
            onChange={(value) => onChange({ zScale: value })}
          />
        )}
      </Card>

      <Card
        size="small"
        title={intl.formatMessage({ id: MID('pages.visualization.filters') })}
        extra={
          <Button
            type="link"
            size="small"
            disabled={!Object.values(filters).some(Boolean)}
            onClick={() => onChange({ filters: {} })}
          >
            {intl.formatMessage({ id: MID('common.reset') })}
          </Button>
        }
      >
        {(['frame', 'z', 'intensity', 'sigma'] as const).map((field) => {
          const limits = getFilterLimits(data, field);
          if (!limits || limits[0] >= limits[1]) return null;
          return (
            <RangeFilter
              key={field}
              label={fieldLabels[field]}
              limits={limits}
              stats={stats[field]!}
              step={field === 'frame' ? 1 : (limits[1] - limits[0]) / 200}
              value={filters[field]}
              format={formats[field]}
              onChange={(range) => onChange({ filters: { ...filters, [field]: range } })}
            />
          );
        })}
      </Card>
    </Flex>
  );
};

export default ControlPanel;
