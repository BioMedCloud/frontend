import { MID } from '@/locales/check';
import { forgotPassword } from '@/services/backend/auth';
import { MailOutlined } from '@ant-design/icons';
import { ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl } from '@umijs/max';
import { Button, Tabs, message } from 'antd';
import React, { useState } from 'react';
import { AlertMessage, AuthPage } from '../components/AuthPage';

type ForgotPasswordFields = {
  email: string;
};

// example: https://github.com/password_reset
const ForgotPassword: React.FC = () => {
  const intl = useIntl();
  const [success, setSuccess] = useState(false);
  const handleSubmit = async ({ email }: ForgotPasswordFields) => {
    try {
      await forgotPassword(email);
      message.success(
        intl.formatMessage({
          id: MID('pages.forgot-password.success'),
          defaultMessage: `Reset password link sent to`,
        }) +
          ' ' +
          email,
      );
      setSuccess(true);
    } catch (error) {
      message.error(
        intl.formatMessage({
          id: MID('pages.forgot-password.failure'),
          defaultMessage: 'Failed to send reset password email',
        }),
      );
    }
  };

  return (
    <AuthPage
      title={intl.formatMessage({
        id: MID('menu.forgot-password'),
        defaultMessage: 'Forgot your password?',
      })}
      submitter={{
        // eslint-disable-next-line
        render: (props, doms) => {
          return [
            success ? (
              <Button type="primary" key="submit" onClick={() => history.push('/')} block>
                {intl.formatMessage({
                  id: MID('pages.forgot-password.return'),
                  defaultMessage: 'Return to sign in',
                })}
              </Button>
            ) : (
              <Button type="primary" key="submit" onClick={() => props.form?.submit?.()} block>
                {intl.formatMessage({
                  id: MID('pages.forgot-password.submit'),
                  defaultMessage: 'Send password reset email',
                })}
              </Button>
            ),
          ];
        },
      }}
      onFinish={async (values) => {
        await handleSubmit(values as ForgotPasswordFields);
      }}
    >
      <Tabs
        activeKey={'forgot-password'}
        centered
        items={[
          {
            key: 'forgot-password',
            label: intl.formatMessage({
              id: MID('pages.forgot-password.tab'),
              defaultMessage: 'Reset password',
            }),
          },
        ]}
      />
      {success && (
        <AlertMessage
          content={intl.formatMessage({
            id: MID('pages.forgot-password.info.success'),
            defaultMessage: 'Check your inbox for a link to reset your password',
          })}
          type="success"
        />
      )}
      {!success && (
        <>
          <AlertMessage
            content={intl.formatMessage({
              id: MID('pages.forgot-password.info'),
              defaultMessage:
                "Enter your user account's email address and we will send you a password reset link",
            })}
            type="info"
          />
          <ProFormText
            name="email"
            fieldProps={{
              size: 'large',
              prefix: <MailOutlined />,
            }}
            placeholder={intl.formatMessage({
              id: MID('common.email.name'),
              defaultMessage: 'Email',
            })}
            rules={[
              {
                required: true,
                message: (
                  <FormattedMessage
                    id={MID('common.email.required')}
                    defaultMessage="Please enter email!"
                  />
                ),
              },
              {
                type: 'email',
                message: intl.formatMessage({
                  id: MID('common.email.invalid'),
                  defaultMessage: 'Please enter a valid email address!',
                }),
              },
            ]}
          />
        </>
      )}
    </AuthPage>
  );
};

export default ForgotPassword;
