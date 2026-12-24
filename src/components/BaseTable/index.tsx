import { MID } from '@/locales/check';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import type {
  ActionType,
  ParamsType,
  ProColumns,
  ProDescriptionsItemProps,
  ProTableProps,
} from '@ant-design/pro-components';
import {
  FooterToolbar,
  PageContainer,
  ProDescriptions,
  ProTable,
} from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Button, Drawer, Modal, message } from 'antd';
import pluralize from 'pluralize';
import React, { useState } from 'react';
import { FormattedMessage } from 'umi';

interface BaseTableProps<DataType, Params> {
  children?: React.ReactNode;
  itemName: string;
  proTableProps: ProTableProps<DataType, Params>;
  tableActionRef: React.MutableRefObject<ActionType | undefined>;
  detailsRow: DataType | undefined;
  setDetailsRow: React.Dispatch<React.SetStateAction<DataType | undefined>>;
  detailsActionRef: React.MutableRefObject<ActionType | undefined>;
  detailsColumns: ProColumns<DataType>[] | undefined;
  tableColumns: ProColumns<DataType>[];
  setEditRow: React.Dispatch<React.SetStateAction<DataType | undefined>>;
  deleteItems: (
    params: any,
    options?:
      | {
          [key: string]: any;
        }
      | undefined,
  ) => Promise<any>;
}

export function BaseTable<DataType extends Record<string, any>, Params extends ParamsType>({
  children,
  itemName,
  proTableProps,
  tableActionRef,
  detailsRow,
  setDetailsRow,
  detailsActionRef,
  detailsColumns,
  tableColumns,
  setEditRow,
  deleteItems,
}: BaseTableProps<DataType, Params>): React.ReactNode {
  const intl = useIntl();
  // for multiple selection
  const [selectedRows, setSelectedRows] = useState<DataType[]>([]);

  const handleDelete = async (selectedRowsToDelete: DataType[]) => {
    const hide = message.loading(
      intl.formatMessage({
        id: MID('common.deleting'),
        defaultMessage: 'Deleting',
      }),
    );
    if (!selectedRowsToDelete) return true;
    try {
      const ids = selectedRowsToDelete.map((row) => row.id);
      await deleteItems({ id: ids });
      hide();
      message.success(
        intl.formatMessage({
          id: MID('common.deleting.success'),
          defaultMessage: 'Deleted successfully',
        }),
      );
      return true;
    } catch (error) {
      hide();
      message.error(
        intl.formatMessage({
          id: MID('common.deleting.failed'),
          defaultMessage: 'Deletion failed, please try again',
        }),
      );
      return false;
    }
  };

  const basicColumns: ProColumns<DataType>[] = [
    {
      // used as key, hidden from display
      dataIndex: 'id',
      // hideInSearch is deprecated, use `search=false` instead
      search: false,
      hideInTable: true,
      hideInDescriptions: true,
    },
    {
      title: <FormattedMessage id={MID('common.options')} defaultMessage="Options" />,
      dataIndex: 'option',
      valueType: 'option',
      align: 'center',
      render: (_, record) => [
        <Button
          key="edit"
          type="link"
          // use small size to avoid enlarging the cell
          size="small"
          onClick={() => {
            setEditRow(record);
          }}
        >
          <EditOutlined /> <FormattedMessage id={MID('common.edit')} defaultMessage="Edit" />
        </Button>,
        <Button
          key="delete"
          type="link"
          size="small"
          danger
          onClick={() =>
            Modal.confirm({
              title: intl.formatMessage(
                {
                  id: MID('component.baseTable.singleDelete.title'),
                  defaultMessage: 'Delete {item}',
                },
                {
                  item: itemName,
                },
              ),
              content: intl.formatMessage(
                {
                  id: MID('component.baseTable.singleDelete.content'),
                  defaultMessage: 'Are you sure you want to delete this {item}?',
                },
                {
                  item: itemName,
                },
              ),
              okText: intl.formatMessage({
                id: MID('common.delete'),
                defaultMessage: 'Delete',
              }),
              okButtonProps: {
                danger: true,
              },
              // use default cancelText
              onOk: async () => {
                // single-entry deletion is a special case of batch deletion
                await handleDelete([record]);
                // this maybe optional
                // setSelectedRows([]);
                // refresh after deletion
                tableActionRef.current?.reloadAndRest?.();
                // if details drawer is open, need to close it
                setDetailsRow(undefined);
              },
            })
          }
        >
          <DeleteOutlined /> <FormattedMessage id={MID('common.delete')} defaultMessage="Delete" />
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer>
      <ProTable<DataType, Params>
        {...proTableProps}
        headerTitle={intl.formatMessage(
          {
            id: MID('common.all'),
            defaultMessage: 'All {items}',
          },
          {
            items: pluralize(itemName),
          },
        )}
        // rowKey must be unique for row selection to work properly
        rowKey="id"
        columns={tableColumns.concat(basicColumns)}
        actionRef={tableActionRef}
        // 10 is a suitable page size that doesn't require much scrolling
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        rowSelection={{
          onChange: (_, nextSelectedRows) => {
            setSelectedRows(nextSelectedRows);
          },
        }}
        // disable default search panel
        search={false}
      />
      {selectedRows?.length > 0 && (
        <FooterToolbar
          extra={
            <div>
              <FormattedMessage
                id={MID('component.baseTable.selected')}
                defaultMessage="Selected {number} {items}"
                values={{
                  number: selectedRows.length,
                  items: pluralize(itemName, selectedRows.length),
                }}
              />
            </div>
          }
        >
          <Button
            danger
            type="primary"
            onClick={() =>
              Modal.confirm({
                title: intl.formatMessage(
                  {
                    id: MID('component.baseTable.batchDelete.title'),
                    defaultMessage: 'Delete {items}',
                  },
                  {
                    items: pluralize(itemName),
                  },
                ),
                content: intl.formatMessage(
                  {
                    id: MID('component.baseTable.batchDelete.content'),
                    defaultMessage: 'Are you sure you want to delete selected {items}?',
                  },
                  {
                    items: pluralize(itemName),
                  },
                ),
                okText: intl.formatMessage({
                  id: MID('common.delete'),
                  defaultMessage: 'Delete',
                }),
                okButtonProps: {
                  danger: true,
                },
                // use default cancelText
                onOk: async () => {
                  await handleDelete(selectedRows);
                  setSelectedRows([]);
                  tableActionRef.current?.reloadAndRest?.();
                },
              })
            }
          >
            <FormattedMessage
              id={MID('component.baseTable.batchDelete.button')}
              defaultMessage="Batch deletion"
            />
          </Button>
        </FooterToolbar>
      )}
      <Drawer
        /**
         * Drawer that shows the details of an item
         */
        width={600}
        open={!!detailsRow}
        onClose={() => {
          setDetailsRow(undefined);
        }}
        closable={false}
      >
        {detailsRow?.name && (
          <ProDescriptions<DataType>
            // use single column because some field names are very long
            column={1}
            title={intl.formatMessage({
              id: MID('component.baseTable.details.title'),
              defaultMessage: 'Details',
            })}
            // use local `dataSource` instead of remote `request` for responsiveness
            dataSource={detailsRow || {}}
            columns={
              detailsColumns &&
              (detailsColumns.concat(basicColumns) as ProDescriptionsItemProps<DataType>[])
            }
            actionRef={detailsActionRef}
          />
        )}
      </Drawer>
      {children}
    </PageContainer>
  );
}

export default BaseTable;
