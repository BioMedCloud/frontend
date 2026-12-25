declare namespace API {
  type AlgorithmType = 'mock' | 'two_d_gaussian' | 'inspr_biplane';

  type BodyLoginApiAuthTokenPost = {
    /** Grant Type */
    grant_type?: string | null;
    /** Username */
    username: string;
    /** Password */
    password: string;
    /** Scope */
    scope?: string;
    /** Client Id */
    client_id?: string | null;
    /** Client Secret */
    client_secret?: string | null;
  };

  type BusinessExceptionContent = {
    id: ErrorMessageId;
    showType: ErrorShowType;
  };

  type ChangePasswordFields = {
    /** Old Password */
    old_password: string;
    /** New Password */
    new_password: string;
  };

  type ConfigFields = {
    name: string;
    description?: string;
    type: AlgorithmType;
    pixel_size: number;
    psf_sigma: number;
    subregion_size?: number;
    intensity_threshold?: number;
    distance_threshold?: number;
    amplify_factor?: number;
    super_resolution_image_rendering_sigma?: number;
    contrast_stretching_percentile?: number;
  };

  type ConfigItem = {
    /** Created At */
    created_at: string;
    /** Updated At */
    updated_at: string;
    /** Name */
    name: string;
    /** Description */
    description?: string;
    /** Content */
    pixel_size: number;
    psf_sigma: number;
    /** Id */
    id: string;
    type: AlgorithmType;
  };

  type ConfigItemWithOwnerInfo = {
    /** Created At */
    created_at: string;
    /** Updated At */
    updated_at: string;
    /** Name */
    name: string;
    /** Description */
    description?: string;
    /** Content */
    content: InsprBiplaneConfigContent | MockConfigContent | TwoDGaussianConfigContent;
    /** Id */
    id: string;
    type: AlgorithmType;
    /** Owner Id */
    owner_id: string;
    /** Owner Name */
    owner_name: string;
  };

  type deleteConfigParams = {
    id: string;
  };

  type deleteConfigsParams = {
    id: string[];
  };

  type deleteFileParams = {
    id: string;
  };

  type deleteFilesParams = {
    id: string[];
  };

  type Drive = 'GOOGLE_DRIVE' | 'ONEDRIVE' | 'SHAREPOINT' | 'DROPBOX' | 'S3';

  type ErrorMessageId =
    | 'login_incorrect_credentials'
    | 'not_own_config'
    | 'not_own_file'
    | 'not_own_task'
    | 'incorrect_password'
    | 'invalid_token'
    | 'not_enough_permissions'
    | 'expired_verification_code'
    | 'invalid_verification_code'
    | 'email_already_registered'
    | 'invalid_file_url'
    | 'file_not_found'
    | 'config_task_incompatible'
    | 'invalid_task_type'
    | 'task_already_started'
    | 'task_not_started'
    | 'compute_not_allowed';

  type ErrorShowType = 'silent' | 'warn' | 'error' | 'notification' | 'redirect';

  type FileInputFields = {
    /** Description */
    description?: string;
    /** Url */
    url: string;
  };

  type FileItem = {
    /** Name */
    name: string;
    drive: Drive;
    /** Size */
    size: number;
    /** Description */
    description?: string;
    /** Url */
    url: string;
    /** Id */
    id: string;
    /** Created At */
    created_at: string;
    /** Official Tags */
    official_tags?: string[];
  };

  type FileUpdateFields = {
    /** Name */
    name: string;
    /** Description */
    description?: string;
  };

  type getAdminConfigsParams = {
    type?: AlgorithmType[];
    name?: string;
    current?: number;
    page_size?: number;
    sort?: string;
  };

  type getConfigsParams = {
    type?: AlgorithmType[];
    name?: string;
    current?: number;
    page_size?: number;
    sort?: string;
  };

  type getFilesParams = {
    name?: string;
    current?: number;
    page_size?: number;
    sort?: string;
  };

  type getTaskOutputFileParams = {
    id: string;
    file_path: string;
  };

  type getTasksParams = {
    type?: AlgorithmType[];
    name?: string;
    current?: number;
    page_size?: number;
    sort?: string;
  };

  type getUsersParams = {
    role?: Role[];
    name?: string;
    email?: string;
    current?: number;
    page_size?: number;
    sort?: string;
  };

  type HTTPValidationError = {
    /** Detail */
    detail?: ValidationError[];
  };

  type InsprBiplaneConfigContent = {
    /** Type */
    type: string;
    /** Pixel Size */
    pixel_size: number;
    /** Biplane Distance */
    biplane_distance: number;
    /** Gain */
    gain?: number | null;
    /** Offset */
    offset?: number | null;
    /** Numerical Aperture */
    numerical_aperture?: number;
    /** Emission Wavelength */
    emission_wavelength?: number;
    /** Refractive Index */
    refractive_index?: number;
    /** N Med */
    n_med?: number;
    /** False Positive Rate */
    false_positive_rate?: number;
    /** Subregion Size */
    subregion_size?: number;
    /** Subregion Size Model Generation */
    subregion_size_model_generation?: number;
    /** Min Pixels */
    min_pixels?: number;
    /** Max Pixels */
    max_pixels?: number;
    /** Min Distance */
    min_distance?: number;
    /** Batch Size */
    batch_size?: number;
    /** Amplify Factor */
    amplify_factor?: number;
    /** Super Resolution Image Rendering Sigma */
    super_resolution_image_rendering_sigma?: number;
    /** Contrast Stretching Percentile */
    contrast_stretching_percentile?: number;
  };

  type MockConfigContent = {
    /** Type */
    type: string;
    /** Some Param */
    some_param: number;
    /** Some Other Param */
    some_other_param?: number;
    /** Yet Another Param */
    yet_another_param?: number | null;
  };

  type PaginationListConfigItem_ = {
    /** Data */
    data: ConfigItem[];
    /** Total */
    total: number;
  };

  type PaginationListConfigItemWithOwnerInfo_ = {
    /** Data */
    data: ConfigItemWithOwnerInfo[];
    /** Total */
    total: number;
  };

  type PaginationListFileItem_ = {
    /** Data */
    data: FileItem[];
    /** Total */
    total: number;
  };

  type PaginationListTaskItem_ = {
    /** Data */
    data: TaskItem[];
    /** Total */
    total: number;
  };

  type PaginationListUserFull_ = {
    /** Data */
    data: UserFull[];
    /** Total */
    total: number;
  };

  type performTaskActionParams = {
    id: string;
    action: TaskAction;
  };

  type RegisFields = {
    /** Password */
    password: string;
    /** Name */
    name: string;
    /** Email */
    email: string;
    /** Verification Code */
    verification_code: string;
  };

  type ResetPasswordFields = {
    /** Password */
    password: string;
    /** Token */
    token: string;
  };

  type Role = 'USER' | 'ADMIN';

  type SuccessResponse = {
    /** Message */
    message: string;
  };

  type TaskAction = 'start' | 'terminate';

  type TaskFields = {
    /** Name */
    name: string;
    /** Description */
    description?: string;
    type: AlgorithmType;
    /** Config Id */
    config_id: string;
    /** Input File Id */
    input_file_id: string;
  };

  type TaskItem = {
    /** Created At */
    created_at: string;
    /** Updated At */
    updated_at: string;
    /** Name */
    name: string;
    /** Description */
    description?: string;
    type: AlgorithmType;
    /** Config Id */
    config_id: string;
    /** Input File Id */
    input_file_id: string;
    /** Id */
    id: string;
    state: TaskState;
    /** Progress */
    progress?: number | null;
  };

  type TaskOutputFile = {
    /** Url */
    url: string;
  };

  type TaskState =
    | 'CREATED'
    | 'SUBMITTED'
    | 'PENDING'
    | 'RUNNABLE'
    | 'STARTING'
    | 'RUNNING'
    | 'SUCCEEDED'
    | 'FAILED';

  type Token = {
    /** Access Token */
    access_token: string;
    /** Token Type */
    token_type: string;
  };

  type TwoDGaussianConfigContent = {
    /** Type */
    type: string;
    /** Psf Sigma */
    psf_sigma: number;
    /** Subregion Size */
    subregion_size?: number;
    /** Intensity Threshold */
    intensity_threshold?: number;
    /** Distance Threshold */
    distance_threshold?: number;
    /** Amplify Factor */
    amplify_factor?: number;
    /** Super Resolution Image Rendering Sigma */
    super_resolution_image_rendering_sigma?: number;
    /** Contrast Stretching Percentile */
    contrast_stretching_percentile?: number;
  };

  type updateConfigParams = {
    id: string;
  };

  type updateFileParams = {
    id: string;
  };

  type UserFull = {
    /** Created At */
    created_at: string;
    /** Updated At */
    updated_at: string;
    /** Name */
    name: string;
    /** Id */
    id: string;
    /** Email */
    email: string;
    role: Role;
  };

  type UserInfo = {
    /** Name */
    name: string;
    /** Id */
    id: string;
    /** Email */
    email: string;
    role: Role;
  };

  type ValidationError = {
    /** Location */
    loc: (string | number)[];
    /** Message */
    msg: string;
    /** Error Type */
    type: string;
  };
}
