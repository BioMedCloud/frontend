import BaseTable from '@/components/BaseTable';
import { MID } from '@/locales/check';
import { createFile, deleteFiles, getFiles, updateFile } from '@/services/backend/files';
import { PlusOutlined, createFromIconfontCN } from '@ant-design/icons';
import {
  ActionType,
  ModalForm,
  ProColumns,
  ProFormText,
  ProFormUploadButton,
  ProSchemaValueEnumType,
} from '@ant-design/pro-components';
import { FormattedMessage } from '@umijs/max';
import { Button, Flex, Progress, Segmented, Tag, message } from 'antd';
import byteSize from 'byte-size';
import React, { useRef, useState } from 'react';
import { useIntl } from 'umi';
import { DATETIME_FORMAT, encodeSort, useSearch } from '../utils';

type UploadFileLike = any;
type MultipartPart = { PartNumber: number; ETag: string };
type ResolvedCloudItem = {
  id: string;
  name: string;
  size?: number;
  mime_type?: string;
  web_view_link?: string;
};

const MyIcon = createFromIconfontCN({
  scriptUrl: '//at.alicdn.com/t/c/font_4469127_yp2vytr3vy.js',
});

export const DriveValueEnum: Record<API.Drive, ProSchemaValueEnumType> = {
  GOOGLE_DRIVE: {
    text: (
      <Flex gap="small">
        <MyIcon type="google-drive" />
        Google Drive
      </Flex>
    ),
  },
  ONEDRIVE: {
    text: (
      <Flex gap="small">
        <MyIcon type="onedrive" />
        OneDrive
      </Flex>
    ),
  },
  SHAREPOINT: {
    text: (
      <Flex gap="small">
        <MyIcon type="sharepoint" />
        SharePoint
      </Flex>
    ),
  },
  DROPBOX: {
    text: (
      <Flex gap="small">
        <MyIcon type="dropbox" />
        Dropbox
      </Flex>
    ),
  },
  S3: {
    text: (
      <Flex gap="small">
        <MyIcon type="s3" />
        S3
      </Flex>
    ),
  },
};

const PART_SIZE = 64 * 1024 * 1024;
const CONCURRENCY = 6;

const Files: React.FC = () => {
  const intl = useIntl();

  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [editRow, setEditRow] = useState<API.FileItem>();
  const [detailsRow, setDetailsRow] = useState<API.FileItem>();
  const detailsActionRef = useRef<ActionType>();
  const tableActionRef = useRef<ActionType>();

  const [newMode, setNewMode] = useState<'link' | 'dataset'>('link');

  const [uploadPct, setUploadPct] = useState<number>(0);
  const [uploading, setUploading] = useState<boolean>(false);

  const [zipFileList, setZipFileList] = useState<UploadFileLike[]>([]);
  const [uploadDesc, setUploadDesc] = useState<string>('');

  const [linkUrl, setLinkUrl] = useState<string>('');
  const [linkDesc, setLinkDesc] = useState<string>('');

  const getAccessToken = () => localStorage.getItem('access_token') || '';

  const apiFetch = async (url: string, init: RequestInit = {}) => {
    const token = getAccessToken();
    const headers = new Headers(init.headers || {});
    if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(url, { ...init, headers, credentials: 'include' });
  };

  // Business errors are JSON with the ID of a localized message, other errors are shown as they are.
  const toUploadError = (text: string) => {
    try {
      const { id } = JSON.parse(text);
      if (typeof id === 'string') return new Error(intl.formatMessage({ id: `error.${id}` }));
    } catch {
      // not JSON
    }
    return new Error(text);
  };

  const detectCloudDrive = (url?: string): API.Drive | undefined => {
    const value = (url || '').trim();

    if (/^https?:\/\/drive\.google\.com\//i.test(value)) {
      return 'GOOGLE_DRIVE';
    }
    if (
      /^https?:\/\/1drv\.ms\//i.test(value) ||
      /^https?:\/\/.*onedrive\.live\.com\//i.test(value)
    ) {
      return 'ONEDRIVE';
    }
    if (/^https?:\/\/.*dropbox\.com\//i.test(value)) {
      return 'DROPBOX';
    }

    return undefined;
  };

  const resolveCloudItems = async (body: { drive: API.Drive; url: string }) => {
    const resp = await apiFetch('/api/files/resolve-cloud-items', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      throw new Error((await resp.text()) || 'Failed to resolve cloud link');
    }
    return resp.json();
  };

  const importCloudItems = async (body: {
    drive: API.Drive;
    url: string;
    description?: string;
    selected_ids: string[];
  }) => {
    const resp = await apiFetch('/api/files/import-cloud-items', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      throw new Error((await resp.text()) || 'Failed to import cloud files');
    }
    return resp.json();
  };

  function xhrPutWithProgress(
    url: string,
    body: Blob,
    onProgress: (loaded: number) => void,
    signal?: AbortSignal,
  ): Promise<{ etag: string | null }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', url, true);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) onProgress(evt.loaded);
        else onProgress(Math.min(body.size, (evt as any).loaded || 0));
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const etagRaw = xhr.getResponseHeader('ETag') || xhr.getResponseHeader('etag');
          const etag = etagRaw ? etagRaw.replaceAll('"', '') : null;
          resolve({ etag });
        } else {
          reject(new Error(`PUT failed: ${xhr.status} ${xhr.responseText || ''}`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during PUT'));
      xhr.onabort = () => reject(new Error('Upload aborted'));

      if (signal) {
        if (signal.aborted) {
          xhr.abort();
          return;
        }
        const onAbort = () => xhr.abort();
        signal.addEventListener('abort', onAbort, { once: true });
      }

      xhr.send(body);
    });
  }

  async function multipartUpload(file: File, description?: string, onPct?: (pct: number) => void) {
    const initBodyWithDesc = JSON.stringify({
      filename: file.name,
      subdir: null,
      description: description || '',
    });

    let initResp = await apiFetch('/api/datasets/multipart/init', {
      method: 'POST',
      body: initBodyWithDesc,
    });

    if (!initResp.ok) {
      const txt = await initResp.text();
      if (description && (initResp.status === 400 || initResp.status === 422)) {
        initResp = await apiFetch('/api/datasets/multipart/init', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, subdir: null }),
        });
        if (!initResp.ok) throw new Error(await initResp.text());
      } else {
        throw toUploadError(txt);
      }
    }

    const { upload_id, key } = await initResp.json();

    const totalParts = Math.ceil(file.size / PART_SIZE) || 1;
    const partNumbers = Array.from({ length: totalParts }, (_, i) => i + 1);

    // Each URL is requested right before it is used, because URLs can expire during a long upload.
    const getPartUrl = async (partNumber: number): Promise<string> => {
      const resp = await apiFetch('/api/datasets/multipart/presign', {
        method: 'POST',
        body: JSON.stringify({ key, upload_id, part_numbers: [partNumber] }),
      });
      if (!resp.ok) throw new Error(await resp.text());
      const { urls } = await resp.json();
      const url = urls[String(partNumber)];
      if (!url) throw new Error(`Missing presigned url for part ${partNumber}`);
      return url;
    };

    const uploadedParts: MultipartPart[] = [];
    const perPartLoaded = new Map<number, number>();
    for (let i = 1; i <= totalParts; i++) perPartLoaded.set(i, 0);

    const updateTotalProgress = () => {
      let totalLoaded = 0;
      perPartLoaded.forEach((v) => (totalLoaded += v));
      const pct = Math.floor((totalLoaded / (file.size || 1)) * 100);
      onPct?.(Math.min(100, Math.max(0, pct)));
    };

    const queue = [...partNumbers];
    const abortController = new AbortController();

    const worker = async () => {
      while (queue.length) {
        const partNumber = queue.shift();
        if (!partNumber) return;

        const start = (partNumber - 1) * PART_SIZE;
        const end = Math.min(start + PART_SIZE, file.size);
        const blob = file.slice(start, end);

        const { etag } = await xhrPutWithProgress(
          await getPartUrl(partNumber),
          blob,
          (loaded) => {
            perPartLoaded.set(partNumber, loaded);
            updateTotalProgress();
          },
          abortController.signal,
        );

        if (!etag) throw new Error(`Missing ETag for part ${partNumber}`);
        uploadedParts.push({ PartNumber: partNumber, ETag: etag });
        perPartLoaded.set(partNumber, blob.size);
        updateTotalProgress();
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, totalParts) }, () => worker()));
    uploadedParts.sort((a, b) => a.PartNumber - b.PartNumber);

    const completeResp = await apiFetch('/api/datasets/multipart/complete', {
      method: 'POST',
      body: JSON.stringify({ key, upload_id, parts: uploadedParts }),
    });
    if (!completeResp.ok) throw new Error(await completeResp.text());

    onPct?.(100);
    return await completeResp.json();
  }

  const searchName = useSearch<API.FileItem>(tableActionRef);

  const handleEdit = async (fileId: string, fileFields: API.FileUpdateFields) => {
    const hide = message.loading(
      intl.formatMessage({ id: MID('common.editing'), defaultMessage: 'Saving edits' }),
    );
    try {
      const updatedFile = await updateFile({ id: fileId }, fileFields);
      hide();
      message.success(
        intl.formatMessage({ id: MID('common.editing.success'), defaultMessage: 'Saved edits' }),
      );
      return updatedFile;
    } catch (error) {
      hide();
      message.error(
        intl.formatMessage({
          id: MID('common.editing.failed'),
          defaultMessage: 'Saving failed, please try again',
        }),
      );
      return undefined;
    }
  };

  const fileColumns: ProColumns<API.FileItem>[] = [
    {
      title: <FormattedMessage id={MID('pages.files.fields.name.name')} defaultMessage="Name" />,
      dataIndex: 'name',
      render: (dom, entity) => (
        <a
          onClick={() => {
            setDetailsRow(entity);
          }}
        >
          {dom}
        </a>
      ),
      ...searchName.searchProps,
    },
    {
      title: (
        <FormattedMessage id={MID('common.fields.description.name')} defaultMessage="Description" />
      ),
      dataIndex: 'description',
      valueType: 'textarea',
    },
    {
      title: <FormattedMessage id={MID('pages.files.fields.url.name')} defaultMessage="URL" />,
      dataIndex: 'url',
      render: (_, entity) => {
        const url = entity.url;
        return (
          <a href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
        );
      },
      ellipsis: true,
      hideInTable: true,
    },
    {
      title: <FormattedMessage id={MID('pages.files.fields.tag.name')} defaultMessage="Tags" />,
      dataIndex: 'tags',
      render: (_, entity) => (
        <Flex gap="4px 0" wrap>
          {Array.isArray(entity.official_tags) &&
            entity.official_tags.map((officialTag, i) => (
              <Tag key={`official-${i}`} color="blue">
                <FormattedMessage id={'pages.files.fields.tag.' + officialTag} />
              </Tag>
            ))}
        </Flex>
      ),
    },
    {
      title: <FormattedMessage id={MID('pages.files.fields.size.name')} defaultMessage="Size" />,
      dataIndex: 'size',
      renderText: (text: string | undefined) => {
        byteSize.defaultOptions({
          units: 'iec',
          customUnits: {
            iec: [
              { from: 0, to: 1024, unit: 'Bytes' },
              { from: 1024, to: 1024 ** 2, unit: 'KB' },
              { from: 1024 ** 2, to: 1024 ** 3, unit: 'MB' },
              { from: 1024 ** 3, to: 1024 ** 4, unit: 'GB' },
              { from: 1024 ** 4, to: 1024 ** 5, unit: 'TB' },
            ],
          },
          toStringFn: function () {
            return `${this.value} ${this.unit}`;
          },
        });
        return text ? `${byteSize(Number(text))}` : undefined;
      },
    },
    {
      title: <FormattedMessage id={MID('common.createdAt')} defaultMessage="Created at" />,
      sorter: true,
      dataIndex: 'created_at',
      valueType: 'fromNow',
      fieldProps: { format: DATETIME_FORMAT },
    },
  ];

  const resetUploadState = () => {
    setZipFileList([]);
    setUploadPct(0);
    setUploading(false);
    setUploadDesc('');
    setLinkUrl('');
    setLinkDesc('');
  };

  const finishUpload = async () => {
    const hide = message.loading('Uploading...');
    setUploading(true);
    setUploadPct(0);

    try {
      const files: File[] = (zipFileList || [])
        .map((x) => x?.originFileObj as File)
        .filter(Boolean);

      if (!files.length) throw new Error('Please select .zip file(s)');

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        await multipartUpload(f, uploadDesc, (pct) => {
          const overall = Math.floor(((i + pct / 100) / files.length) * 100);
          setUploadPct(Math.min(100, Math.max(0, overall)));
        });
      }

      setUploadPct(100);
      hide();
      message.success('Zip uploaded');

      setCreateModalOpen(false);
      resetUploadState();
      tableActionRef.current?.reload();
      return true;
    } catch (e: any) {
      hide();
      message.error(e?.message || 'Upload failed');
      return false;
    } finally {
      setUploading(false);
    }
  };

  const finishLinkSubmit = async (fields: API.FileInputFields) => {
    const url = (linkUrl || '').trim();

    if (!url) {
      message.error('Please input a URL');
      return false;
    }

    const drive = detectCloudDrive(url);

    if (drive) {
      const hide = message.loading('Importing...');
      try {
        const resolved = await resolveCloudItems({ drive, url });
        const items: ResolvedCloudItem[] = resolved?.items || [];

        if (!items.length) {
          hide();
          message.error('No supported files found');
          return false;
        }

        await importCloudItems({
          drive,
          url,
          description: linkDesc,
          selected_ids: items.map((item) => item.id),
        });

        hide();
        message.success('Imported successfully');
        setCreateModalOpen(false);
        resetUploadState();
        tableActionRef.current?.reload();
        return true;
      } catch (e: any) {
        hide();
        message.error(e?.message || 'Import failed');
        return false;
      }
    }

    try {
      const success = await createFile({
        ...fields,
        url: linkUrl,
        description: linkDesc,
      });

      if (success) {
        setCreateModalOpen(false);
        resetUploadState();
        tableActionRef.current?.reload();
      }

      return true;
    } catch (e: any) {
      message.error(e?.message || 'Create failed');
      return false;
    }
  };

  return (
    <BaseTable<API.FileItem, API.getFilesParams>
      itemName={intl.formatMessage({ id: MID('pages.files.itemName'), defaultMessage: 'file' })}
      proTableProps={{
        toolBarRender: () => [
          <Button
            type="primary"
            key="primary"
            onClick={() => {
              setNewMode('link');
              resetUploadState();
              setCreateModalOpen(true);
            }}
          >
            <PlusOutlined /> New
          </Button>,
        ],
        request: async (params, sort) => {
          try {
            const { current, pageSize } = params;
            const sortStrings = encodeSort(sort);
            const response = await getFiles({
              current: current,
              page_size: pageSize,
              sort: sortStrings[0],
              name: searchName.searchText || undefined,
            });
            return { data: response.data, total: response.total, success: true };
          } catch (error) {
            return { data: [], total: 0, success: false };
          }
        },
      }}
      tableActionRef={tableActionRef}
      detailsRow={detailsRow}
      setDetailsRow={setDetailsRow}
      detailsActionRef={detailsActionRef}
      tableColumns={fileColumns}
      detailsColumns={fileColumns}
      setEditRow={setEditRow}
      deleteItems={deleteFiles}
    >
      <ModalForm<any>
        title={intl.formatMessage({
          id: MID('pages.files.createForm.title'),
          defaultMessage: 'New File',
        })}
        open={createModalOpen}
        width={720}
        modalProps={{
          destroyOnClose: true,
          onCancel: () => {
            setCreateModalOpen(false);
            resetUploadState();
          },
        }}
        onFinish={async (fields: API.FileInputFields) => {
          if (newMode === 'link') {
            return await finishLinkSubmit(fields);
          }
          return await finishUpload();
        }}
      >
        <div style={{ marginBottom: 12 }}>
          <Segmented
            value={newMode}
            onChange={(v) => setNewMode(v as 'link' | 'dataset')}
            options={[
              { label: 'URL', value: 'link' },
              { label: 'Upload Data', value: 'dataset' },
            ]}
          />
        </div>

        {newMode === 'link' ? (
          <>
            <ProFormText
              width="xl"
              name="url"
              label={intl.formatMessage({
                id: MID('pages.files.fields.url.name'),
                defaultMessage: 'URL',
              })}
              fieldProps={{
                value: linkUrl,
                onChange: (e) => setLinkUrl((e?.target?.value as string) || ''),
              }}
            />

            <ProFormText
              width="xl"
              name="description"
              label={intl.formatMessage({
                id: MID('common.fields.description.name'),
                defaultMessage: 'Description',
              })}
              fieldProps={{
                value: linkDesc,
                onChange: (e) => setLinkDesc((e?.target?.value as string) || ''),
              }}
            />
          </>
        ) : (
          <>
            <ProFormUploadButton
              name="zip"
              label="Zip file(s)"
              title="Select .zip"
              max={50}
              fieldProps={{
                accept: '.zip',
                multiple: true,
                beforeUpload: () => false,
                fileList: zipFileList,
                onChange: (info) => setZipFileList(info.fileList),
              }}
            />

            <ProFormText
              width="xl"
              label={intl.formatMessage({
                id: MID('common.fields.description.name'),
                defaultMessage: 'Description',
              })}
              fieldProps={{
                value: uploadDesc,
                onChange: (e) => setUploadDesc((e?.target?.value as string) || ''),
              }}
            />

            {uploading && (
              <div style={{ marginTop: 12 }}>
                <Progress percent={uploadPct} />
              </div>
            )}
          </>
        )}
      </ModalForm>

      <ModalForm<API.FileUpdateFields>
        title={intl.formatMessage({
          id: MID('pages.files.editForm.title'),
          defaultMessage: 'Edit File',
        })}
        open={!!editRow}
        width={640}
        modalProps={{ destroyOnClose: true, onCancel: () => setEditRow(undefined) }}
        initialValues={editRow}
        onFinish={async (fields: API.FileUpdateFields) => {
          const updatedFile = await handleEdit(editRow!.id, fields);
          if (updatedFile) {
            if (detailsRow && detailsRow.id === updatedFile.id) {
              setDetailsRow(updatedFile);
              detailsActionRef.current?.reload();
            }
            setEditRow(undefined);
            tableActionRef.current?.reload();
          }
          return true;
        }}
      >
        <ProFormText
          width="xl"
          name="name"
          label={intl.formatMessage({
            id: MID('pages.files.fields.name.name'),
            defaultMessage: 'Name',
          })}
        />
        <ProFormText
          width="xl"
          name="description"
          label={intl.formatMessage({
            id: MID('common.fields.description.name'),
            defaultMessage: 'Description',
          })}
        />
      </ModalForm>
    </BaseTable>
  );
};

export default Files;
