// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** Get Configs GET /api/configs */
export async function getConfigs(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getConfigsParams,
  options?: { [key: string]: any },
) {
  return request<API.PaginationListConfigItem_>('/api/configs', {
    method: 'GET',
    params: {
      // type has a default value:
      type: '',

      // current has a default value: 1
      current: '1',
      // page_size has a default value: 10
      page_size: '10',
      ...params,
    },
    ...(options || {}),
  });
}

/** Create Config POST /api/configs */
export async function createConfig(body: API.ConfigFields, options?: { [key: string]: any }) {
  return request<API.ConfigItem>('/api/configs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** Delete Configs DELETE /api/configs */
export async function deleteConfigs(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.deleteConfigsParams,
  options?: { [key: string]: any },
) {
  return request<any>('/api/configs', {
    method: 'DELETE',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** Update Config PUT /api/configs/${param0} */
export async function updateConfig(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.updateConfigParams,
  body: API.ConfigFields,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<API.ConfigItem>(`/api/configs/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** Delete Config DELETE /api/configs/${param0} */
export async function deleteConfig(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.deleteConfigParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<any>(`/api/configs/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** Get Admin Configs GET /api/configs/all */
export async function getAdminConfigs(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getAdminConfigsParams,
  options?: { [key: string]: any },
) {
  return request<API.PaginationListConfigItemWithOwnerInfo_>('/api/configs/all', {
    method: 'GET',
    params: {
      // type has a default value:
      type: '',

      // current has a default value: 1
      current: '1',
      // page_size has a default value: 10
      page_size: '10',
      ...params,
    },
    ...(options || {}),
  });
}
