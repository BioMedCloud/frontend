// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** Get Tasks GET /api/tasks */
export async function getTasks(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getTasksParams,
  options?: { [key: string]: any },
) {
  return request<API.PaginationListTaskItem_>('/api/tasks', {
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

/** Create Task POST /api/tasks */
export async function createTask(body: API.TaskFields, options?: { [key: string]: any }) {
  return request<API.TaskItem>('/api/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** Perform Task Action PUT /api/tasks/${param0} */
export async function performTaskAction(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.performTaskActionParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<API.SuccessResponse>(`/api/tasks/${param0}`, {
    method: 'PUT',
    params: {
      ...queryParams,
    },
    ...(options || {}),
  });
}

/** Get Task Output File GET /api/tasks/${param0}/output/${param1} */
export async function getTaskOutputFile(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getTaskOutputFileParams,
  options?: { [key: string]: any },
) {
  const { id: param0, file_path: param1, ...queryParams } = params;
  return request<API.TaskOutputFile>(`/api/tasks/${param0}/output/${param1}`, {
    method: 'GET',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** Delete Task DELETE /api/tasks/${param0} */
export async function deleteTask(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: { id: string },
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params as any;
  return request<API.SuccessResponse>(`/api/tasks/${param0}`, {
    method: 'DELETE',
    params: {
      ...queryParams,
    },
    ...(options || {}),
  });
}
