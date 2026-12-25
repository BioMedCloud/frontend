import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Card, Empty, Flex, Tag, Typography } from 'antd';
import React, { useEffect, useRef } from 'react';
import { formatPercent, getClassColor } from '../lib/format';
import type { Box, Heatmaps, ImageResult } from '../lib/types';
import type { Optional } from '../useGradingResult';
import Bar from './Bar';

/** One picture out of gradcam.png. */
const Picture: React.FC<{ source: ImageBitmap; box: Box; label: string }> = ({
  source,
  box,
  label,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.width = Math.round(box.width);
    canvas.height = Math.round(box.height);
    canvas
      .getContext('2d')!
      .drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height);
  }, [source, box]);

  return (
    <figure style={{ flex: 1, minWidth: 0, margin: 0 }}>
      <canvas
        ref={ref}
        role="img"
        aria-label={label}
        style={{ width: '100%', aspectRatio: '1', borderRadius: 4 }}
      />
      <figcaption style={{ textAlign: 'center', marginTop: 4 }}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {label}
        </Typography.Text>
      </figcaption>
    </figure>
  );
};

const HEATMAP_GRADIENT =
  'linear-gradient(to right, #000080, #0000ff, #00ffff, #ffff00, #ff0000, #800000)';

const ImageDetail: React.FC<{
  image: ImageResult;
  labels: string[];
  heatmaps: Optional<Heatmaps>;
}> = ({ image, labels, heatmaps }) => {
  const intl = useIntl();
  const { predicted, actual, probabilities } = image;
  const panel = heatmaps.status === 'done' ? heatmaps.data.panels.get(image.index) : undefined;

  const reasons = {
    done: MID('pages.grading.noHeatmap'),
    missing: MID('pages.grading.heatmapsOff'),
    error: MID('pages.grading.heatmapsFailed'),
  };

  return (
    <Card
      size="small"
      title={<Typography.Text ellipsis={{ tooltip: image.image }}>{image.image}</Typography.Text>}
      style={{ height: '100%' }}
    >
      {panel && heatmaps.status === 'done' ? (
        <>
          <Flex gap={12}>
            <Picture
              source={heatmaps.data.bitmap}
              box={panel.image}
              label={intl.formatMessage({ id: MID('pages.grading.processedImage') })}
            />
            <Picture
              source={heatmaps.data.bitmap}
              box={panel.heatmap}
              label={intl.formatMessage({ id: MID('pages.grading.heatmap') })}
            />
          </Flex>
          <Flex align="center" justify="center" gap={8} style={{ margin: '8px 0 12px' }}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {intl.formatMessage({ id: MID('pages.grading.lowInfluence') })}
            </Typography.Text>
            <span
              style={{ width: 120, height: 8, borderRadius: 2, background: HEATMAP_GRADIENT }}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {intl.formatMessage({ id: MID('pages.grading.highInfluence') })}
            </Typography.Text>
          </Flex>
        </>
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={intl.formatMessage({ id: reasons[heatmaps.status] })}
        />
      )}

      <Flex gap={8} wrap="wrap" style={{ marginBottom: 12 }}>
        <Tag color="blue">
          {`${intl.formatMessage({ id: MID('pages.grading.predicted') })}: ${labels[predicted]}`}
        </Tag>
        {actual !== undefined && (
          <Tag color={actual === predicted ? 'success' : 'error'}>
            {`${intl.formatMessage({ id: MID('pages.grading.actual') })}: ${labels[actual]}`}
          </Tag>
        )}
      </Flex>

      <Flex vertical gap={6}>
        {labels.map((label, i) => (
          <Flex key={label} align="center" gap={8}>
            <Typography.Text strong={i === predicted} style={{ width: 128 }}>
              {label}
            </Typography.Text>
            <Bar value={probabilities[i]} color={getClassColor(i, labels.length)} />
            <Typography.Text
              strong={i === predicted}
              style={{ width: 52, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
            >
              {formatPercent(probabilities[i])}
            </Typography.Text>
          </Flex>
        ))}
      </Flex>
    </Card>
  );
};

export default ImageDetail;
