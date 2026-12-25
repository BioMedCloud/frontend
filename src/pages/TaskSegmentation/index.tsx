import { MID } from '@/locales/check';
import { PageContainer } from '@ant-design/pro-components';
import { history, useIntl, useParams, useSearchParams } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Col,
  Flex,
  Image,
  Result,
  Row,
  Spin,
  Statistic,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React from 'react';
import type { CaseResult } from './lib/results';
import { useSegmentationResult } from './useSegmentationResult';

const NAME_ORDER = new Intl.Collator(undefined, { numeric: true });
const format = (value: number | undefined, digits: number) => value?.toFixed(digits) ?? '–';

const getMean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined;
const getMedian = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return Number.isInteger(middle)
    ? getMean(sorted.slice(middle - 1, middle + 1))
    : sorted[Math.floor(middle)];
};

const Segmentation: React.FC<{ cases: CaseResult[]; previewUrl?: string }> = ({
  cases,
  previewUrl,
}) => {
  const intl = useIntl();
  // a failed case with a reference mask has Dice 0, so it's included
  const dice = cases.flatMap((c) => (c.dice === undefined ? [] : [c.dice]));
  const failed = cases.filter((c) => c.isFailed).length;

  const numberColumn = (
    key: 'volume' | 'referenceVolume' | 'dice' | 'hd95',
    title: string,
    digits: number,
  ) => ({
    key,
    title,
    dataIndex: key,
    align: 'right' as const,
    sorter: (a: CaseResult, b: CaseResult) => (a[key] ?? -1) - (b[key] ?? -1),
    render: (value?: number) => format(value, digits),
  });
  const columns: ColumnsType<CaseResult> = [
    {
      key: 'name',
      title: intl.formatMessage({ id: MID('pages.segmentation.case') }),
      dataIndex: 'name',
      sorter: (a, b) => NAME_ORDER.compare(a.name, b.name),
      render: (name: string, { isFailed, error }) => (
        <>
          {name}{' '}
          {isFailed && (
            <Tag color="error" title={error}>
              {intl.formatMessage({ id: MID('pages.segmentation.failed') })}
            </Tag>
          )}
        </>
      ),
    },
    numberColumn('volume', intl.formatMessage({ id: MID('pages.segmentation.volume') }), 1),
    ...(dice.length
      ? [
          numberColumn(
            'referenceVolume',
            intl.formatMessage({ id: MID('pages.segmentation.referenceVolume') }),
            1,
          ),
          numberColumn('dice', 'Dice', 3),
          numberColumn('hd95', 'HD95 (mm)', 2),
        ]
      : []),
  ];

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message={intl.formatMessage({ id: MID('pages.segmentation.notice') })}
      />
      <Card size="small">
        <Row gutter={[24, 12]}>
          <Col flex="1 1 140px">
            <Statistic
              title={intl.formatMessage({ id: MID('pages.segmentation.images') })}
              value={cases.length}
            />
          </Col>
          <Col flex="1 1 140px">
            <Statistic
              title={intl.formatMessage({ id: MID('pages.segmentation.failed') })}
              value={failed}
            />
          </Col>
          {dice.length > 0 && (
            <>
              <Col flex="1 1 140px">
                <Statistic
                  title={intl.formatMessage({ id: MID('pages.segmentation.meanDice') })}
                  value={format(getMean(dice), 3)}
                />
              </Col>
              <Col flex="1 1 140px">
                <Statistic
                  title={intl.formatMessage({ id: MID('pages.segmentation.medianDice') })}
                  value={format(getMedian(dice), 3)}
                />
              </Col>
            </>
          )}
        </Row>
      </Card>
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card
            size="small"
            title={intl.formatMessage({ id: MID('pages.segmentation.results') })}
            styles={{ body: { padding: 0 } }}
          >
            <Table<CaseResult>
              size="small"
              rowKey="name"
              columns={columns}
              dataSource={cases}
              scroll={{ x: 'max-content' }}
              pagination={{ defaultPageSize: 20, hideOnSinglePage: true }}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card size="small" title={intl.formatMessage({ id: MID('pages.segmentation.preview') })}>
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt={intl.formatMessage({ id: MID('pages.segmentation.preview') })}
                width="100%"
              />
            ) : (
              intl.formatMessage({ id: MID('pages.segmentation.noPreview') })
            )}
          </Card>
        </Col>
      </Row>
    </Flex>
  );
};

/** Result of an algorithm that outlines one organ in each CT image. */
const TaskSegmentation: React.FC = () => {
  const intl = useIntl();
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { state, reload } = useSegmentationResult(id);

  return (
    <PageContainer
      title={intl.formatMessage({ id: MID('pages.segmentation.title') })}
      // the backend has no request for a single task, so the task list passes the name
      subTitle={searchParams.get('name') || id}
      breadcrumb={undefined}
      onBack={() => history.push('/tasks')}
    >
      {state.status === 'loading' && (
        <Card>
          <Flex align="center" justify="center" style={{ height: 360 }}>
            <Spin size="large" />
          </Flex>
        </Card>
      )}
      {state.status === 'error' && (
        <Card>
          <Result
            status="warning"
            title={intl.formatMessage({ id: MID('pages.segmentation.error') })}
            subTitle={`${state.code} ${state.detail}`}
            extra={
              <Button type="primary" onClick={reload}>
                {intl.formatMessage({ id: MID('pages.segmentation.retry') })}
              </Button>
            }
          />
        </Card>
      )}
      {state.status === 'done' && (
        <Segmentation cases={state.cases} previewUrl={state.previewUrl} />
      )}
    </PageContainer>
  );
};

export default TaskSegmentation;
