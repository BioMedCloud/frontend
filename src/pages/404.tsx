import { BackToHome } from '@/components';
import { MID } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { Result } from 'antd';
import React from 'react';

const NotFoundPage: React.FC = () => {
  const intl = useIntl();
  return (
    <Result
      status="404"
      title="404"
      subTitle={intl.formatMessage({
        id: MID('pages.404.subTitle'),
        defaultMessage: 'Sorry, the page you visited does not exist.',
      })}
      extra={<BackToHome />}
    />
  );
};

export default NotFoundPage;
