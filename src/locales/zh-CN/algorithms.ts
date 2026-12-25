export default {
  mock: {
    name: '模拟',
    params: {
      some_param: {
        name: '某个参数',
        description: '这是这个参数的描述',
      },
      some_other_param: {
        name: '另外某个参数',
      },
      yet_another_param: {
        name: '又一个参数',
      },
    },
  },
  two_d_gaussian: {
    name: '二维高斯',
    params: {
      pixel_size: {
        name: '像素大小',
        description: '相机的一个像素在样品上的实际大小，单位是微米。例如 120 nm 填 0.12。',
        unit: '微米',
      },
      psf_sigma: {
        name: '点扩散函数 sigma',
        description: '使用高斯函数模拟的点扩散函数宽度',
        unit: '像素',
      },
      subregion_size: { name: '子区域大小', description: '子区域裁剪的大小，奇数', unit: '像素' },
      intensity_threshold: {
        name: '强度阈值',
        description: '用于子区域裁剪的强度阈值，仅超过该值的强度才会被视为发射体',
      },
      distance_threshold: {
        name: '距离阈值',
        description: '子区域裁剪的距离阈值，裁剪得到的发射体相互之间的距离应大于此值',
        unit: '像素',
      },
      amplify_factor: {
        name: '放大系数',
        description:
          '原始数据尺寸与超分辨率数据尺寸之间的放大系数。例如，若原始数据为 256×256 且放大系数为 10，则超分辨率图像将为 2560×2560',
      },
      super_resolution_image_rendering_sigma: {
        name: '超分辨率渲染 sigma',
        description: '超分辨率数据是发射体的坐标，图像使用大小为该值的高斯斑点进行渲染',
        unit: '像素',
      },
      contrast_stretching_percentile: {
        name: '对比度拉伸百分比',
        description: '用于提高最终图像的对比度；该值越小，对比度越高',
      },
    },
  },
  inspr_biplane: {
    name: 'INSPR 双平面定位',
    params: {
      pixel_size: {
        name: '像素尺寸',
        description: '相机在样品平面的像素尺寸。',
        unit: '微米/像素',
      },
      biplane_distance: {
        name: '双平面间距',
        description: '两个成像平面之间的轴向距离。',
        unit: '微米',
      },
      gain: {
        name: 'Gain',
        description: '相机增益(每光子的ADU值)。',
        unit: 'ADU/光子',
      },
      offset: {
        name: 'Offset',
        description: '相机基线偏移量。',
        unit: 'ADU',
      },
      numerical_aperture: {
        name: '数值孔径',
        description: '物镜的数值孔径。',
      },
      emission_wavelength: {
        name: '发射波长',
        description: '荧光发射波长。',
        unit: '微米',
      },
      refractive_index: {
        name: '浸没介质折射率',
        description: '物镜浸没介质的折射率。',
      },
      n_med: {
        name: '样品折射率',
        description: '样品介质的折射率。',
      },
      false_positive_rate: {
        name: '假阳性率',
        description: '用于荧光分子检测阈值计算的假阳性率。',
      },
      subregion_size: {
        name: '子区域大小',
        description: '用于定位拟合的图像小块尺寸，通常为奇数。',
        unit: '像素',
      },
      subregion_size_model_generation: {
        name: '模型子区域大小',
        description: '用于PSF模型生成的图像小块尺寸。',
        unit: '像素',
      },
      min_pixels: {
        name: '最小像素数',
        description: '判定为一个分子的最少连通像素数。',
      },
      max_pixels: {
        name: '最大像素数',
        description: '判定为一个分子的最大连通像素数。',
      },
      min_distance: {
        name: '最小间距',
        description: '不同分子之间的最小距离。',
        unit: '像素',
      },
      batch_size: {
        name: '批处理大小',
        description: '每批处理的帧数。',
      },
      amplify_factor: {
        name: '放大倍数',
        description: '用于生成超分辨率预览图的上采样倍数。',
      },
      super_resolution_image_rendering_sigma: {
        name: '超分辨渲染Sigma',
        description: '生成超分辨率预览图时使用的高斯模糊标准差。',
      },
      contrast_stretching_percentile: {
        name: '对比度拉伸百分位',
        description: '用于预览图对比度拉伸的百分位数。',
        unit: '%',
      },
    },
  },
  resnet50: {
    name: 'ResNet-50',
    params: {
      batch_size: {
        name: '批大小',
        description: '每批图像数量。显存不足时请调小。',
      },
      gradcam_samples: {
        name: '热力图数量',
        description: '生成 Grad-CAM 热力图的图像数量，0 表示不生成。',
      },
    },
  },
  spleen_seg: {
    name: 'TotalSegmentator（脾脏 CT）',
    params: {
      preview_cases: {
        name: '预览数量',
        description: '预览图中显示的 CT 数量，不影响分割结果。',
      },
    },
  },
};
