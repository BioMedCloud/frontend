import { Request, Response } from 'express';

const waitTime = (time: number = 100) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, time);
  });
};

const access_token_value = 'AccessTokenValue';
// only used by the mock API, not by any real account
const mock_password = process.env.TEST_USER_PASSWORD || 'mock-password';

export default {
  'GET /api/users/me': (req: Request, res: Response) => {
    if (req.headers.authorization !== `Bearer ${access_token_value}`) {
      res.status(401).send({
        data: {
          isLogin: false,
        },
        errorCode: '401',
        errorMessage: 'Please login!',
        success: false,
      });
      return;
    }
    res.send({
      name: 'John',
      id: '1',
      email: 'user@example.com',
    });
  },
  'POST /api/auth/token': async (req: Request, res: Response) => {
    const { username, password } = req.body;
    const email = username;
    await waitTime(2000);
    if (password === mock_password && email === 'user@example.com') {
      res.send({
        access_token: access_token_value,
      });
      return;
    }
    res.status(401).send({
      data: {},
      errorCode: '401',
      errorMessage: 'Login failed!',
      success: false,
    });
  },
  'POST /api/auth/logout': (req: Request, res: Response) => {
    res.send({
      message: 'logout successful',
    });
  },
};
