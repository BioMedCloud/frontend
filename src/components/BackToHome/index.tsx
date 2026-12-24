import { MID } from '@/locales/check';
import { history, useIntl } from '@umijs/max';
import { Button } from 'antd';
import React from 'react';

const BackToHome: React.FC = () => {
  const intl = useIntl();

  return (
    <Button type="primary" onClick={() => history.push('/')}>
      {intl.formatMessage({
        id: MID('component.backToHome'),
        defaultMessage: 'Back to home',
      })}
    </Button>
  );
};

export default BackToHome;
