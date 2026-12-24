import BaseTable from '@/components/BaseTable';
import { MID } from '@/locales/check';
import { createConfig, deleteConfigs, getConfigs, updateConfig } from '@/services/backend/configs';
import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { Button, message } from 'antd';
import React, { useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'umi';
import { AlgorithmTypeValueEnum, DATETIME_COLUMNS, encodeSort, useSearch } from '../utils';
import { ConfigModalForm, FormValueType, TypeToParamColumns } from './components/ModalForm';

const Configs: React.FC = () => {
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);

  // for editModal
  const [editRow, setEditRow] = useState<API.ConfigItem>();

  // for details drawer
  const [detailsRow, setDetailsRow] = useState<API.ConfigItem>();
  const detailsActionRef = useRef<ActionType>();

  // for table
  const tableActionRef = useRef<ActionType>();

  const intl = useIntl();

  const searchName = useSearch<API.ConfigItem>(tableActionRef);

  // put handlers inside the component in order to use intl
  const handleCreate = async (fields: FormValueType) => {
    const hide = message.loading(
      intl.formatMessage({
        id: MID('common.creating'),
        defaultMessage: 'Creating',
      }),
    );
    try {
      await createConfig(fields);
      hide();
      message.success(
        intl.formatMessage({
          id: MID('common.creating.success'),
          defaultMessage: 'Created successfully',
        }),
      );
      return true;
    } catch (error) {
      hide();
      message.error(
        intl.formatMessage({
          id: MID('common.creating.failed'),
          defaultMessage: 'Creation failed, please try again',
        }),
      );
      return false;
    }
  };

  const handleEdit = async (configId: string, configFields: API.ConfigFields) => {
    const hide = message.loading(
      intl.formatMessage({
        id: MID('common.editing'),
        defaultMessage: 'Saving edits',
      }),
    );
    try {
      const updatedConfig = await updateConfig({ id: configId }, configFields);
      hide();
      message.success(
        intl.formatMessage({
          id: MID('common.editing.success'),
          defaultMessage: 'Saved edits',
        }),
      );
      return updatedConfig;
    } catch (error) {
      hide();
      message.error(
        intl.formatMessage({
          id: MID('common.editing.failed'),
          defaultMessage: 'Saving failed, please try again',
        }),
      );
      return undefined;
    }
  };

  const nonParameterColumns: ProColumns<API.ConfigItem>[] = [
    {
      title: <FormattedMessage id={MID('pages.configs.fields.name.name')} defaultMessage="Name" />,
      dataIndex: 'name',
      render: (dom, entity) => {
        return (
          <a
            onClick={() => {
              setDetailsRow(entity);
            }}
          >
            {dom}
          </a>
        );
      },
      search: false,
      ...searchName.searchProps,
    },
    {
      title: (
        <FormattedMessage id={MID('common.fields.description.name')} defaultMessage="Description" />
      ),
      dataIndex: 'description',
      valueType: 'textarea',
      search: false,
    },
    {
      title: (
        <FormattedMessage id={MID('common.fields.type.name')} defaultMessage="Algorithm type" />
      ),
      dataIndex: 'type',
      filters: true,
      valueEnum: AlgorithmTypeValueEnum,
      search: false,
    },
    ...DATETIME_COLUMNS,
  ];

  return (
    <BaseTable<API.ConfigItem, API.getConfigsParams>
      itemName={intl.formatMessage({
        id: MID('pages.configs.itemName'),
        defaultMessage: 'configuration',
      })}
      proTableProps={{
        toolBarRender: () => [
          <Button
            type="primary"
            key="primary"
            onClick={() => {
              setCreateModalOpen(true);
            }}
          >
            <PlusOutlined /> <FormattedMessage id={MID('common.create')} defaultMessage="New" />
          </Button>,
        ],
        request:
          // transform parameter names
          // "current" and "pageSize" are from ProTable, but backend uses snake case
          async (params, sort, filter) => {
            try {
              const { current, pageSize } = params;
              // this will get [] if sort is {}
              const sortStrings = encodeSort(sort);
              const response = await getConfigs({
                current: current,
                page_size: pageSize,
                // arr[0] is undefined if arr is []
                sort: sortStrings[0],
                type: (filter['type'] as API.AlgorithmType[]) || undefined,
                // we can also use `filter['name'][0]` here since search is implemented using customized filter
                name: searchName.searchText || undefined,
              });
              return {
                // need to add extra fields to conform to ProTable's interface
                data: response.data,
                total: response.total,
                success: true,
              };
            } catch (error) {
              return {
                data: [],
                total: 0,
                success: false,
              };
            }
          },
      }}
      tableActionRef={tableActionRef}
      detailsRow={detailsRow}
      setDetailsRow={setDetailsRow}
      detailsActionRef={detailsActionRef}
      tableColumns={nonParameterColumns}
      detailsColumns={
        detailsRow && nonParameterColumns.concat(TypeToParamColumns(intl, detailsRow.type))
      }
      setEditRow={setEditRow}
      deleteItems={deleteConfigs}
    >
      <ConfigModalForm
        /**
         * Form for creating a config
         */
        onSubmit={async (value) => {
          // TODO optional fields
          const success = await handleCreate(value as FormValueType);
          if (success) {
            setCreateModalOpen(false);
            // use optional chaining instead of if clause
            // refresh the table to show the newly created row
            tableActionRef.current?.reload();
            // no need to reset fields, because form uses initialValues
            // formRef.current?.resetFields();
          }
        }}
        onCancel={() => {
          setCreateModalOpen(false);
        }}
        modalOpen={createModalOpen}
        values={{
          name: intl.formatMessage({
            id: MID('pages.configs.untitled'),
            defaultMessage: 'configuration',
          }),
        }}
        title={intl.formatMessage({
          id: MID('pages.configs.createForm.title'),
          defaultMessage: 'New Configuration',
        })}
      />

      <ConfigModalForm
        /**
         * Form for editing a config
         */
        onSubmit={async (value) => {
          const updatedConfig = await handleEdit((editRow as API.ConfigItem).id, value);
          // need to close the update form, no matter whether it's success or failure
          setEditRow(undefined);
          if (updatedConfig) {
            tableActionRef.current?.reload();
            // There may be some values (e.g. created_at, updated_at) that are generated by backend,
            // in which case we can't set the updated item just by user input.
            // We need to get the full updated item from the response.
            if (detailsRow) {
              // if details drawer is open, then need to update its values
              setDetailsRow(updatedConfig);
              detailsActionRef.current?.reload();
            }
          }
        }}
        onCancel={() => {
          setEditRow(undefined);
        }}
        modalOpen={!!editRow}
        // form doesn't need config's id
        values={(editRow as FormValueType) || {}}
        title={intl.formatMessage({
          id: MID('pages.configs.editForm.title'),
          defaultMessage: 'Edit Configuration',
        })}
      />
    </BaseTable>
  );
};

export default Configs;
