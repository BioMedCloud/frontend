import BaseTable from '@/components/BaseTable';
import { MID } from '@/locales/check';
import { getUsers } from '@/services/backend/users';
import type { ActionType, ProColumns, ProSchemaValueEnumType } from '@ant-design/pro-components';
import React, { useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'umi';
import { DATETIME_COLUMNS, useSearch } from '../../utils';

export const RoleValueEnum: Record<API.Role, ProSchemaValueEnumType> = {
  USER: {
    text: (
      <FormattedMessage id={MID('pages.users.fields.role.valueEnum.user')} defaultMessage="User" />
    ),
  },
  ADMIN: {
    text: (
      <FormattedMessage
        id={MID('pages.users.fields.role.valueEnum.admin')}
        defaultMessage="Admin"
      />
    ),
  },
};

const Users: React.FC = () => {
  // for editModal
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [editRow, setEditRow] = useState<API.UserFull>();

  // for details drawer
  const [detailsRow, setDetailsRow] = useState<API.UserFull>();
  const detailsActionRef = useRef<ActionType>();

  // for table
  const tableActionRef = useRef<ActionType>();

  const intl = useIntl();

  // for search
  const searchName = useSearch<API.UserFull>();
  const searchEmail = useSearch<API.UserFull>();

  const tableColumns: ProColumns<API.UserFull>[] = [
    {
      title: <FormattedMessage id={MID('pages.users.fields.name.name')} defaultMessage="Name" />,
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
      title: <FormattedMessage id={MID('common.email.name')} defaultMessage="Email" />,
      dataIndex: 'email',
      valueType: 'textarea',
      search: false,
      ...searchEmail.searchProps,
    },
    {
      title: <FormattedMessage id={MID('pages.users.fields.role.name')} defaultMessage="Role" />,
      dataIndex: 'role',
      filters: true,
      valueEnum: RoleValueEnum,
      search: false,
    },
    ...DATETIME_COLUMNS,
  ];

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function deleteUsers(params: API.deleteConfigsParams, options?: { [key: string]: any }) {
    return undefined;
  }

  return (
    <BaseTable<API.UserFull, API.getUsersParams>
      itemName={intl.formatMessage({
        id: MID('pages.users.itemName'),
        defaultMessage: 'user',
      })}
      proTableProps={{
        toolBarRender: () => [],
        request: async (params, sort, filter) => {
          try {
            const { current, pageSize } = params;
            const sortStrings = Object.entries(sort).map(([column, order]) => `${column}:${order}`);
            const response = await getUsers({
              current: current,
              page_size: pageSize,
              sort: sortStrings[0],
              role: (filter['role'] as API.Role[]) || undefined,
              name: searchName.searchText || undefined,
              email: searchEmail.searchText || undefined,
            });
            return {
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
      tableColumns={tableColumns}
      detailsColumns={tableColumns}
      setEditRow={setEditRow}
      deleteItems={deleteUsers}
    />
  );
};

export default Users;
