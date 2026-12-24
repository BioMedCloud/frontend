import { MID } from '@/locales/check';
import { LockOutlined } from '@ant-design/icons';
import { ProFormDependency, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';

const PasswordConfirmation: React.FC<{
  name?: string;
  placeholder?: string;
}> = ({ name = 'password', placeholder }) => {
  const intl = useIntl();
  const passwordPattern =
    /^(?![A-z0-9]+$)(?=.[^%&',;=?$\x22])(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,20}$/;
  const passwordPatternMessage = intl.formatMessage({
    id: MID('component.passwordConfirmation.password.invalid'),
    defaultMessage:
      'Password should contain 8-20 characters and include uppercase and lowercase letters, numbers, and special symbols.',
  });

  if (!placeholder) {
    // eslint-disable-next-line no-param-reassign
    placeholder = intl.formatMessage({
      id: MID('component.passwordConfirmation.password.placeholder'),
      defaultMessage: 'Password',
    });
  }

  return (
    <>
      <ProFormText.Password
        name={name}
        fieldProps={{
          size: 'large',
          // 'off', 'nope', 'dontshow' and 'newpassword' don't work
          autoComplete: 'new-password',
          prefix: <LockOutlined />,
        }}
        placeholder={placeholder}
        rules={[
          {
            required: true,
            message: (
              <FormattedMessage
                id={MID('component.passwordConfirmation.password.required')}
                defaultMessage="Please enter {password}!"
                values={{
                  password: placeholder?.toLowerCase(),
                }}
              />
            ),
          },
          { pattern: passwordPattern, message: passwordPatternMessage },
        ]}
      />
      <ProFormDependency name={[name]}>
        {/* use the feature "Computed Property Names" from ES6 and rename the variable as `password` */}
        {({ [name]: password }) => (
          <ProFormText.Password
            // this field is unuseful for submission
            // setting name as undefined can exclude it in submission but that would disable validator
            name={'confirm_' + name}
            fieldProps={{
              size: 'large',
              autoComplete: 'new-password',
              prefix: <LockOutlined />,
            }}
            placeholder={intl.formatMessage(
              {
                id: MID('component.passwordConfirmation.confirmPassword.placeholder'),
                defaultMessage: 'Confirm {password}',
              },
              { password: placeholder?.toLowerCase() },
            )}
            rules={[
              {
                required: true,
                message: intl.formatMessage(
                  {
                    id: MID('component.passwordConfirmation.confirmPassword.required'),
                    defaultMessage: 'Please enter {password} again!',
                  },
                  { password: placeholder?.toLowerCase() },
                ),
              },
              {
                // check whether two passwords match
                validator: (rule, value) =>
                  new Promise<void>((resolve, reject) => {
                    if (password === value) {
                      resolve();
                    } else {
                      reject(
                        new Error(
                          intl.formatMessage({
                            id: MID('component.passwordConfirmation.confirmPassword.invalid'),
                            defaultMessage: 'Passwords do not match!',
                          }),
                        ),
                      );
                    }
                  }),
              },
            ]}
          />
        )}
      </ProFormDependency>
    </>
  );
};

export default PasswordConfirmation;
