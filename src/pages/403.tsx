import { BackToHome } from '@/components';
import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Result } from 'antd';
import React from 'react';

const ForbiddenPage: React.FC = () => {
  const intl = useIntl();
  return (
    <Result
      status="403"
      title="403"
      subTitle={intl.formatMessage({
        id: MID('pages.403.subTitle'),
        defaultMessage: "Sorry, you don't have access to this page.",
      })}
      extra={<BackToHome />}
    />
  );
};

export default ForbiddenPage;
