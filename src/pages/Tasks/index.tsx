import { MID } from '@/locales/check';
import {
  deleteTask,
  getTaskOutputFile,
  getTasks,
  performTaskAction,
} from '@/services/backend/tasks';
import {
  CaretRightOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  CloseOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  LoadingOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  RedoOutlined,
} from '@ant-design/icons';
import { ActionType, PageContainer, ProList } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl } from '@umijs/max';
import { Button, Card, Dropdown, List, Popconfirm, Progress, Tooltip, message } from 'antd';
import pluralize from 'pluralize';
import React, { useRef, useState } from 'react';
import algorithms from '../algorithms.json';
import { staticCheckUnreachable } from '../utils';
import TaskForm from './components/ModalForm';

const RUNNING_STATES: API.TaskState[] = ['SUBMITTED', 'PENDING', 'RUNNABLE', 'STARTING', 'RUNNING'];
const isRunningState = (s: API.TaskState) => RUNNING_STATES.includes(s);

const DELETABLE_STATES: API.TaskState[] = ['CREATED', 'SUCCEEDED', 'FAILED'];
const canDelete = (s: API.TaskState) => DELETABLE_STATES.includes(s);

async function runWithLimit<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<PromiseSettledResult<void>[]> {
  const results: PromiseSettledResult<void>[] = [];
  let idx = 0;

  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const item = items[idx++];
      try {
        await worker(item);
        results.push({ status: 'fulfilled', value: undefined } as const);
      } catch (reason) {
        results.push({ status: 'rejected', reason } as const);
      }
    }
  });

  await Promise.all(runners);
  return results;
}

const handleTerminate = async (id: string) => {
  await performTaskAction({ id, action: 'terminate' });
  message.success(`Task ${id} is terminated`);
};

const downloadByUrl = (url: string, filename?: string) => {
  const link = document.createElement('a');
  link.href = url;
  if (filename) link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const handleDownloadFile = async (id: string, filePath: string) => {
  const response = await getTaskOutputFile({ id, file_path: filePath });
  const filename = filePath.split('/').pop() || 'output.bin';
  downloadByUrl(response.url, filename);
};

// Set for algorithms whose result is a table instead of localizations.
const getResultFile = (type: API.AlgorithmType) =>
  algorithms.find(({ id }) => id === type)?.resultFile;

// The page under `/tasks/:id/` that shows the result. Without one, a table can only be downloaded.
const getResultPage = (type: API.AlgorithmType) => {
  const algorithm = algorithms.find(({ id }) => id === type);
  return algorithm?.resultPage ?? (algorithm?.resultFile ? undefined : 'visualization');
};

const openResultPage = ({ id, name }: API.TaskItem, page: string) => {
  const path = `/tasks/${encodeURIComponent(id)}/${page}?name=${encodeURIComponent(name)}`;
  window.open(history.createHref(path), '_blank', 'noopener,noreferrer');
};

function taskToActions(
  task: API.TaskItem,
  onStart: (id: string) => Promise<void>,
  onDelete: (id: string) => Promise<void>,
) {
  const { state, id, type } = task;
  const resultFile = getResultFile(type);
  const resultPage = getResultPage(type);
  const stateToActions = (taskState: API.TaskState): React.ReactNode[] => {
    switch (taskState) {
      case 'CREATED':
        return [
          <Tooltip title="Start" key="start">
            <PlayCircleOutlined onClick={() => onStart(id)} />
          </Tooltip>,
          <Tooltip title="Edit" key="edit">
            <EditOutlined />
          </Tooltip>,
        ];

      case 'SUBMITTED':
      case 'PENDING':
      case 'RUNNABLE':
      case 'STARTING':
      case 'RUNNING':
        return [
          <Tooltip title="Terminate" key="terminate">
            <CloseOutlined onClick={() => handleTerminate(id)} />
          </Tooltip>,
          <Tooltip title="Pause (UI only)" key="pause">
            <PauseCircleOutlined />
          </Tooltip>,
        ];

      case 'SUCCEEDED': {
        const downloadMenu = {
          items: [
            {
              key: 'zip',
              label: 'Download Output ZIP',
              onClick: async () => handleDownloadFile(id, 'output.zip'),
            },
            {
              key: 'preview',
              label: 'Download Preview Image',
              onClick: async () => handleDownloadFile(id, 'preview_image.tiff'),
            },
            ...(resultFile
              ? [
                  {
                    key: 'result',
                    label: 'Download Result CSV',
                    onClick: async () => handleDownloadFile(id, resultFile),
                  },
                ]
              : []),
          ],
        };

        return [
          <Tooltip title="Download" key="download">
            <Dropdown menu={downloadMenu} trigger={['click']} placement="bottom">
              <DownloadOutlined />
            </Dropdown>
          </Tooltip>,
          ...(resultPage
            ? [
                <Tooltip
                  title={<FormattedMessage id={MID('pages.visualization.open')} />}
                  key="visualize"
                >
                  <EyeOutlined onClick={() => openResultPage(task, resultPage)} />
                </Tooltip>,
              ]
            : []),
        ];
      }

      case 'FAILED':
        return [
          <Tooltip title="Retry (UI only)" key="retry">
            <RedoOutlined />
          </Tooltip>,
        ];

      default:
        staticCheckUnreachable(taskState);
        return [];
    }
  };

  const deleteAction = canDelete(state) ? (
    <Popconfirm
      key="delete"
      title="Delete this task?"
      description="This action cannot be undone."
      okText="Delete"
      okButtonProps={{ danger: true }}
      cancelText="Cancel"
      onConfirm={() => onDelete(id)}
    >
      <Tooltip title="Delete">
        <DeleteOutlined style={{ color: '#ff4d4f' }} />
      </Tooltip>
    </Popconfirm>
  ) : null;

  const actions = stateToActions(state);

  if (deleteAction) actions.push(deleteAction);

  actions.push(
    <Tooltip title="Duplicate" key="duplicate">
      <CopyOutlined />
    </Tooltip>,
  );

  return actions;
}

const MainAction: React.FC<{
  task: API.TaskItem;
  buttonSize: number;
  onStart: (id: string) => Promise<void>;
}> = ({ task: { state, id }, buttonSize, onStart }) => {
  const iconProps = { style: { fontSize: buttonSize / 2 } };

  const stateToIcon = (taskState: API.TaskState): React.ReactNode => {
    switch (taskState) {
      case 'CREATED':
        return (
          <CaretRightOutlined
            key="start"
            {...iconProps}
            onClick={async () => {
              await onStart(id);
            }}
          />
        );
      case 'SUBMITTED':
      case 'PENDING':
      case 'RUNNABLE':
      case 'STARTING':
      case 'RUNNING':
        return (
          <CloseOutlined
            key="terminate"
            {...iconProps}
            onClick={async () => {
              await handleTerminate(id);
            }}
          />
        );

      case 'SUCCEEDED':
        return (
          <Dropdown
            menu={{
              items: [
                {
                  key: 'zip',
                  label: 'Download Output ZIP',
                  onClick: () => handleDownloadFile(id, 'output.zip'),
                },
                {
                  key: 'preview',
                  label: 'Download Preview Image',
                  onClick: () => handleDownloadFile(id, 'preview_image.tiff'),
                },
              ],
            }}
            trigger={['click']}
          >
            <DownloadOutlined key="download" {...iconProps} />
          </Dropdown>
        );

      case 'FAILED':
        return <RedoOutlined key="retry" {...iconProps} />;
      default:
        staticCheckUnreachable(taskState);
        return null;
    }
  };

  return (
    <Button
      style={{ marginTop: '20px', width: buttonSize, height: buttonSize }}
      shape="circle"
      icon={stateToIcon(state)}
    />
  );
};

const ProgressButton: React.FC<{
  task: API.TaskItem;
  elapsedText?: React.ReactNode;
  onStart: (id: string) => Promise<void>;
}> = ({ task, elapsedText, onStart }) => {
  const { state, progress } = task;
  const isRunning = isRunningState(state);

  const [, tick] = useState(0);
  React.useEffect(() => {
    if (!isRunning) return;
    const t = window.setInterval(() => tick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, [isRunning, task.id]);

  const raw = progress ?? 0;
  const normalized = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);

  const percent =
    state === 'SUCCEEDED' || state === 'FAILED'
      ? 100
      : state === 'RUNNING'
      ? Math.max(0, Math.min(100, normalized))
      : 0;

  const buttonSize = 100;
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div onMouseOver={() => setIsHovered(true)} onMouseOut={() => setIsHovered(false)}>
      {isHovered ? (
        <MainAction task={task} buttonSize={buttonSize} onStart={onStart} />
      ) : (
        <Progress
          style={{ marginTop: '20px' }}
          size={buttonSize}
          type="circle"
          status={state === 'FAILED' ? 'exception' : undefined}
          percent={percent}
          format={(p) =>
            ['RUNNING', 'SUCCEEDED', 'FAILED'].includes(task.state) ? (
              <div>
                {p}% <br />
                <span style={{ fontSize: '10px' }}>{task.state}</span>
                {elapsedText ? <div style={{ fontSize: '10px' }}>{elapsedText}</div> : null}
              </div>
            ) : (
              <div>
                <span style={{ fontSize: '15px' }}>{task.state}</span>
                {elapsedText ? <div style={{ fontSize: '10px' }}>{elapsedText}</div> : null}
              </div>
            )
          }
        />
      )}
    </div>
  );
};

const Tasks: React.FC = () => {
  const intl = useIntl();

  const listActionRef = useRef<ActionType>();
  const batchMsgKeyRef = useRef('tasks-batch-start');
  const [, setPendingStartIds] = useState<string[]>([]);

  const formatElapsed = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleStart = async (id: string, silent?: boolean) => {
    await performTaskAction({ id, action: 'start' });
    if (!silent) message.success(`Task ${id} started`);
    listActionRef.current?.reload();
  };

  const handleBatchStart = async (ids: string[]) => {
    const uniq = Array.from(new Set(ids)).filter(Boolean);
    if (!uniq.length) return;

    const results = await runWithLimit(uniq, 5, (id) => handleStart(id, true));
    const ok = results.filter((r) => r.status === 'fulfilled').length;
    const bad = results.length - ok;

    if (ok) message.success(`Started ${ok} task${ok > 1 ? 's' : ''}`);
    if (bad) message.error(`Failed to start ${bad} task${bad > 1 ? 's' : ''}`);

    setPendingStartIds([]);
    message.destroy(batchMsgKeyRef.current);
    listActionRef.current?.reload();
  };

  const showBatchStartPrompt = (ids: string[]) => {
    const uniq = Array.from(new Set(ids)).filter(Boolean);
    if (!uniq.length) return;

    setPendingStartIds(uniq);

    message.open({
      key: batchMsgKeyRef.current,
      duration: 0,
      type: 'info',
      content: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          Created {uniq.length} task{uniq.length > 1 ? 's' : ''}. Start now?
          <Button size="small" type="primary" onClick={() => handleBatchStart(uniq)}>
            Start all
          </Button>
          <Button
            size="small"
            onClick={() => {
              setPendingStartIds([]);
              message.destroy(batchMsgKeyRef.current);
            }}
          >
            Dismiss
          </Button>
        </span>
      ),
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTask({ id });
      message.success(`Task ${id} deleted`);
      listActionRef.current?.reload();
    } catch (e: any) {
      message.error(e?.data?.message || e?.message || 'Delete failed');
    }
  };

  return (
    <PageContainer>
      <ProList<API.TaskItem>
        actionRef={listActionRef}
        toolbar={{
          actions: [
            <TaskForm
              key="create"
              listActionRef={listActionRef}
              onBatchCreated={(ids) => showBatchStartPrompt(ids)}
            />,
          ],
        }}
        renderItem={(task) => {
          const parseMs = (v?: string | null) => {
            if (!v) return null;
            const t = new Date(v).getTime();
            return Number.isFinite(t) ? t : null;
          };

          const now = Date.now();

          const startedMs = parseMs((task as any).started_time);
          const finishedMs = parseMs((task as any).finished_time);

          const elapsedMs = startedMs ? Math.max(0, (finishedMs ?? now) - startedMs) : 0;
          const elapsedText = startedMs ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 500,
                color:
                  task.state === 'FAILED'
                    ? '#ff4d4f'
                    : task.state === 'SUCCEEDED'
                    ? '#52c41a'
                    : '#666',
              }}
            >
              <span style={{ fontSize: 14, lineHeight: 1 }}>
                {task.state === 'SUCCEEDED' ? (
                  <CheckCircleFilled />
                ) : task.state === 'FAILED' ? (
                  <CloseCircleFilled />
                ) : (
                  <LoadingOutlined spin />
                )}
              </span>
              <span>{formatElapsed(elapsedMs)}</span>
            </span>
          ) : null;

          return (
            <List.Item>
              <Card
                hoverable
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                cover={
                  <ProgressButton
                    task={task}
                    onStart={(id) => handleStart(id)}
                    elapsedText={elapsedText}
                  />
                }
                actions={taskToActions(task, (id) => handleStart(id), handleDelete)}
              >
                <Card.Meta
                  style={{ textAlign: 'center' }}
                  title={task.name}
                  description={
                    <div
                      style={{
                        minHeight: 36,
                        lineHeight: '18px',
                        overflow: 'hidden',
                      }}
                    >
                      {task.state === 'FAILED' ? (
                        <span style={{ color: '#ff4d4f' }}>
                          {(task as any).message ||
                            intl.formatMessage({ id: MID('pages.tasks.failedHint') })}
                        </span>
                      ) : null}
                      {task.state === 'FAILED' && task.description ? <br /> : null}
                      {task.description || <span style={{ visibility: 'hidden' }}>empty</span>}
                    </div>
                  }
                />
              </Card>
            </List.Item>
          );
        }}
        headerTitle={intl.formatMessage(
          { id: MID('common.all'), defaultMessage: 'All {items}' },
          {
            items: pluralize(
              intl.formatMessage({
                id: MID('pages.tasks.itemName'),
                defaultMessage: 'task',
              }),
            ),
          },
        )}
        grid={{ gutter: 16, column: 4 }}
        pagination={{ pageSize: 12 }}
        request={async (params) => {
          try {
            const { current, pageSize } = params;

            const response = await getTasks({
              type: undefined,
              current,
              page_size: pageSize,
            } as any);

            return { data: response.data, total: response.total, success: true };
          } catch {
            return { data: [], total: 0, success: false };
          }
        }}
        polling={2000}
      />
    </PageContainer>
  );
};

export default Tasks;
