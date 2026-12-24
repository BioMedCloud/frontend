import { getIntl, getLocale, type RequestConfig } from '@umijs/max';
import { message, notification } from 'antd';

/**
 * This interceptor adds the authorization header to a request
 * see ant-design-pro issue #6433
 */
const authHeaderInterceptor = (url: string, options: any) => {
  const token = localStorage.getItem('access_token');

  const headers = {
    ...(options?.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return {
    url,
    options: {
      ...options,
      headers,
    },
  };
};

/**
 * Request Configuration
 * @doc https://umijs.org/docs/max/request#配置
 */
export const requestConfig: RequestConfig = {
  errorConfig: {
    errorThrower: (res) => {},
    errorHandler: (error: any, opts: any) => {
      if (opts?.skipErrorHandler) throw error;

      if (error.name === 'BizError') {
      } else if (error.response) {
        const status = error?.response?.status;
        if (status === 409) {
          throw error;
        }

        const intl = getIntl(getLocale());
        const id: API.ErrorMessageId | undefined = error.response.data?.id;

        if (!id) {
          message.error(
            `Unknown error, status code: ${error.response.status}, data: ${JSON.stringify(
              error.response.data,
            )}`,
          );
          return;
        }

        const errorMessage = intl.formatMessage({
          id: 'error.' + id,
        });

        const showType: API.ErrorShowType = error.response.data?.showType;
        switch (showType) {
          case 'silent':
            break;
          case 'warn':
            message.warning(errorMessage);
            break;
          case 'error':
            message.error(errorMessage);
            break;
          case 'notification':
            notification.open({
              description: errorMessage,
              message: errorMessage,
            });
            break;
          case 'redirect':
            break;
          default:
            message.error(errorMessage);
        }
      } else if (error.request) {
        message.error('No response! Please retry.');
      } else {
        message.error('Request error, please retry.');
      }
    },
  },

  requestInterceptors: [authHeaderInterceptor],

  responseInterceptors: [
    (response) => {
      return response;
    },
  ],
};
