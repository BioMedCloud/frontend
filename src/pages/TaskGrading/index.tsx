import { MID } from '@/locales/check';
import { PageContainer } from '@ant-design/pro-components';
import { history, useIntl, useParams, useSearchParams } from '@umijs/max';
import { Alert, Button, Card, Col, Flex, Image, Result, Row, Spin, Typography } from 'antd';
import React, { useMemo, useState } from 'react';
import ConfusionMatrix from './components/ConfusionMatrix';
import Distribution from './components/Distribution';
import ImageDetail from './components/ImageDetail';
import ImageTable from './components/ImageTable';
import Summary from './components/Summary';
import { useClassLabels } from './components/useClassLabels';
import type { GradingResult, LoadState } from './useGradingResult';
import { useGradingResult } from './useGradingResult';

const LoadError: React.FC<{
  state: Extract<LoadState, { status: 'error' }>;
  onRetry: () => void;
}> = ({ state: { code, detail }, onRetry }) => {
  const intl = useIntl();
  const reasons: Record<string, string> = {
    network: MID('pages.grading.error.network'),
    missing: MID('pages.grading.error.missing'),
    format: MID('pages.grading.error.format'),
    empty: MID('pages.grading.error.empty'),
    unknown: MID('pages.grading.error.unknown'),
  };
  return (
    <Card>
      <Result
        status={code === 'empty' ? 'info' : 'warning'}
        title={intl.formatMessage({ id: MID('pages.grading.error.title') })}
        subTitle={
          <>
            <div>{intl.formatMessage({ id: reasons[code] ?? `error.${code}` })}</div>
            {detail && <Typography.Text type="secondary">{detail}</Typography.Text>}
          </>
        }
        extra={
          <Button type="primary" onClick={onRetry}>
            {intl.formatMessage({ id: MID('pages.grading.retry') })}
          </Button>
        }
      />
    </Card>
  );
};

const Grading: React.FC<{ data: GradingResult }> = ({
  data: { predictions, metrics, heatmaps, unreadable },
}) => {
  const intl = useIntl();
  const { classNames, images, isLabelled } = predictions;
  const labels = useClassLabels(classNames);
  const heatmapRows = useMemo(
    () => new Set(heatmaps.status === 'done' ? heatmaps.data.panels.keys() : []),
    [heatmaps],
  );
  // start with an image that has a heat map
  const [selected, setSelected] = useState(() => [...heatmapRows][0] ?? 0);
  const matrix = metrics.status === 'done' ? metrics.data.confusion_matrix : undefined;
  const isIncomplete =
    unreadable.status === 'error' ||
    metrics.status === 'error' ||
    (isLabelled && metrics.status === 'missing');

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message={intl.formatMessage({ id: MID('pages.grading.notice') })}
      />
      {unreadable.status === 'done' && unreadable.data > 0 && (
        <Alert
          type="warning"
          showIcon
          message={intl.formatMessage(
            { id: MID('pages.grading.unreadable') },
            { count: unreadable.data.toLocaleString() },
          )}
        />
      )}
      {isIncomplete && (
        <Alert
          type="warning"
          showIcon
          message={intl.formatMessage({ id: MID('pages.grading.incomplete') })}
        />
      )}
      <Summary
        imageCount={images.length}
        heatmapCount={heatmapRows.size}
        metrics={metrics.status === 'done' ? metrics.data : undefined}
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16} xxl={15}>
          <ImageTable
            predictions={predictions}
            labels={labels}
            heatmapRows={heatmapRows}
            selected={selected}
            onSelect={setSelected}
          />
        </Col>
        <Col xs={24} xl={8} xxl={9}>
          <ImageDetail image={images[selected]} labels={labels} heatmaps={heatmaps} />
        </Col>
      </Row>
      {heatmaps.status === 'done' && !heatmapRows.size && (
        <Card size="small" title={intl.formatMessage({ id: MID('pages.grading.heatmap') })}>
          <Image
            src={heatmaps.data.url}
            alt={intl.formatMessage({ id: MID('pages.grading.heatmap') })}
            width="100%"
          />
        </Card>
      )}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={matrix ? 12 : 24}>
          <Distribution predictions={predictions} labels={labels} />
        </Col>
        {matrix && (
          <Col xs={24} xl={12}>
            <ConfusionMatrix matrix={matrix} labels={labels} />
          </Col>
        )}
      </Row>
    </Flex>
  );
};

/** Result of an algorithm that gives each image one class, such as ResNet-50. */
const TaskGrading: React.FC = () => {
  const intl = useIntl();
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { state, reload } = useGradingResult(id);
  // the backend has no request for a single task, so the task list passes the name
  const name = searchParams.get('name') || id;

  return (
    <PageContainer
      title={intl.formatMessage({ id: MID('pages.grading.title') })}
      subTitle={name}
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
      {state.status === 'error' && <LoadError state={state} onRetry={reload} />}
      {state.status === 'done' && <Grading data={state.data} />}
    </PageContainer>
  );
};

export default TaskGrading;
