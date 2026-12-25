import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Card, Flex, Typography } from 'antd';
import React, { useMemo } from 'react';
import { formatPercent, getClassColor } from '../lib/format';
import { countByClass } from '../lib/predictions';
import type { Predictions } from '../lib/types';
import Bar from './Bar';

const LABELLED_COLOR = '#bfbfbf';

/** Number of images per class, next to the labels if there are any. */
const Distribution: React.FC<{ predictions: Predictions; labels: string[] }> = ({
  predictions,
  labels,
}) => {
  const intl = useIntl();
  const { isLabelled, images } = predictions;
  const predicted = useMemo(() => countByClass(predictions, 'predicted'), [predictions]);
  const actual = useMemo(() => countByClass(predictions, 'actual'), [predictions]);
  const max = Math.max(...predicted, ...actual);
  const names = {
    predicted: intl.formatMessage({ id: MID('pages.grading.predicted') }),
    actual: intl.formatMessage({ id: MID('pages.grading.actual') }),
  };

  const renderBar = (key: 'predicted' | 'actual', count: number, color: string) => (
    <Flex key={key} align="center" gap={8}>
      {isLabelled && (
        <Typography.Text type="secondary" style={{ width: 64, fontSize: 12 }}>
          {names[key]}
        </Typography.Text>
      )}
      <Bar value={count / max} color={color} />
      <Typography.Text style={{ width: 104, fontVariantNumeric: 'tabular-nums' }}>
        {count.toLocaleString()}{' '}
        <Typography.Text type="secondary">({formatPercent(count / images.length)})</Typography.Text>
      </Typography.Text>
    </Flex>
  );

  return (
    <Card
      size="small"
      title={intl.formatMessage({ id: MID('pages.grading.distribution') })}
      style={{ height: '100%' }}
    >
      <Flex vertical gap={12}>
        {labels.map((label, i) => (
          <Flex key={label} align="center" gap="2px 12px" wrap="wrap">
            <Typography.Text style={{ width: 128 }}>{label}</Typography.Text>
            <Flex vertical gap={2} style={{ flex: '1 1 260px', minWidth: 0 }}>
              {renderBar('predicted', predicted[i], getClassColor(i, labels.length))}
              {isLabelled && renderBar('actual', actual[i], LABELLED_COLOR)}
            </Flex>
          </Flex>
        ))}
      </Flex>
    </Card>
  );
};

export default Distribution;
