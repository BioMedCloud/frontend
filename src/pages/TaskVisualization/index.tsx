import { MID } from '@/locales/check';
import {
  AimOutlined,
  CameraOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useIntl, useParams, useSearchParams } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Flex,
  Progress,
  Result,
  Row,
  Space,
  Tooltip,
  Typography,
  message,
} from 'antd';
import byteSize from 'byte-size';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ControlPanel from './components/ControlPanel';
import type { ViewerHandle } from './components/Viewer';
import Viewer from './components/Viewer';
import { countFiltered, getColorRange, getInitialSettings, is3D } from './lib/data';
import type { Legend } from './lib/overlay';
import { WebGLUnavailableError } from './lib/renderer';
import type { ColorBy, LocalizationData, ViewSettings } from './lib/types';
import type { LoadState } from './useLocalizations';
import { useLocalizations } from './useLocalizations';

const VIEWER_HEIGHT = 'max(480px, calc(100vh - 310px))';
const COUNT_DELAY_MS = 200;

const Loading: React.FC<{ state: Extract<LoadState, { status: 'loading' }> }> = ({ state }) => {
  const intl = useIntl();
  const { loaded, total, rows } = state;
  const isPreparing = total > 0 && loaded >= total;
  return (
    <Card>
      <Flex vertical align="center" justify="center" gap={8} style={{ height: 360 }}>
        <Typography.Text>
          {intl.formatMessage({
            id: isPreparing
              ? MID('pages.visualization.preparing')
              : MID('pages.visualization.loading'),
          })}
        </Typography.Text>
        <Progress
          percent={total ? Math.min(100, Math.floor((loaded / total) * 100)) : 0}
          showInfo={total > 0}
          status="active"
          style={{ maxWidth: 420 }}
        />
        <Typography.Text type="secondary">
          {`${byteSize(loaded)}${total ? ` / ${byteSize(total)}` : ''} · `}
          {intl.formatMessage(
            { id: MID('pages.visualization.count') },
            { count: rows.toLocaleString() },
          )}
        </Typography.Text>
      </Flex>
    </Card>
  );
};

const LoadError: React.FC<{
  state: Extract<LoadState, { status: 'error' }>;
  onRetry: () => void;
}> = ({ state: { code, detail }, onRetry }) => {
  const intl = useIntl();
  const reasons: Record<string, string> = {
    network: MID('pages.visualization.error.network'),
    missing: MID('pages.visualization.error.missing'),
    format: MID('pages.visualization.error.format'),
    empty: MID('pages.visualization.error.empty'),
    unknown: MID('pages.visualization.error.unknown'),
  };
  return (
    <Card>
      <Result
        status={code === 'empty' ? 'info' : 'warning'}
        title={intl.formatMessage({ id: MID('pages.visualization.error.title') })}
        subTitle={
          <>
            <div>{intl.formatMessage({ id: reasons[code] ?? `error.${code}` })}</div>
            {detail && <Typography.Text type="secondary">{detail}</Typography.Text>}
          </>
        }
        extra={
          <Button type="primary" onClick={onRetry}>
            {intl.formatMessage({ id: MID('pages.visualization.retry') })}
          </Button>
        }
      />
    </Card>
  );
};

const Summary: React.FC<{ data: LocalizationData; settings: ViewSettings }> = ({
  data,
  settings: { filters },
}) => {
  const intl = useIntl();
  const [shown, setShown] = useState(data.count);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(countFiltered(data, filters)), COUNT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [data, filters]);

  const { x, y, z, frame } = data.stats;
  const extent = [x, y, z].flatMap((s) => (s ? [(s.high - s.low).toFixed(1)] : [])).join(' × ');

  return (
    <Descriptions
      size="small"
      column={{ xs: 1, sm: 2, md: 2, lg: 4, xl: 4, xxl: 4 }}
      items={[
        {
          key: 'type',
          label: intl.formatMessage({ id: MID('pages.visualization.summary.type') }),
          children: is3D(data) ? '3D' : '2D',
        },
        {
          key: 'shown',
          label: intl.formatMessage({ id: MID('pages.visualization.summary.shown') }),
          children: `${shown.toLocaleString()} / ${data.total.toLocaleString()}`,
        },
        {
          key: 'frames',
          label: intl.formatMessage({ id: MID('pages.visualization.summary.frames') }),
          children: frame ? `${frame.min.toLocaleString()} – ${frame.max.toLocaleString()}` : '–',
        },
        {
          key: 'extent',
          label: intl.formatMessage({ id: MID('pages.visualization.summary.extent') }),
          children: `${extent} µm`,
        },
      ]}
    />
  );
};

const Visualization: React.FC<{ data: LocalizationData; fileName: string }> = ({
  data,
  fileName,
}) => {
  const intl = useIntl();
  const viewerRef = useRef<ViewerHandle>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [settings, setSettings] = useState(() => getInitialSettings(data));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawError, setDrawError] = useState<unknown>();
  const change = useCallback(
    (changes: Partial<ViewSettings>) => setSettings((s) => ({ ...s, ...changes })),
    [],
  );

  useEffect(() => {
    const update = () => setIsFullscreen(document.fullscreenElement === cardRef.current);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const { colorBy, colormap, filters, mode } = settings;
  const legend = useMemo<Legend>(() => {
    const titles: Record<ColorBy, string> = {
      density: intl.formatMessage({ id: MID('pages.visualization.density') }),
      z: `${intl.formatMessage({ id: MID('pages.visualization.field.z') })} (µm)`,
      frame: intl.formatMessage({ id: MID('pages.visualization.field.frame') }),
      intensity: intl.formatMessage({ id: MID('pages.visualization.field.intensity') }),
    };
    if (colorBy === 'density') {
      return {
        title: titles.density,
        low: intl.formatMessage({ id: MID('pages.visualization.low') }),
        high: intl.formatMessage({ id: MID('pages.visualization.high') }),
        colormap,
      };
    }
    const [low, high] = getColorRange(data, colorBy, filters).map((v) =>
      colorBy === 'z' ? v.toFixed(2) : Math.round(v).toLocaleString(),
    );
    return { title: titles[colorBy], low, high, colormap };
  }, [data, colorBy, colormap, filters, intl]);

  const handleSave = async () => {
    const blob = await viewerRef.current?.toBlob();
    if (!blob) {
      message.error(intl.formatMessage({ id: MID('pages.visualization.saveFailed') }));
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const tools = [
    {
      key: 'zoomIn',
      title: intl.formatMessage({ id: MID('pages.visualization.zoomIn') }),
      icon: <PlusOutlined />,
      onClick: () => viewerRef.current?.zoom(1.4),
    },
    {
      key: 'zoomOut',
      title: intl.formatMessage({ id: MID('pages.visualization.zoomOut') }),
      icon: <MinusOutlined />,
      onClick: () => viewerRef.current?.zoom(1 / 1.4),
    },
    {
      key: 'fit',
      title: intl.formatMessage({ id: MID('pages.visualization.fit') }),
      icon: <AimOutlined />,
      onClick: () => viewerRef.current?.fit(),
    },
    {
      key: 'save',
      title: intl.formatMessage({ id: MID('pages.visualization.save') }),
      icon: <CameraOutlined />,
      onClick: handleSave,
    },
    {
      key: 'fullscreen',
      title: intl.formatMessage({
        id: isFullscreen
          ? MID('pages.visualization.exitFullscreen')
          : MID('pages.visualization.fullscreen'),
      }),
      icon: isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />,
      onClick: () =>
        isFullscreen ? document.exitFullscreen() : cardRef.current?.requestFullscreen(),
    },
  ];

  if (drawError) {
    return (
      <Card>
        <Result
          status="warning"
          title={intl.formatMessage({ id: MID('pages.visualization.error.title') })}
          subTitle={intl.formatMessage({
            id:
              drawError instanceof WebGLUnavailableError
                ? MID('pages.visualization.error.webgl')
                : MID('pages.visualization.error.unknown'),
          })}
        />
      </Card>
    );
  }

  return (
    <Flex vertical gap={16}>
      {data.count < data.total && (
        <Alert
          type="info"
          showIcon
          message={intl.formatMessage(
            { id: MID('pages.visualization.sampled') },
            { count: data.count.toLocaleString(), total: data.total.toLocaleString() },
          )}
        />
      )}
      {data.skipped > 0 && (
        <Alert
          type="warning"
          showIcon
          message={intl.formatMessage(
            { id: MID('pages.visualization.skipped') },
            { count: data.skipped.toLocaleString() },
          )}
        />
      )}
      <Card size="small">
        <Summary data={data} settings={settings} />
      </Card>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={17} xxl={18}>
          <Card
            ref={cardRef}
            size="small"
            title={
              <Typography.Text type="secondary" style={{ fontWeight: 'normal' }}>
                {intl.formatMessage({
                  id:
                    mode === '3d'
                      ? MID('pages.visualization.hint3d')
                      : MID('pages.visualization.hint2d'),
                })}
              </Typography.Text>
            }
            extra={
              <Space size={4}>
                {mode === '3d' &&
                  (['xy', 'xz', 'yz'] as const).map((plane) => (
                    <Button
                      key={plane}
                      size="small"
                      type="text"
                      onClick={() => viewerRef.current?.setPlane(plane)}
                    >
                      {plane.toUpperCase()}
                    </Button>
                  ))}
                {tools.map(({ key, title, icon, onClick }) => (
                  <Tooltip key={key} title={title} getPopupContainer={() => cardRef.current!}>
                    <Button
                      size="small"
                      type="text"
                      icon={icon}
                      aria-label={title}
                      onClick={onClick}
                    />
                  </Tooltip>
                ))}
              </Space>
            }
            styles={{
              body: { padding: 0, height: isFullscreen ? 'calc(100vh - 38px)' : VIEWER_HEIGHT },
            }}
          >
            <Viewer
              ref={viewerRef}
              data={data}
              settings={settings}
              legend={legend}
              label={intl.formatMessage({ id: MID('pages.visualization.title') })}
              onError={setDrawError}
            />
          </Card>
        </Col>
        <Col xs={24} lg={7} xxl={6}>
          <ControlPanel data={data} settings={settings} onChange={change} />
        </Col>
      </Row>
    </Flex>
  );
};

const TaskVisualization: React.FC = () => {
  const intl = useIntl();
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { state, reload } = useLocalizations(id);
  // the backend has no request for a single task, so the task list passes the name
  const name = searchParams.get('name') || id;

  return (
    <PageContainer
      title={intl.formatMessage({ id: MID('pages.visualization.title') })}
      subTitle={name}
      breadcrumb={undefined}
      onBack={() => history.push('/tasks')}
    >
      {state.status === 'loading' && <Loading state={state} />}
      {state.status === 'error' && <LoadError state={state} onRetry={reload} />}
      {state.status === 'done' && <Visualization data={state.data} fileName={name} />}
    </PageContainer>
  );
};

export default TaskVisualization;
