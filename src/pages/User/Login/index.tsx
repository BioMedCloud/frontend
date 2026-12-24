import React from 'react';
import PasswordCheck from '@/components/PasswordCheck';
import { MID } from '@/locales/check';
import { login } from '@/services/login';
import { getSafeRedirect } from '@/utils/redirect';
import { GithubOutlined, GoogleOutlined } from '@ant-design/icons';
import { Divider, Space } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import { ProFormCheckbox, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, Link, history, useIntl, useModel } from '@umijs/max';
import { Tabs, message } from 'antd';
import { flushSync } from 'react-dom';
import { AuthPage } from '../components/AuthPage';

type LoginFields = {
  email: string;
  password: string;
};


const Login: React.FC = () => {
  const intl = useIntl();
  const { initialState, setInitialState } = useModel('@@initialState');

  const fetchUserInfo = async () => {
    const userInfo = await initialState?.fetchUserInfo?.();
    if (userInfo) {
      flushSync(() => {
        setInitialState((s) => ({
          ...s,
          currentUser: userInfo,
        }));
      });
    }
  };

  function setUserInfo(token: API.Token) {
    localStorage.setItem('access_token', token.access_token);
  }

  const handleSubmit = async ({ email, password }: LoginFields) => {
    try {
      const token = await login({
        username: email,
        password: password,
        scope: 'users',
      });
      message.success(
        intl.formatMessage({
          id: MID('pages.login.success'),
          defaultMessage: 'Login successful!',
        }),
      );
      setUserInfo(token);
      await fetchUserInfo();
      const urlParams = new URL(window.location.href).searchParams;
      history.push(getSafeRedirect(urlParams.get('redirect')));
    } catch (error: any) {
    }
  };

  return (
    <AuthPage
      title={intl.formatMessage({
        id: MID('menu.login'),
        defaultMessage: 'Login',
      })}
      initialValues={{
        autoLogin: true,
      }}
      afterSubmit={
        <div style={{ marginTop: 8 }}>
          <Divider plain style={{ margin: '12px 0' }}>
            {intl.formatMessage({
              id: MID('pages.login.or'),
              defaultMessage: 'Or sign in with',
            })}
          </Divider>

          <Space size="large" style={{ display: 'flex', justifyContent: 'center' }}>
            {/* Google Login */}
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Sign in with Google"
              referrerPolicy="no-referrer"
              style={{
                width: 34,
                height: 34,
                cursor: 'pointer',
                borderRadius: 8,
                transition: 'transform 120ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              onClick={() => {
                window.location.assign('/api/auth/google/login');
              }}
            />

            {/* GitHub Login */}
            <img
              src="https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/github.svg"
              alt="Sign in with GitHub"
              referrerPolicy="no-referrer"
              style={{
                width: 34,
                height: 34,
                cursor: 'pointer',
                borderRadius: 8,
                transition: 'transform 120ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              onClick={() => {
                window.location.assign('/api/auth/github/login');
              }}
            />
          </Space>
        </div>
      }

      actionLinks={
        <Link to="/user/register">
          {intl.formatMessage({
            id: MID('pages.login.register'),
            defaultMessage: 'Register Now',
          })}
        </Link>
      }
      onFinish={async (values) => {
        await handleSubmit(values as LoginFields);
      }}
    >
      <Tabs
        centered
        items={[
          {
            key: 'login',
            label: intl.formatMessage({
              id: MID('pages.login.tab'),
              defaultMessage: 'Login',
            }),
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
              <FormattedMessage id={MID('common.email.required')} defaultMessage="Please enter email!" />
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

      <PasswordCheck />

      <div style={{ marginBottom: 24 }}>
        <ProFormCheckbox noStyle name="autoLogin">
          <FormattedMessage id={MID('pages.login.rememberMe')} defaultMessage="Remember me" />
        </ProFormCheckbox>

        <Link
          to="/user/forgot-password"
          style={{
            float: 'right',
          }}
        >
          {intl.formatMessage({
            id: MID('pages.login.forgotPassword'),
            defaultMessage: 'Forgot password?',
          })}
        </Link>
      </div>
    </AuthPage>
  );
};

export default Login;
