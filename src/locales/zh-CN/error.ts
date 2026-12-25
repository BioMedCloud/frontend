import { CompleteErrorMessageLocales } from '../utils';

const errorMessages: CompleteErrorMessageLocales = {
  login_incorrect_credentials: '邮箱或密码错误',
  not_own_config: '您不拥有此配置',
  not_own_file: '您不拥有此文件',
  not_own_task: '您不拥有此任务',
  incorrect_password: '密码错误',
  invalid_token: '令牌无效',
  not_enough_permissions: '您的权限不足',
  expired_verification_code: '验证码过期',
  invalid_verification_code: '验证码无效',
  email_already_registered: '该邮箱已被注册',
  invalid_file_url: '文件URL无效',
  file_not_found: '找不到该文件',
  config_task_incompatible: '配置与任务不兼容',
  invalid_task_type: '任务类型无效',
  task_already_started: '任务已经启动',
  task_not_started: '任务还未启动',
  compute_not_allowed: '您的账号还没有获准上传文件或启动任务，请联系管理员。',
};

export default errorMessages;
