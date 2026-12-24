import PasswordCheck from '@/components/PasswordCheck';
import PasswordConfirmation from '@/components/PasswordConfirmation';
import { MID } from '@/locales/check';
import { changePassword } from '@/services/backend/users';
import { ModalForm, PageContainer, ProList } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Button, message } from 'antd';

const SecuritySettings: React.FC = () => {
  const intl = useIntl();

  const handleSubmit = async (values: API.ChangePasswordFields) => {
    try {
      await changePassword(values);
      message.success(
        intl.formatMessage({
          id: MID('pages.account.securitySettings.changePassword.success'),
          defaultMessage: 'Password changed successfully',
        }),
      );
      return true;
    } catch (error) {
      message.error(
        intl.formatMessage({
          id: MID('pages.account.securitySettings.changePassword.failure'),
          defaultMessage: 'Failed to change password',
        }),
      );
      // return false to keep the modal open; return true to close the modal
      return false;
    }
  };

  const dataSource = [
    {
      title: intl.formatMessage({
        id: MID('pages.account.securitySettings.accountPassword'),
        defaultMessage: 'Account Password',
      }),
      description: '',
      actions: [
        <ModalForm<API.ChangePasswordFields>
          key="changePassword"
          title={intl.formatMessage({
            id: MID('pages.account.securitySettings.changePassword.title'),
            defaultMessage: 'Change password',
          })}
          trigger={
            <Button type="link">
              {intl.formatMessage({
                id: MID('common.change'),
                defaultMessage: 'Change',
              })}
            </Button>
          }
          width={400}
          modalProps={{
            destroyOnClose: true,
          }}
          onFinish={handleSubmit}
        >
          <PasswordCheck
            name="old_password"
            placeholder={intl.formatMessage({
              id: MID('pages.account.securitySettings.oldPassword'),
              defaultMessage: 'Old password',
            })}
          />
          <PasswordConfirmation
            name="new_password"
            placeholder={intl.formatMessage({
              id: MID('pages.account.securitySettings.newPassword'),
              defaultMessage: 'New password',
            })}
          />
        </ModalForm>,
      ],
    },
  ];

  return (
    <PageContainer>
      <ProList
        dataSource={dataSource}
        metas={{
          title: {
            dataIndex: 'title',
          },
          description: {
            dataIndex: 'description',
          },
          actions: {
            dataIndex: 'actions',
          },
        }}
      ></ProList>
    </PageContainer>
  );
};

export default SecuritySettings;
