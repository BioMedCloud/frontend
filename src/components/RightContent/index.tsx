import { MID } from '@/locales/check';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { SelectLang as UmiSelectLang, useIntl } from '@umijs/max';
import { Tooltip } from 'antd';
export type SiderTheme = 'light' | 'dark';

export const SelectLang = () => {
  return (
    <UmiSelectLang
      style={{
        padding: 4,
      }}
    />
  );
};

export const Question = () => {
  const intl = useIntl();
  return (
    <Tooltip
      title={intl.formatMessage({
        id: MID('layout.actions.tutorial'),
        defaultMessage: 'Tutorial',
      })}
    >
      <div
        style={{
          display: 'flex',
          height: 26,
        }}
        onClick={() => {
          window.open('about:blank');
        }}
      >
        <QuestionCircleOutlined />
      </div>
    </Tooltip>
  );
};
