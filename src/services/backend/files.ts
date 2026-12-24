// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** Get Files GET /api/files */
export async function getFiles(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getFilesParams,
  options?: { [key: string]: any },
) {
  return request<API.PaginationListFileItem_>('/api/files', {
    method: 'GET',
    params: {
      // current has a default value: 1
      current: '1',
      // page_size has a default value: 10
      page_size: '10',
      ...params,
    },
    ...(options || {}),
  });
}

/** Create File POST /api/files */
export async function createFile(body: API.FileInputFields, options?: { [key: string]: any }) {
  return request<API.FileItem>('/api/files', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** Delete Files DELETE /api/files */
export async function deleteFiles(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.deleteFilesParams,
  options?: { [key: string]: any },
) {
  return request<any>('/api/files', {
    method: 'DELETE',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** Update File PUT /api/files/${param0} */
export async function updateFile(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.updateFileParams,
  body: API.FileUpdateFields,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<API.FileItem>(`/api/files/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** Delete File DELETE /api/files/${param0} */
export async function deleteFile(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.deleteFileParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<any>(`/api/files/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}
