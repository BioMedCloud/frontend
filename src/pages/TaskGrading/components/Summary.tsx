import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Card, Col, Row, Statistic, Typography } from 'antd';
import React from 'react';
import { formatInterval, formatMetric } from '../lib/format';
import type { Metrics } from '../lib/types';

const Summary: React.FC<{ imageCount: number; heatmapCount?: number; metrics?: Metrics }> = ({
  imageCount,
  heatmapCount,
  metrics,
}) => {
  const intl = useIntl();
  const referable = metrics?.['referable_dr(>=moderate)'];
  const isGrading = metrics?.quadratic_weighted_kappa !== undefined;

  const items = [
    {
      key: 'images',
      title: intl.formatMessage({ id: MID('pages.grading.summary.images') }),
      value: imageCount.toLocaleString(),
      note: heatmapCount
        ? intl.formatMessage(
            { id: MID('pages.grading.summary.heatmaps') },
            { count: heatmapCount.toLocaleString() },
          )
        : undefined,
    },
    ...(metrics
      ? [
          ...(isGrading
            ? [
                {
                  key: 'kappa',
                  title: intl.formatMessage({ id: MID('pages.grading.summary.kappa') }),
                  value: formatMetric(metrics.quadratic_weighted_kappa),
                  interval: metrics.ci95?.quadratic_weighted_kappa,
                },
              ]
            : []),
          {
            key: 'accuracy',
            title: intl.formatMessage({ id: MID('pages.grading.summary.accuracy') }),
            value: formatMetric(metrics.accuracy),
            interval: metrics.ci95?.accuracy,
          },
          {
            key: 'auc',
            title: intl.formatMessage({ id: MID('pages.grading.summary.auc') }),
            value: formatMetric(metrics.macro_auc),
            interval: metrics.ci95?.macro_auc,
          },
          ...(referable
            ? [
                {
                  key: 'sensitivity',
                  title: intl.formatMessage({ id: MID('pages.grading.summary.sensitivity') }),
                  value: formatMetric(referable.sensitivity),
                  interval: referable.sensitivity_ci95,
                },
                {
                  key: 'specificity',
                  title: intl.formatMessage({ id: MID('pages.grading.summary.specificity') }),
                  value: formatMetric(referable.specificity),
                  interval: referable.specificity_ci95,
                },
              ]
            : []),
        ]
      : []),
  ].map((item) => {
    const interval = 'interval' in item ? formatInterval(item.interval) : undefined;
    return {
      ...item,
      note: interval ? `95% CI ${interval}` : 'note' in item ? item.note : undefined,
    };
  });

  return (
    <Card size="small">
      <Row gutter={[24, 12]}>
        {items.map(({ key, title, value, note }) => (
          <Col key={key} flex="1 1 140px">
            <Statistic title={title} value={value} />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {note}
            </Typography.Text>
          </Col>
        ))}
      </Row>
    </Card>
  );
};

export default Summary;
