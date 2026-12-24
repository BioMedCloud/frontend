import PasswordConfirmation from '@/components/PasswordConfirmation';
import { MID } from '@/locales/check';
import { resetPassword } from '@/services/backend/auth';
import { history, useIntl, useSearchParams } from '@umijs/max';
import { Button, Tabs, message } from 'antd';
import React from 'react';
import { AuthPage } from '../components/AuthPage';

const ResetPassword: React.FC = () => {
  const intl = useIntl();
  // get query parameters using Umi
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [searchParams, setSearchParams] = useSearchParams();
  const token = searchParams.get('reset_token');

  const handleSubmit = async (values: API.ResetPasswordFields) => {
    try {
      await resetPassword(values);
      message.success(
        intl.formatMessage({
          id: MID('pages.reset-password.success'),
          defaultMessage: 'New password set successfully',
        }),
      );
      history.push('/user/login');
    } catch (error) {
      message.error(
        intl.formatMessage({
          id: MID('pages.reset-password.failure'),
          defaultMessage: 'Failed to set new password',
        }),
      );
    }
  };

  return (
    <AuthPage
      title={intl.formatMessage({
        id: MID('menu.reset-password'),
        defaultMessage: 'Change your password',
      })}
      submitter={{
        // eslint-disable-next-line
        render: (props, doms) => {
          return [
            <Button type="primary" key="submit" onClick={() => props.form?.submit?.()} block>
              {intl.formatMessage({
                id: MID('pages.reset-password.submit'),
                defaultMessage: 'Change password',
              })}
            </Button>,
          ];
        },
      }}
      onFinish={async (values) => {
        delete values.confirm_password;
        await handleSubmit({ token: token, ...values } as API.ResetPasswordFields);
      }}
    >
      <Tabs
        activeKey={'change-password'}
        centered
        items={[
          {
            key: 'change-password',
            label: intl.formatMessage({
              id: MID('pages.reset-password.tab'),
              defaultMessage: 'Change password',
            }),
          },
        ]}
      />
      <PasswordConfirmation />
    </AuthPage>
  );
};

export default ResetPassword;
