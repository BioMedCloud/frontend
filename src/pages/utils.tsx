import { MID } from '@/locales/check';
import { SearchOutlined } from '@ant-design/icons';
import { ActionType, ProColumns, ProSchemaValueEnumType } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Input, InputRef } from 'antd';
import { FilterDropdownProps, SortOrder } from 'antd/es/table/interface';
import { useRef, useState } from 'react';
import Highlighter from 'react-highlight-words';
import algorithms from './algorithms.json';

// use Overleaf's design as a reference
// use Format and AdvancedFormat in Day.js
// this format string is used for all locales, and we need to prioritize US locale
// - use `Do` (Day of Month with ordinal) because it's more readable and less ambiguous
// - use 12-hour clock: `h` and `A` (AM/PM)
// - use capitalized AM/PM because Linux uses it and it's more visually aligned with digits
export const DATETIME_FORMAT = 'MMM Do, YYYY h:mm A';

export const DATETIME_COLUMNS: ProColumns[] = [
  {
    title: <FormattedMessage id={MID('common.createdAt')} defaultMessage="Created at" />,
    sorter: true,
    dataIndex: 'created_at',
    // it seems ProTable can automatically transform UTC timestamps formatted like "2024-01-26T04:06:46Z" into local time
    valueType: 'fromNow',
    fieldProps: {
      format: DATETIME_FORMAT,
    },
    search: false,
  },
  {
    title: <FormattedMessage id={MID('common.updatedAt')} defaultMessage="Updated at" />,
    sorter: true,
    dataIndex: 'updated_at',
    valueType: 'fromNow',
    fieldProps: {
      format: DATETIME_FORMAT,
    },
    search: false,
  },
];

export const AlgorithmTypeValueEnum: Record<API.AlgorithmType, ProSchemaValueEnumType> =
  Object.fromEntries(
    algorithms.map((alg) => {
      const id = alg.id as API.AlgorithmType;
      return [
        id,
        {
          text: <FormattedMessage id={'algorithms.' + id + '.name'} defaultMessage={id} />,
        },
      ];
    }),
  );

export function useSearch<DataType>(
  // Need this in order to manually refresh the table whenever new search text is confirmed.
  // Normally a ProTable can handle this automatically because it's just a customized filter,
  // but if a ProTable doesn't contain any `ProColumns` that sets `filters: true`,
  // then the table won't automatically refresh when `confirm()` is called.
  // This design by ProComponents is understandable because they assume that there doesn't exist any filter
  // when there isn't any `filters: true`.
  // As a result, they overlook a corner case like this one, a customized filter,
  // which is not a regular filter in ProColumns.
  tableActionRef: React.MutableRefObject<ActionType | undefined>,
): {
  searchProps: ProColumns<DataType>;
  searchText: string;
} {
  // for searching
  const [searchText, setSearchText] = useState('');

  const intl = useIntl();
  // search feature implemented using customized filter,
  // inspired by https://ant.design/components/table-cn#components-table-demo-custom-filter-panel
  const handleSearch = (selectedKeys: string[], confirm: FilterDropdownProps['confirm']) => {
    confirm();
    setSearchText(selectedKeys[0]);
    tableActionRef.current?.reload();
  };

  const handleResetSearch = (clearFilters: () => void) => {
    clearFilters();
    setSearchText('');
  };

  const searchInput = useRef<InputRef>(null);

  const searchProps: ProColumns<DataType> = {
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={`Search`}
          // selectedKeys is a list because it's originally designed for multiple selection (checkbox),
          // here we only need to write and read the first item in it
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => handleSearch(selectedKeys as string[], confirm)}
          style={{ marginBottom: 8, display: 'block' }}
        />
        <Button
          type="link"
          size="small"
          onClick={() => clearFilters && handleResetSearch(clearFilters)}
          // imitate the behavior of default filter dropdown: disable reset button when user input is empty
          disabled={!selectedKeys[0]}
        >
          {intl.formatMessage({
            id: MID('common.reset'),
            defaultMessage: 'Reset',
          })}
        </Button>
        <Button
          type="primary"
          onClick={() => handleSearch(selectedKeys as string[], confirm)}
          size="small"
          // imitate the style of default filter dropdown
          style={{ float: 'right' }}
        >
          {intl.formatMessage({
            id: MID('common.ok'),
            defaultMessage: 'OK',
          })}
        </Button>
      </div>
    ),
    // no need to use `((filtered: boolean) => React.ReactNode)` to manually toggle color
    filterIcon: <SearchOutlined />,
    // disable local filtering
    onFilter: false,
    onFilterDropdownOpenChange: (visible) => {
      if (visible) {
        // automatically focus, this can save one click
        setTimeout(() => searchInput.current?.select(), 100);
      }
    },
    renderText: (text) => (
      <Highlighter
        // case sensitivity should match backend
        caseSensitive={false}
        highlightStyle={{ padding: 0 }}
        searchWords={[searchText]}
        autoEscape
        textToHighlight={text ? text.toString() : ''}
      />
    ),
  };
  return { searchProps: searchProps, searchText: searchText };
}

export const encodeSort = (sort: Record<string, SortOrder>) =>
  Object.entries(sort).map(([column, order]) => `${column}:${order}`);

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function staticCheckUnreachable(x: never): never {
  throw new Error(`Didn't expect to get here`);
}
