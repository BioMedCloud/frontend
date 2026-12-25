import { CompleteErrorMessageLocales } from '../utils';

const errorMessages: CompleteErrorMessageLocales = {
  login_incorrect_credentials: 'Incorrect email or password',
  not_own_config: "You don't own this configuration",
  not_own_file: "You don't own this file",
  not_own_task: "You don't own this task",
  incorrect_password: 'Incorrect password',
  invalid_token: 'Invalid token',
  not_enough_permissions: 'Not enough permissions',
  expired_verification_code: 'Expired verification code',
  invalid_verification_code: 'Invalid verification code',
  email_already_registered: 'Email already registered',
  invalid_file_url: 'Invalid file URL',
  file_not_found: 'File not found',
  config_task_incompatible: 'The configuration is incompatible with the task',
  invalid_task_type: 'Invalid task type',
  task_already_started: 'Task already started',
  task_not_started: 'Task not started',
  compute_not_allowed:
    'Your account is not approved to upload files or start tasks. Please contact the administrator.',
};

export default errorMessages;
