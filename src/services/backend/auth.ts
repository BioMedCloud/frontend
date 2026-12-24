// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

export async function sendEmailVerification(body: string, options?: { [key: string]: any }) {
  return request<API.SuccessResponse>('/api/auth/email-verification', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

export async function forgotPassword(email: string, options?: { [key: string]: any }) {
  return request<any>('/api/auth/forgot-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: { email }, 
    ...(options || {}),
  });
}


export async function logout(options?: { [key: string]: any }) {
  return request<API.SuccessResponse>('/api/auth/logout', {
    method: 'POST',
    ...(options || {}),
  });
}

export async function resetPassword(
  body: API.ResetPasswordFields,
  options?: { [key: string]: any },
) {
  return request<API.SuccessResponse>('/api/auth/reset-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}


export async function login(body: API.BodyLoginApiAuthTokenPost, options?: { [key: string]: any }) {
  return request<API.Token>('/api/auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    data: body,
    ...(options || {}),
  });
}

/** Complete a Google or GitHub login: exchange the single-use ticket in the cookie for an access token. POST /api/auth/oauth/token */
export async function exchangeOauthTicket(options?: { [key: string]: any }) {
  return request<API.Token>('/api/auth/oauth/token', {
    method: 'POST',
    ...(options || {}),
  });
}
