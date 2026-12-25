import { MID } from '@/locales/check';
import type { ProColumns, ProSchemaValueEnumType } from '@ant-design/pro-components';
import {
  ProForm,
  ProFormCheckbox,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  StepsForm,
} from '@ant-design/pro-components';
import { Modal } from 'antd';
import React, { useEffect, useState } from 'react';
import { FormattedMessage, useIntl } from 'umi';
import algorithms from '../../algorithms.json';

const EnableValueEnum: Map<boolean, ProSchemaValueEnumType> = new Map<
  boolean,
  ProSchemaValueEnumType
>([
  [
    false,
    {
      text: <FormattedMessage id={MID('pages.configs.disabled')} defaultMessage="Disabled" />,
      status: 'Default',
    },
  ],
  [
    true,
    {
      text: <FormattedMessage id={MID('pages.configs.enabled')} defaultMessage="Enabled" />,
      status: 'Success',
    },
  ],
]);

type Parameter = {
  id: string;
  required: boolean;
  type: 'float' | 'int' | 'boolean';
  min?: number;
  max?: number;
  // The value must be an odd number.
  odd?: boolean;
};

export const TypeToParamColumns = (
  intl: IntlShape,
  algorithmType: API.AlgorithmType,
): ProColumns<API.ConfigItem>[] => {
  let params: Parameter[] = [];
  let alg = algorithms.find((alg) => alg.id === algorithmType);
  params = alg!.params! as Parameter[];

  const paramToColumn = ({ id, type }: Parameter): ProColumns<API.ConfigItem> => {
    const unitExists = !!intl.messages[`algorithms.${alg!.id}.params.${id}.unit`];
    const descExists = !!intl.messages[`algorithms.${alg!.id}.params.${id}.description`];
    return {
      title: (
        <>
          <FormattedMessage id={`algorithms.${alg!.id}.params.${id}.name`} defaultMessage={id} />
          {unitExists &&
            ' ' +
              `(${intl.formatMessage({
                id: `algorithms.${alg!.id}.params.${id}.unit`,
              })})`}
        </>
      ),
      dataIndex: ['content', id],
      hideInTable: true,
      // it seems valueType = 'checkbox' doesn't work
      valueEnum: type === 'boolean' ? EnableValueEnum : undefined,
      tooltip:
        descExists && intl.formatMessage({ id: `algorithms.${alg!.id}.params.${id}.description` }),
    };
  };
  return params.map(paramToColumn);
};

const modalWidth = 640;
const paramToFormField =
  (intl: IntlShape, algType: API.AlgorithmType, isHalfWidth: boolean) => (param: Parameter) => {
    if (param.type === 'boolean') {
      return (
        <ProFormCheckbox
          key={param.id}
          width="sm"
          name={param.id}
          label={
            <FormattedMessage
              id={`algorithms.${algType}.params.${param.id}.name`}
              defaultMessage={param.id}
            />
          }
          rules={param.required ? [{ required: true, message: `Required` }] : undefined}
        />
      );
    } else {
      const unitExists = !!intl.messages[`algorithms.${algType}.params.${param.id}.unit`];
      const descExists = !!intl.messages[`algorithms.${algType}.params.${param.id}.description`];
      return (
        <ProFormDigit
          // fix the warning 'Each child in a list should have a unique "key" prop.'
          key={param.id}
          width={isHalfWidth ? 'sm' : 'lg'}
          label={
            <FormattedMessage
              id={`algorithms.${algType}.params.${param.id}.name`}
              defaultMessage={param.id}
            />
          }
          name={param.id}
          min={param.min}
          max={param.max}
          tooltip={
            descExists &&
            intl.formatMessage({ id: `algorithms.${algType}.params.${param.id}.description` })
          }
          // Number of decimal places = 0 for integer
          fieldProps={{
            // conditionally add a field
            ...(param.type === 'int' && { precision: 0 }),
            ...(unitExists && {
              addonAfter: intl.formatMessage({
                id: `algorithms.${algType}.params.${param.id}.unit`,
              }),
            }),
          }}
          placeholder={
            // display range
            intl.formatMessage({
              id: MID('pages.configs.form.range'),
              defaultMessage: 'Range',
            }) +
            // use en dash for range
            ` ${param.min}\u2013${param.max}`
          }
          rules={[
            ...(param.required ? [{ required: true, message: `Required` }] : []),
            ...(param.odd
              ? [
                  {
                    validator: async (_: unknown, value?: number | null) => {
                      if (typeof value === 'number' && value % 2 === 0) {
                        throw new Error(intl.formatMessage({ id: MID('pages.configs.form.odd') }));
                      }
                    },
                  },
                ]
              : []),
          ]}
        />
      );
    }
  };

export type FormValueType = API.ConfigFields;

export type FormProps = {
  onCancel: (flag?: boolean, formVals?: FormValueType) => void;
  onSubmit: (values: FormValueType) => Promise<void>;
  modalOpen: boolean;
  // use Partial<> to allow initiating only part of the fields
  values?: Partial<API.ConfigFields>;
  title: React.ReactNode;
};

// Here flattenConfigFields and unflattenConfigFields are (approximately) inverse operations.
// They transform the data between the form (which uses a flat Record)
// and API.ConfigFields (which has a nested structure).
const flattenConfigFields = (values: Partial<API.ConfigFields>): Record<string, any> => {
  return { ...values };
};

const unflattenConfigFields = (values: Record<string, any>): API.ConfigFields => {
  const { name, description, type, ...params } = values;

  return {
    name,
    description,
    type,
    content: {
      type,
      ...params,
    },
  } as API.ConfigFields;
};

export const ConfigModalForm: React.FC<FormProps> = (props) => {
  const intl = useIntl();
  const AlgorithmTypeOptions = algorithms.map((alg) => {
    return {
      value: alg.id,
      label: intl.formatMessage({
        id: `algorithms.${alg.id}.name`,
      }),
    };
  });

  // Selected algorithm type is undefined when the form is empty or when user clears the algorithm type field.
  // Even when selected algorithm type is undefined, the last two </StepsForm.StepForm> components should remain,
  // in order for the progress header to show all the steps.
  const [currentAlgType, setCurrentAlgType] = useState<API.AlgorithmType | undefined>(
    props.values?.type as API.AlgorithmType | undefined,
  );

  // state is only initiated once and doesn't change when props change
  // therefore need to keep state in sync with props
  useEffect(() => {
    setCurrentAlgType(props.values?.type as API.AlgorithmType | undefined);
  }, [props.values]);

  let requiredParamFormFields: React.ReactNode[] = [];
  let optionalParamFormFields: React.ReactNode[] = [];

  if (currentAlgType) {
    const currentAlgParams = algorithms.find((alg) => alg.id === currentAlgType)
      ?.params as Parameter[];
    requiredParamFormFields = currentAlgParams
      .filter((param) => param.required)
      .map(paramToFormField(intl, currentAlgType, true));

    optionalParamFormFields = currentAlgParams
      .filter((param) => !param.required)
      .map(paramToFormField(intl, currentAlgType, false));
  }

  const flattenedValues = props.values && flattenConfigFields(props.values);

  return (
    // use Modal as outermost layer to utilize its `destroyOnClose` feature
    <Modal
      width={modalWidth}
      // bodyStyle is deprecated
      styles={{ body: { padding: '32px 40px 48px' } }}
      destroyOnClose
      title={props.title}
      open={props.modalOpen}
      // hide default footer, because StepsForm already has buttons
      footer={null}
      onCancel={() => {
        props.onCancel();
      }}
    >
      <StepsForm
        stepsProps={{
          size: 'small',
        }}
        onFinish={async (values) => {
          await props.onSubmit(unflattenConfigFields(values));
        }}
        // according to docs, "StepsForm inherits from Form.Provider", which has onFormChange
        onFormChange={(formName, info) => {
          // watch the change of config type
          if (info.changedFields[0].name[0] === 'type') {
            const newValue = info.changedFields[0].value;
            setCurrentAlgType(newValue);
          }
        }}
      >
        <StepsForm.StepForm
          // pass in all values (overkill)
          initialValues={flattenedValues}
          title={intl.formatMessage({
            id: MID('pages.configs.form.basicInfo'),
            defaultMessage: 'Basic Information',
          })}
        >
          <ProFormText
            rules={[
              {
                required: true,
              },
            ]}
            // width="md"
            name="name"
            label={intl.formatMessage({
              id: MID('pages.configs.fields.name.name'),
              defaultMessage: 'Name',
            })}
          />
          <ProFormTextArea
            // width="md"
            name="description"
            label={intl.formatMessage({
              id: MID('common.fields.description.name'),
              defaultMessage: 'Description',
            })}
          />
          <ProFormSelect
            name="type"
            label={intl.formatMessage({
              id: MID('common.fields.type.name'),
              defaultMessage: 'Type',
            })}
            options={AlgorithmTypeOptions}
            placeholder={intl.formatMessage({
              id: MID('common.fields.type.placeholder'),
              defaultMessage: 'Please select a type',
            })}
            rules={[{ required: true, message: 'Type is required' }]}
            showSearch // Enables search functionality, allowing users to filter options by typing keywords
            fieldProps={{
              optionFilterProp: 'label', // Specifies that the 'label' property of options is used for filtering search input
            }}
          />
        </StepsForm.StepForm>
        <StepsForm.StepForm
          initialValues={flattenedValues}
          title={intl.formatMessage({
            id: MID('pages.configs.form.requiredParameters'),
            defaultMessage: 'Required Parameters',
          })}
        >
          <ProForm.Group
          // use ProForm.Group for a more compact layout
          >
            {requiredParamFormFields}
          </ProForm.Group>
        </StepsForm.StepForm>
        <StepsForm.StepForm
          initialValues={flattenedValues}
          title={intl.formatMessage({
            id: MID('pages.configs.form.optionalParameters'),
            defaultMessage: 'Optional Parameters',
          })}
        >
          {optionalParamFormFields}
        </StepsForm.StepForm>
      </StepsForm>
    </Modal>
  );
};
