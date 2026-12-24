import { MID } from '@/locales/check';
import { LockOutlined } from '@ant-design/icons';
import { ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';

const PasswordCheck: React.FC<{
  name?: string;
  placeholder?: string;
}> = ({ name = 'password', placeholder }) => {
  const intl = useIntl();

  return (
    <>
      <ProFormText.Password
        name={name}
        fieldProps={{
          size: 'large',
          prefix: <LockOutlined />,
        }}
        placeholder={
          placeholder ||
          intl.formatMessage({
            id: MID('component.passwordCheck.placeholder'),
            defaultMessage: 'Password',
          })
        }
        rules={[
          {
            required: true,
            message: (
              <FormattedMessage
                id={MID('component.passwordCheck.required')}
                defaultMessage="Please enter password!"
              />
            ),
          },
        ]}
      />
    </>
  );
};

export default PasswordCheck;
