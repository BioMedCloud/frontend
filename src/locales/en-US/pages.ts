export default {
  'layouts.userLayout.title':
    'Cloud Computing Platform for Biomedical Image Analysis',
  login: {
    tab: 'Login',
    success: 'Login successful!',
    failure: 'Login failed, please try again!',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    register: 'Register Now',
  },
  logout: {
    success: 'Logout successful!',
    failure: 'Logout failed!',
  },
  register: {
    login: 'Login Now',
    tab: 'Register',
    name: {
      placeholder: 'Username',
      required: 'Please enter username!',
    },
    verificationCode: {
      placeholder: 'Verification code',
      get: 'Get code',
      send: {
        success: 'Verification code sent to',
        failure: 'Failed to send verification code',
      },
      resend: 'Resend',
      required: 'Please enter verification code!',
    },
    submit: 'Register',
    success: 'Registration successful!',
    failure: 'Registration failed, please try again!',
  },
  'forgot-password': {
    tab: 'Reset password',
    info: "Enter your user account's email address and we will send you a password reset link",
    submit: 'Send password reset email',
    success: 'Reset password link sent to',
    failure: 'Failed to send reset password email',
    'info.success': 'Check your inbox for an email to reset your password',
    return: 'Return to sign in',
  },
  'reset-password': {
    tab: 'Change password',
    submit: 'Change password',
    success: 'New password set successfully',
    failure: 'Failed to set new password',
  },
  'authPage.or': 'OR',
  'welcome.link': 'Welcome',
  'welcome.alertMessage': 'Faster and stronger heavy-duty components have been released.',
  'admin.subPage.title': 'This page can only be viewed by Admin',
  'admin.subPage.alertMessage':
    'Umi ui is now released, welcome to use npm run ui to start the experience.',
  '403.subTitle': "Sorry, you don't have access to this page.",
  '404.subTitle': 'Sorry, the page you visited does not exist.',
  configs: {
    itemName: 'configuration',
    'createForm.title': 'New Configuration',
    'editForm.title': 'Edit Configuration',
    form: {
      basicInfo: 'Basic Information',
      requiredParameters: 'Required Parameters',
      optionalParameters: 'Optional Parameters',
      range: 'Range',
    },
    fields: {
      name: {
        name: 'Name',
      },
    },
    untitled: 'untitled config',
    disabled: 'Disabled',
    enabled: 'Enabled',
  },
  account: {
    securitySettings: {
      accountPassword: 'Account Password',
      changePassword: {
        title: 'Change password',
        success: 'Password changed successfully',
        failure: 'Failed to change password',
      },
      oldPassword: 'Old password',
      newPassword: 'New password',
    },
  },
  users: {
    itemName: 'user',
    fields: {
      name: {
        name: 'Name',
      },
      role: {
        name: 'Role',
        valueEnum: {
          user: 'User',
          admin: 'Admin',
        },
      },
    },
  },
  files: {
    itemName: 'file',
    'createForm.title': 'New File',
    'editForm.title': 'Edit File',
    fields: {
      url: {
        name: 'URL',
      },
      name: {
        name: 'Name',
      },
      tag: {
        name: 'Tags',
        origin: {
          url: 'From URL',
        },
        drive: {
          GOOGLE_DRIVE: 'Google Drive',
          DROPBOX: 'Dropbox',
          ONEDRIVE: 'OneDrive',
          S3: 'Amazon S3 Storage',
        },
      },
      size: {
        name: 'Size',
      },
    },
  },
  tasks: {
    itemName: 'task',
    fields: {
      name: {
        name: 'Name',
      },
      config: {
        name: 'Configuration',
      },
      inputFile: {
        name: 'Input file',
      },
    },
    createForm: {
      title: 'New Task',
    },
  },
  visualization: {
    title: 'Localization viewer',
    open: 'Visualize',
    loading: 'Loading localizations…',
    preparing: 'Preparing the view…',
    count: '{count} localizations',
    retry: 'Try again',
    display: 'Display',
    filters: 'Filters',
    mode2d: '2D',
    mode3d: '3D',
    colorBy: 'Color by',
    colormap: 'Color map',
    density: 'Density',
    low: 'Low',
    high: 'High',
    pointSize: 'Point size (σ)',
    brightness: 'Brightness',
    zScale: 'Z stretch',
    hint2d: 'Drag to move, scroll to zoom',
    hint3d: 'Drag to rotate, Shift + drag to move, scroll to zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit to view',
    save: 'Save as PNG',
    saveFailed: 'The image could not be saved',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    sampled: 'The file has {total} localizations. A random sample of {count} is shown.',
    skipped: '{count} rows without a valid position were skipped.',
    field: {
      frame: 'Frame',
      z: 'Depth Z',
      intensity: 'Intensity',
      sigma: 'Lateral precision',
    },
    summary: {
      type: 'Data type',
      shown: 'Localizations shown',
      frames: 'Frames',
      extent: 'Extent',
    },
    error: {
      title: 'The result cannot be shown',
      network: 'The result file could not be downloaded. Check your network and try again. If it keeps failing, the storage service may not allow access from this site.',
      missing: 'The result file was not found, or its link has expired. Tasks run before coordinates.csv was introduced do not have this file.',
      format: 'The format of coordinates.csv is not supported.',
      empty: 'No localizations were found in the result file.',
      webgl: 'This browser does not support WebGL 2. Update the browser or turn on hardware acceleration.',
      unknown: 'Something went wrong. Please try again.',
    },
  },
};
