export default {
  'layouts.userLayout.title': '生物医学图像分析云计算平台',
  login: {
    tab: '登录',
    success: '登录成功！',
    failure: '登录失败，请重试！',
    rememberMe: '自动登录',
    forgotPassword: '忘记密码？',
    register: '现在注册',
  },
  logout: {
    success: '退出登录成功！',
    failure: '退出登录失败！',
  },
  register: {
    login: '现在登录',
    tab: '注册',
    name: {
      placeholder: '用户名',
      required: '请输入用户名！',
    },
    verificationCode: {
      placeholder: '验证码',
      get: '获取验证码',
      send: {
        success: '验证码已发送至',
        failure: '验证码发送失败',
      },
      resend: '重新发送',
      required: '请输入验证码！',
    },
    submit: '注册',
    success: '注册成功！',
    failure: '注册失败，请重试！',
  },
  'forgot-password': {
    tab: '重置密码',
    info: '请输入您的账户所绑定的邮箱，我们会向其发送重置密码的链接',
    submit: '发送重置密码邮件',
    success: '重置密码链接已发送至',
    failure: '重置密码链接发送失败',
    'info.success': '请检查您的收件箱中用于重置密码的邮件',
    return: '返回登录页面',
  },
  'reset-password': {
    tab: '修改密码',
    submit: '确认修改',
    success: '修改密码成功',
    failure: '修改密码失败',
  },
  'authPage.or': '或',
  'welcome.link': '欢迎使用',
  'welcome.alertMessage': '更快更强的重型组件，已经发布。',
  'admin.subPage.title': ' 这个页面只有 admin 权限才能查看',
  'admin.subPage.alertMessage': 'umi ui 现已发布，欢迎使用 npm run ui 启动体验。',
  '403.subTitle': '很抱歉，您无权访问该页面。',
  '404.subTitle': '很抱歉，您要访问的页面不存在。',
  configs: {
    itemName: '配置',
    'createForm.title': '新建配置',
    'editForm.title': '修改配置',
    form: {
      basicInfo: '基本信息',
      requiredParameters: '必填参数',
      optionalParameters: '选填参数',
      range: '范围',
    },
    fields: {
      name: {
        name: '名称',
      },
    },
    untitled: '未命名配置',
    disabled: '关闭',
    enabled: '开启',
  },
  account: {
    securitySettings: {
      accountPassword: '账户密码',
      changePassword: {
        title: '修改密码',
        success: '修改密码成功！',
        failure: '修改密码失败！',
      },
      oldPassword: '旧密码',
      newPassword: '新密码',
    },
  },
  users: {
    itemName: '用户',
    fields: {
      name: {
        name: '名字',
      },
      role: {
        name: '角色',
        valueEnum: {
          user: '用户',
          admin: '管理员',
        },
      },
    },
  },
  files: {
    itemName: '文件',
    'createForm.title': '新建文件',
    'editForm.title': '修改文件',
    fields: {
      url: {
        name: '链接',
      },
      name: {
        name: '文件名',
      },
      tag: {
        name: '标签',
        origin: {
          url: '来自链接',
        },
        drive: {
          GOOGLE_DRIVE: 'Google Drive',
          DROPBOX: 'Dropbox',
          ONEDRIVE: 'OneDrive',
            S3: 'Amazon S3 Storage',
        },
      },
      size: {
        name: '大小',
      },
    },
  },
  tasks: {
    itemName: '任务',
    fields: {
      name: {
        name: '任务名',
      },
      config: {
        name: '配置',
      },
      inputFile: {
        name: '输入文件',
      },
    },
    createForm: {
      title: '新建任务',
    },
  },
  visualization: {
    title: '定位结果可视化',
    open: '可视化',
    loading: '正在加载定位结果…',
    preparing: '正在准备显示…',
    count: '{count} 个定位点',
    retry: '重试',
    display: '显示',
    filters: '筛选',
    mode2d: '2D',
    mode3d: '3D',
    colorBy: '着色依据',
    colormap: '配色',
    density: '密度',
    low: '低',
    high: '高',
    pointSize: '点大小 (σ)',
    brightness: '亮度',
    zScale: 'Z 轴拉伸',
    hint2d: '拖动平移，滚轮缩放',
    hint3d: '拖动旋转，Shift + 拖动平移，滚轮缩放',
    zoomIn: '放大',
    zoomOut: '缩小',
    fit: '适应窗口',
    save: '保存为 PNG',
    saveFailed: '图片保存失败',
    fullscreen: '全屏',
    exitFullscreen: '退出全屏',
    sampled: '文件共有 {total} 个定位点，当前显示其中随机抽取的 {count} 个。',
    skipped: '已跳过 {count} 行没有有效坐标的数据。',
    field: {
      frame: '帧',
      z: '深度 Z',
      intensity: '强度',
      sigma: '横向定位精度',
    },
    summary: {
      type: '数据类型',
      shown: '显示的定位点',
      frames: '帧范围',
      extent: '范围',
    },
    error: {
      title: '无法显示结果',
      network: '结果文件下载失败。请检查网络后重试。如果一直失败，可能是存储服务没有允许本网站访问。',
      missing: '找不到结果文件，或下载链接已过期。较早的任务可能没有生成 coordinates.csv。',
      format: '不支持此 coordinates.csv 的格式。',
      empty: '结果文件中没有定位点。',
      webgl: '当前浏览器不支持 WebGL 2。请更新浏览器，或开启硬件加速。',
      unknown: '出现错误，请重试。',
    },
  },
};
