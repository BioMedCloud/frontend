import 'expect-puppeteer';
import { login, logout } from './common';

// `describe` is for grouping tests
describe('Login', () => {
  // `it` is just an alias of `test`
  it('should display an error when logging in using a wrong password', async () => {
    // go to the page to be tested
    await page.goto(baseURL, { waitUntil: 'networkidle2' });

    // make sure the components are fully loaded
    await page.waitForSelector('#email');

    // fill the form
    await page.type('#email', 'user@example.com');
    await page.type('#password', 'wrong_password');

    // click "Login" button
    await expect(page).toClick('button', { text: 'Login' });

    // check displayed message
    await expect(page).toMatchTextContent('Incorrect email or password');

    // In each individual test, don't write `page.close()` or `browser.close()`,
    // because they will cause "Protocol error: Connection closed."
    // Jest-Puppeteer should handle such closing by default.
  });

  it('should login successfully', async () => {
    await login();
    await logout();
  });

  it('should go to Forgot Password page', async () => {
    await page.goto(baseURL, { waitUntil: 'networkidle2' });
    await page.waitForSelector('#email');

    // click the link to Forgot Password page and wait for navigating to a new page
    await Promise.all([expect(page).toClick('a', { text: 'Forgot' }), page.waitForNavigation()]);

    // assert that the new url is the url of Forgot Password page
    const currentUrl = await page.url();
    expect(currentUrl).toBe(`${baseURL}/user/forgot-password`);
  });
});
