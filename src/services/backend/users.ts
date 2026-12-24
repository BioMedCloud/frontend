// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** Get Users GET /api/users */
export async function getUsers(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getUsersParams,
  options?: { [key: string]: any },
) {
  return request<API.PaginationListUserFull_>('/api/users', {
    method: 'GET',
    params: {
      // role has a default value:
      role: '',

      // current has a default value: 1
      current: '1',
      // page_size has a default value: 10
      page_size: '10',
      ...params,
    },
    ...(options || {}),
  });
}

/** Register POST /api/users */
export async function register(body: API.RegisFields, options?: { [key: string]: any }) {
  return request<API.SuccessResponse>('/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** Me GET /api/users/me */
export async function me(options?: { [key: string]: any }) {
  return request<API.UserInfo>('/api/users/me', {
    method: 'GET',
    ...(options || {}),
  });
}

/** Change Password PUT /api/users/me/password */
export async function changePassword(
  body: API.ChangePasswordFields,
  options?: { [key: string]: any },
) {
  return request<API.SuccessResponse>('/api/users/me/password', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}
