import { MID } from '@/locales/check';
import { AlgorithmTypeValueEnum } from '@/pages/utils';
import { getConfigs } from '@/services/backend/configs';
import { getFiles } from '@/services/backend/files';
import { createTask } from '@/services/backend/tasks';
import { PlusOutlined } from '@ant-design/icons';
import {
  ActionType,
  ModalForm,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Form, message } from 'antd';
import React from 'react';

interface TaskFormProps {
  listActionRef: React.MutableRefObject<ActionType | undefined>;
  onBatchCreated?: (ids: string[]) => void;
}

type TaskFormValues = Omit<API.TaskFields, 'input_file_id'> & {
  input_file_ids: string[];
};

async function runWithLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, i: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = [];
  let idx = 0;

  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      const item = items[i];
      try {
        const value = await worker(item, i);
        results.push({ status: 'fulfilled', value } as const);
      } catch (reason) {
        results.push({ status: 'rejected', reason } as const);
      }
    }
  });

  await Promise.all(runners);
  return results;
}

const TaskForm: React.FC<TaskFormProps> = ({ listActionRef, onBatchCreated }) => {
  const intl = useIntl();
  const [form] = Form.useForm<TaskFormValues>();

  return (
    <ModalForm<TaskFormValues>
      title={intl.formatMessage({
        id: MID('pages.tasks.createForm.title'),
        defaultMessage: 'New Task',
      })}
      trigger={
        <Button type="primary">
          <PlusOutlined /> <FormattedMessage id={MID('common.create')} defaultMessage="New" />
        </Button>
      }
      form={form}
      autoFocusFirstInput
      modalProps={{ destroyOnClose: true }}
      submitTimeout={2000}
      onFinish={async (values) => {
        const { input_file_ids, ...base } = values;
        const fileIds = input_file_ids || [];
        if (!fileIds.length) {
          message.error('Please select at least one input file.');
          return false;
        }

        const createdIds: string[] = [];

        const results = await runWithLimit(fileIds, 5, async (fileId, i) => {
          const res: any = await createTask({
            ...(base as any),
            name: fileIds.length === 1 ? base.name : `${base.name} #${i + 1}`,
            input_file_id: fileId,
          } as any);

          const id = res?.id ?? res?.data?.id ?? res?.item?.id;
          if (id) createdIds.push(String(id));
          return res;
        });

        const ok = results.filter((r) => r.status === 'fulfilled').length;
        const bad = results.length - ok;

        if (ok) message.success(`Created ${ok} task${ok > 1 ? 's' : ''}`);
        if (bad) message.error(`Failed to create ${bad} task${bad > 1 ? 's' : ''}`);

        listActionRef.current?.reload();

        if (createdIds.length > 1) {
          onBatchCreated?.(createdIds);
        }

        return ok > 0;
      }}
    >
      <ProFormText name="name" label="Name" rules={[{ required: true }]} />

      <ProFormTextArea name="description" label="Description" />

      <ProFormSelect
        name="type"
        label="Type"
        valueEnum={AlgorithmTypeValueEnum}
        rules={[{ required: true }]}
      />

      <ProFormDependency name={['type']}>
        {({ type }) => (
          <ProFormSelect
            name="config_id"
            label="Configuration"
            rules={[{ required: true }]}
            params={{ type: type }}
            request={async (params) => {
              const { data } = await getConfigs({ type: params.type });
              return data.map((config) => ({
                label: config.name,
                value: config.id,
              }));
            }}
          />
        )}
      </ProFormDependency>

      <ProFormSelect
        name="input_file_ids"
        label="Input file(s)"
        rules={[{ required: true }]}
        fieldProps={{
          mode: 'multiple',
          showSearch: true,
          optionFilterProp: 'label',
          maxTagCount: 1,
          allowClear: true,
          listHeight: 300,
        }}
        request={async () => {
          const resp: any = await getFiles({ current: 1, page_size: 200 } as any);
          const items = resp?.data ?? resp?.items ?? [];
          const options = items.map((f: any) => ({
            label: f.name || f.id,
            value: f.id,
          }));
          options.sort((a, b) => a.label.localeCompare(b.label));
          return options;
        }}
      />
    </ModalForm>
  );
};

export default TaskForm;
