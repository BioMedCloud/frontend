import { AvatarDropdown, AvatarName, Footer, Question, SelectLang } from '@/components';
import { me } from '@/services/backend/users';
import { completeOauthLogin } from '@/services/login';
import { ApiOutlined } from '@ant-design/icons';
import type { Settings as LayoutSettings } from '@ant-design/pro-components';
import { SettingDrawer } from '@ant-design/pro-components';
import type { RunTimeLayoutConfig } from '@umijs/max';
import { Link, getIntl, getLocale, history } from '@umijs/max';
import { message } from 'antd';
import defaultSettings from '../config/defaultSettings';
import ForbiddenPage from './pages/403';
import { requestConfig } from './requestConfig';
const isDev = process.env.NODE_ENV === 'development';
const loginPath = '/user/login';
const registerPath = '/user/register';
const forgotPasswordPath = '/user/forgot-password';
const resetPasswordPath = '/user/reset-password';
const pathsNotRequiringLogin = [loginPath, registerPath, forgotPasswordPath, resetPasswordPath];

/**
 * @see  https://umijs.org/zh-CN/plugins/plugin-initial-state
 * */
export async function getInitialState(): Promise<{
  settings?: Partial<LayoutSettings>;
  currentUser?: API.UserInfo;
  loading?: boolean;
  fetchUserInfo?: () => Promise<API.UserInfo | undefined>;
}> {
  // The backend adds `oauth=success` or `oauth=error` when it redirects here from a Google or GitHub login.
  const params = new URLSearchParams(window.location.search);
  const oauthResult = params.get('oauth');

  const fetchUserInfo = async () => {
    try {
      return await me();
    } catch (error) {
      const token = localStorage.getItem('access_token');
      if (!token) {
        history.push(loginPath);
      }
      return undefined;
    }
  };

  const { location } = history;

  if (oauthResult) {
    const isLoggedIn = oauthResult === 'success' && (await completeOauthLogin());
    const currentUser = isLoggedIn ? await fetchUserInfo() : undefined;
    const intl = getIntl(getLocale());

    if (currentUser) {
      message.success(
        intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: 'Login successful!',
        }),
      );
      history.replace('/');
    } else {
      message.error(
        intl.formatMessage({
          id: 'pages.login.failure',
          defaultMessage: 'Login failed, please try again!',
        }),
      );
      history.replace(loginPath);
    }

    return {
      fetchUserInfo,
      currentUser,
      settings: defaultSettings as Partial<LayoutSettings>,
    };
  }

  if (!pathsNotRequiringLogin.includes(location.pathname)) {
    const currentUser = await fetchUserInfo();
    return {
      fetchUserInfo,
      currentUser,
      settings: defaultSettings as Partial<LayoutSettings>,
    };
  }

  return {
    fetchUserInfo,
    settings: defaultSettings as Partial<LayoutSettings>,
  };
}

// ProLayout 支持的api https://procomponents.ant.design/components/layout
export const layout: RunTimeLayoutConfig = ({ initialState, setInitialState }) => {
  return {
    actionsRender: () => [<Question key="doc" />, <SelectLang key="SelectLang" />],
    avatarProps: {
      // src: initialState?.currentUser?.avatar,
      title: <AvatarName />,
      render: (_, avatarChildren) => {
        return <AvatarDropdown>{avatarChildren}</AvatarDropdown>;
      },
    },
    // comment out this to remove watermarks
    // waterMarkProps: {
    //   content: initialState?.currentUser?.name,
    // },
    footerRender: () => <Footer />,
    onPageChange: () => {
      const { location } = history;
      if (!initialState?.currentUser && !pathsNotRequiringLogin.includes(location.pathname)) {
        history.push(loginPath);
      }
    },
    bgLayoutImgList: [
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/D2LWSqNny4sAAAAAAAAAAAAAFl94AQBr',
        left: 85,
        bottom: 100,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/C2TWRpJpiC0AAAAAAAAAAAAAFl94AQBr',
        bottom: -68,
        right: -45,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/F6vSTbj8KpYAAAAAAAAAAAAAFl94AQBr',
        bottom: 0,
        left: 0,
        width: '331px',
      },
    ],
    links: isDev
      ? [
          <Link key="openapi" to="/umi/plugin/openapi" target="_blank">
            <ApiOutlined />
            <span>OpenAPI Document</span>
          </Link>,
        ]
      : [],
    menuHeaderRender: undefined,
    // The logo image already contains the name, so it replaces both the logo and the title
    headerTitleRender: () => (
      <a>
        <img
          src={
            initialState?.settings?.navTheme === 'realDark'
              ? '/logo-horizontal-dark.svg'
              : '/logo-horizontal.svg'
          }
          alt="BioMedCloud"
        />
      </a>
    ),
    unAccessible: <ForbiddenPage />,
    childrenRender: (children) => {
      return (
        <>
          {children}
          {isDev && (
            <SettingDrawer
              disableUrlParams
              enableDarkTheme
              settings={initialState?.settings}
              onSettingChange={(settings) => {
                setInitialState((preInitialState) => ({
                  ...preInitialState,
                  settings,
                }));
              }}
            />
          )}
        </>
      );
    },
    ...initialState?.settings,
  };
};

/**
 * @name request 配置，可以配置错误处理
 * 它基于 axios 和 ahooks 的 useRequest 提供了一套统一的网络请求和错误处理方案。
 * @doc https://umijs.org/docs/max/request#配置
 */

export const request = requestConfig;
