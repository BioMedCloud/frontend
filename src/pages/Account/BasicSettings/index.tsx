import { MID } from '@/locales/check';
import type { ProFormInstance } from '@ant-design/pro-components';
import { PageContainer, ProForm, ProFormText } from '@ant-design/pro-components';
import { useIntl, useModel } from '@umijs/max';
import { Card, message } from 'antd';
import { useRef } from 'react';

type FormFields = {
  name: string;
  email: string;
};

const BasicSettings: React.FC = () => {
  const intl = useIntl();
  const { initialState } = useModel('@@initialState');
  const { currentUser } = initialState || {};

  const formRef = useRef<ProFormInstance<FormFields>>();

  return (
    <PageContainer>
      <Card bordered={false}>
        <ProForm<FormFields>
          onFinish={async () => {
            // Handle the basic info update logic here
            await formRef.current?.validateFields();
            message.success('Submitted successfully');
          }}
          formRef={formRef}
          formKey="account-form"
          initialValues={{
            name: currentUser?.name,
            email: currentUser?.email,
          }}
          // this page is mostly for display and the user rarely updates it, so don't auto focus on input
          autoFocusFirstInput={false}
          layout="vertical"
        >
          <ProFormText
            width="md"
            name="name"
            label={intl.formatMessage({
              id: MID('pages.users.fields.name.name'),
              defaultMessage: 'Name',
            })}
          />
          <ProFormText
            width="md"
            name="email"
            fieldProps={{ disabled: true }}
            label={intl.formatMessage({
              id: MID('common.email.name'),
              defaultMessage: 'Email',
            })}
          />
        </ProForm>
      </Card>
    </PageContainer>
  );
};

export default BasicSettings;
