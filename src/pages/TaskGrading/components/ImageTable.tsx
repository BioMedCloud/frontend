import { MID } from '@/locales/check';
import { CheckCircleFilled, CloseCircleFilled, FireOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Card, Flex, Input, Switch, Table, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useMemo, useState } from 'react';
import { formatPercent, getClassColor } from '../lib/format';
import type { ImageResult, Predictions } from '../lib/types';
import Bar from './Bar';

type Props = {
  predictions: Predictions;
  labels: string[];
  /** Positions of the images which have a heat map. */
  heatmapRows: Set<number>;
  selected: number;
  onSelect: (index: number) => void;
};

const NAME_ORDER = new Intl.Collator(undefined, { numeric: true });
const getConfidence = ({ probabilities, predicted }: ImageResult) => probabilities[predicted];

const ImageTable: React.FC<Props> = ({ predictions, labels, heatmapRows, selected, onSelect }) => {
  const intl = useIntl();
  const { images, isLabelled } = predictions;
  const [search, setSearch] = useState('');
  const [isHeatmapOnly, setIsHeatmapOnly] = useState(false);

  const data = useMemo(() => {
    const text = search.trim().toLowerCase();
    return images.filter(
      ({ index, image }) =>
        (!text || image.toLowerCase().includes(text)) && (!isHeatmapOnly || heatmapRows.has(index)),
    );
  }, [images, search, isHeatmapOnly, heatmapRows]);

  const classFilters = labels.map((text, value) => ({ text, value }));
  const correct = intl.formatMessage({ id: MID('pages.grading.correct') });
  const incorrect = intl.formatMessage({ id: MID('pages.grading.incorrect') });
  const hasHeatmap = intl.formatMessage({ id: MID('pages.grading.hasHeatmap') });

  const allColumns: ColumnsType<ImageResult> = [
    {
      key: 'image',
      title: intl.formatMessage({ id: MID('pages.grading.image') }),
      dataIndex: 'image',
      ellipsis: true,
      sorter: (a, b) => NAME_ORDER.compare(a.image, b.image),
      render: (image: string, { index }) => (
        <Flex align="center" gap={6}>
          <Button
            type="link"
            size="small"
            title={image}
            aria-pressed={index === selected}
            style={{ padding: 0, height: 'auto', minWidth: 0 }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {image.split('/').pop()}
            </span>
          </Button>
          {heatmapRows.has(index) && (
            <Tooltip title={hasHeatmap}>
              <FireOutlined aria-label={hasHeatmap} style={{ color: '#fa541c' }} />
            </Tooltip>
          )}
        </Flex>
      ),
    },
    {
      key: 'predicted',
      title: intl.formatMessage({ id: MID('pages.grading.predictedClass') }),
      dataIndex: 'predicted',
      width: 140,
      sorter: (a, b) => a.predicted - b.predicted,
      filters: classFilters,
      onFilter: (value, { predicted }) => predicted === value,
      render: (predicted: number) => labels[predicted],
    },
    {
      key: 'confidence',
      title: intl.formatMessage({ id: MID('pages.grading.probability') }),
      width: 120,
      sorter: (a, b) => getConfidence(a) - getConfidence(b),
      render: (_, image) => (
        <Flex align="center" gap={8}>
          <Bar
            value={getConfidence(image)}
            color={getClassColor(image.predicted, labels.length)}
            height={8}
          />
          <span style={{ width: 48, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
            {formatPercent(getConfidence(image))}
          </span>
        </Flex>
      ),
    },
    ...(isLabelled
      ? [
          {
            key: 'actual',
            title: intl.formatMessage({ id: MID('pages.grading.actualClass') }),
            dataIndex: 'actual',
            width: 140,
            sorter: (a: ImageResult, b: ImageResult) => a.actual! - b.actual!,
            filters: classFilters,
            onFilter: (value: unknown, { actual }: ImageResult) => actual === value,
            render: (actual: number) => labels[actual],
          },
          {
            key: 'match',
            title: intl.formatMessage({ id: MID('pages.grading.match') }),
            width: 92,
            align: 'center' as const,
            filters: [
              { text: correct, value: true },
              { text: incorrect, value: false },
            ],
            onFilter: (value: unknown, { actual, predicted }: ImageResult) =>
              (actual === predicted) === value,
            render: (_: unknown, { actual, predicted }: ImageResult) =>
              actual === predicted ? (
                <Tooltip title={correct}>
                  <CheckCircleFilled aria-label={correct} style={{ color: '#52c41a' }} />
                </Tooltip>
              ) : (
                <Tooltip title={incorrect}>
                  <CloseCircleFilled aria-label={incorrect} style={{ color: '#ff4d4f' }} />
                </Tooltip>
              ),
          },
        ]
      : []),
  ];
  // the table breaks long words anywhere, which would split the titles of narrow columns
  const columns = allColumns.map((column) => ({
    ...column,
    onHeaderCell: () => ({ style: { overflowWrap: 'normal' as const } }),
  }));

  return (
    <Card
      size="small"
      title={intl.formatMessage({ id: MID('pages.grading.images') })}
      extra={
        <Flex align="center" gap={16}>
          {heatmapRows.size > 0 && (
            <Flex align="center" gap={6}>
              <Switch
                size="small"
                checked={isHeatmapOnly}
                onChange={setIsHeatmapOnly}
                aria-label={intl.formatMessage({ id: MID('pages.grading.heatmapOnly') })}
              />
              <Typography.Text>
                {intl.formatMessage({ id: MID('pages.grading.heatmapOnly') })}
              </Typography.Text>
            </Flex>
          )}
          <Input.Search
            allowClear
            size="small"
            placeholder={intl.formatMessage({ id: MID('pages.grading.search') })}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 200 }}
          />
        </Flex>
      }
      styles={{ body: { padding: 0 } }}
      style={{ height: '100%' }}
    >
      <Table<ImageResult>
        size="small"
        rowKey="index"
        columns={columns}
        dataSource={data}
        scroll={{ x: isLabelled ? 610 : 400 }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          style: { padding: '0 12px' },
          showTotal: (total) =>
            intl.formatMessage(
              { id: MID('pages.grading.count') },
              { count: total.toLocaleString() },
            ),
        }}
        rowClassName={({ index }) => (index === selected ? 'ant-table-row-selected' : '')}
        onRow={({ index }) => ({ onClick: () => onSelect(index), style: { cursor: 'pointer' } })}
      />
    </Card>
  );
};

export default ImageTable;
