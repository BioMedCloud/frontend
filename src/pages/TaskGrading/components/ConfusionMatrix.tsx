import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Card, Tooltip, Typography } from 'antd';
import React from 'react';
import { formatPercent } from '../lib/format';

const CELL: React.CSSProperties = { padding: '9px 6px', textAlign: 'center', borderRadius: 2 };
const HEADER: React.CSSProperties = { padding: '6px 2px', fontWeight: 'normal', fontSize: 12 };

/** Rows are the labels and columns the predictions. Colors show the share of a row. */
const ConfusionMatrix: React.FC<{ matrix: number[][]; labels: string[] }> = ({
  matrix,
  labels,
}) => {
  const intl = useIntl();
  const names = {
    predicted: intl.formatMessage({ id: MID('pages.grading.predicted') }),
    actual: intl.formatMessage({ id: MID('pages.grading.actual') }),
  };

  return (
    <Card
      size="small"
      title={intl.formatMessage({ id: MID('pages.grading.confusion') })}
      extra={
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {intl.formatMessage({ id: MID('pages.grading.confusionHint') })}
        </Typography.Text>
      }
      style={{ height: '100%' }}
      styles={{ body: { overflowX: 'auto' } }}
    >
      <table
        style={{
          width: '100%',
          minWidth: 420,
          tableLayout: 'fixed',
          borderCollapse: 'separate',
          borderSpacing: 2,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <thead>
          <tr>
            <th style={{ ...HEADER, textAlign: 'left', width: 122 }}>
              {names.actual} \ {names.predicted}
            </th>
            {labels.map((label) => (
              <th key={label} scope="col" style={HEADER}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => {
            const total = row.reduce((sum, count) => sum + count, 0);
            return (
              <tr key={labels[i]}>
                <th
                  scope="row"
                  style={{ ...HEADER, textAlign: 'left', fontSize: 14, whiteSpace: 'nowrap' }}
                >
                  {labels[i]}
                </th>
                {row.map((count, j) => {
                  const share = total ? count / total : 0;
                  return (
                    <Tooltip
                      key={labels[j]}
                      title={
                        <>
                          <div>{`${names.actual}: ${labels[i]}`}</div>
                          <div>{`${names.predicted}: ${labels[j]}`}</div>
                          <div>{`${count.toLocaleString()} / ${total.toLocaleString()} (${formatPercent(
                            share,
                          )})`}</div>
                        </>
                      }
                    >
                      <td
                        style={{
                          ...CELL,
                          background: `rgba(9, 88, 217, ${0.04 + share * 0.86})`,
                          color: share > 0.6 ? '#fff' : 'rgba(0, 0, 0, 0.88)',
                        }}
                      >
                        {count.toLocaleString()}
                      </td>
                    </Tooltip>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
};

export default ConfusionMatrix;
