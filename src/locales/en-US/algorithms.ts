export default {
  mock: {
    name: 'Mock',
    params: {
      some_param: {
        name: 'Some parameter',
        description: 'This is the description of the parameter',
      },
      some_other_param: {
        name: 'Some other parameter',
      },
      yet_another_param: {
        name: 'Yet another parameter',
      },
    },
  },
  two_d_gaussian: {
    name: '2D Gaussian',
    params: {
      pixel_size: {
        name: 'Pixel size',
        description:
          'Size of one camera pixel in the sample, in micrometers. For example, 0.12 for 120 nm.',
        unit: 'µm',
      },
      psf_sigma: {
        name: 'Point spread function sigma',
        description: 'The width of point spread function modeled with Gaussian function',
        unit: 'pixel',
      },
      subregion_size: {
        name: 'Subregion size',
        description: 'Size for subregion cropping, an odd number',
        unit: 'pixel',
      },
      intensity_threshold: {
        name: 'Intensity threshold',
        description:
          'Intensity threshold for subregion cropping, only intensity above this value will be considered emitters',
      },
      distance_threshold: {
        name: 'Distance threshold',
        description:
          'Distance threshold for subregion cropping, emitters cropped would be away from each other by this number',
        unit: 'pixel',
      },
      amplify_factor: {
        name: 'Amplifying factor',
        description:
          'Amplifying factor between the raw data size and super-resolution data size. Suppose raw data is 256*256, amplify_factor=10, super-resolution image would be 2560*2560',
      },
      super_resolution_image_rendering_sigma: {
        name: 'Super-resolution rendering sigma',
        description:
          'Super-resolution data are emitter coordinates, image are rendered with Gaussian blob with size equal to this value',
        unit: 'pixel',
      },
      contrast_stretching_percentile: {
        name: 'Contrast stretching percentage',
        description:
          'To increase the contrast of the final image, more contrast when tuning this number smaller',
      },
    },
  },
  inspr_biplane: {
    name: 'INSPR Biplane',
    params: {
      pixel_size: {
        name: 'Pixel size',
        description: 'Camera pixel size in sample space.',
        unit: 'µm/pixel',
      },
      biplane_distance: {
        name: 'Biplane distance',
        description: 'Axial distance between the two imaging planes.',
        unit: 'µm',
      },
      gain: {
        name: 'Gain',
        description: 'Camera gain (ADU per photon).',
        unit: 'ADU/photon',
      },
      offset: {
        name: 'Offset',
        description: 'Camera baseline offset.',
        unit: 'ADU',
      },
      numerical_aperture: {
        name: 'Numerical aperture',
        description: 'Objective numerical aperture.',
      },
      emission_wavelength: {
        name: 'Emission wavelength',
        description: 'Fluorescence emission wavelength.',
        unit: 'µm',
      },
      refractive_index: {
        name: 'Immersion refractive index',
        description: 'Refractive index of the immersion medium.',
      },
      n_med: {
        name: 'Sample refractive index',
        description: 'Refractive index of the sample medium.',
      },
      false_positive_rate: {
        name: 'False positive rate',
        description: 'False positive rate used for emitter detection.',
      },
      subregion_size: {
        name: 'Subregion size',
        description: 'Patch size used for localization fitting.',
        unit: 'pixel',
      },
      subregion_size_model_generation: {
        name: 'Model subregion size',
        description: 'Patch size used for PSF model generation.',
        unit: 'pixel',
      },
      min_pixels: {
        name: 'Minimum pixels',
        description: 'Minimum connected pixels for emitter detection.',
      },
      max_pixels: {
        name: 'Maximum pixels',
        description: 'Maximum connected pixels for emitter detection.',
      },
      min_distance: {
        name: 'Minimum distance',
        description: 'Minimum distance between emitters.',
        unit: 'pixel',
      },
      batch_size: {
        name: 'Batch size',
        description: 'Number of frames processed per batch.',
      },
      amplify_factor: {
        name: 'Amplify factor',
        description: 'Upsampling factor used for super-resolution preview rendering.',
      },
      super_resolution_image_rendering_sigma: {
        name: 'SR rendering sigma',
        description: 'Gaussian blur sigma used when rendering the super-resolution preview image.',
      },
      contrast_stretching_percentile: {
        name: 'Contrast stretching percentile',
        description: 'Percentile used for contrast stretching in the preview image.',
        unit: '%',
      },
    },
  },
  resnet50: {
    name: 'ResNet-50',
    params: {
      batch_size: {
        name: 'Batch Size',
        description: 'Images per batch. Lower it if the GPU runs out of memory.',
      },
      gradcam_samples: {
        name: 'Grad-CAM Samples',
        description: 'Number of images rendered with Grad-CAM heat maps (0 = off).',
      },
    },
  },
  spleen_seg: {
    name: 'TotalSegmentator (spleen CT)',
    params: {
      preview_cases: {
        name: 'Preview Cases',
        description:
          'Number of CT images shown in the preview picture. It does not change the segmentation.',
      },
    },
  },
};
