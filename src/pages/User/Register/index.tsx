import PasswordConfirmation from '@/components/PasswordConfirmation';
import { MID } from '@/locales/check';
import { sendEmailVerification } from '@/services/backend/auth';
import { register } from '@/services/backend/users';
import { MailOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons';
import { ProFormCaptcha, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, Link, history, useIntl } from '@umijs/max';
import { Button, Tabs, message } from 'antd';
import React from 'react';
import { AuthPage } from '../components/AuthPage';

const Register: React.FC = () => {
  const intl = useIntl();
  const handleGetVerificationCode = async (email: string) => {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const resp = await sendEmailVerification(normalizedEmail);

    message.success(
      `${intl.formatMessage({
        id: MID('pages.register.verificationCode.send.success'),
        defaultMessage: 'Verification code sent to',
      })} ${normalizedEmail}`,
    );

    return resp;
  } catch (error: any) {
    const status =
      error?.response?.status ?? error?.data?.status ?? error?.status;

    const backendDetail =
      error?.response?.data?.detail ||
      error?.data?.detail;

    const backendMsg =
      error?.response?.data?.message ||
      error?.data?.message ||
      error?.message;

    const text =
      backendDetail ||
      backendMsg ||
      intl.formatMessage({
        id: MID('pages.register.verificationCode.send.failure'),
        defaultMessage: 'Failed to send verification code',
      });

    if (status === 409) {
      message.warning(text);

      history.push(`/user/login?email=${encodeURIComponent(normalizedEmail)}`);
      return;
    }

    message.error(text);
    throw error;
  }
};


  const handleSubmit = async (values: API.RegisFields) => {
    try {
      await register(values);
      message.success(
        intl.formatMessage({
          id: MID('pages.register.success'),
          defaultMessage: 'Registration successful!',
        }),
      );
      history.push('/user/login');
    } catch (error) {
      message.error(
        intl.formatMessage({
          id: MID('pages.register.failure'),
          defaultMessage: 'Registration failed, please try again!',
        }),
      );
    }
  };

  return (
    <AuthPage
      title={intl.formatMessage({
        id: MID('menu.register'),
        defaultMessage: 'Register',
      })}
      actionLinks={
        <Link to="/user/login">
          {intl.formatMessage({
            id: MID('pages.register.login'),
            defaultMessage: 'Login Now',
          })}
        </Link>
      }
      submitter={{
        // replace the default login button with custom (register) button
        // eslint-disable-next-line
        render: (props, doms) => {
          return [
            // "block" attribute of Button makes the button match its parent's width
            <Button type="primary" key="submit" onClick={() => props.form?.submit?.()} block>
              {intl.formatMessage({
                id: MID('pages.register.submit'),
                defaultMessage: 'Register',
              })}
            </Button>,
          ];
        },
      }}
      onFinish={async (values) => {
        // remove an unuseful field
        delete values.confirm_password;
        await handleSubmit(values as API.RegisFields);
      }}
    >
      <Tabs
        activeKey={'account'}
        centered
        items={[
          {
            key: 'account',
            label: intl.formatMessage({
              id: MID('pages.register.tab'),
              defaultMessage: 'Register',
            }),
          },
        ]}
      />
      <ProFormText
        name="name"
        fieldProps={{
          size: 'large',
          prefix: <UserOutlined />,
        }}
        placeholder={intl.formatMessage({
          id: MID('pages.register.name.placeholder'),
          defaultMessage: 'Name',
        })}
        rules={[
          {
            required: true,
            message: (
              <FormattedMessage
                id={MID('pages.register.name.required')}
                defaultMessage="Please enter username!"
              />
            ),
          },
        ]}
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
      <ProFormCaptcha
        phoneName="email"
        fieldProps={{
          size: 'large',
          prefix: <SafetyOutlined />,
        }}
        captchaProps={{
          size: 'large',
        }}
        placeholder={intl.formatMessage({
          id: MID('pages.register.verificationCode.placeholder'),
          defaultMessage: 'Verification code',
        })}
        captchaTextRender={(timing, count) => {
          if (timing) {
            return `${intl.formatMessage({
              id: MID('pages.register.verificationCode.resend'),
              defaultMessage: 'Resend',
            })} (${count}s)`;
          }
          return intl.formatMessage({
            id: MID('pages.register.verificationCode.get'),
            defaultMessage: 'Get code',
          });
        }}
        name="verification_code"
        rules={[
          {
            required: true,
            message: (
              <FormattedMessage
                id={MID('pages.register.verificationCode.required')}
                defaultMessage="Please enter verification code!"
              />
            ),
          },
        ]}
        onGetCaptcha={(email) => handleGetVerificationCode(email.trim().toLowerCase())}
      />
      <PasswordConfirmation />
    </AuthPage>
  );
};

export default Register;
