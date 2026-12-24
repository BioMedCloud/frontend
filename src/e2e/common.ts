const TEST_USER_EMAIL = 'user@example.com';
// Defaults to the password of the mock API (mock/auth.ts).
// To test against a real backend, set it to the backend's TEST_ACCOUNT_PASSWORD.
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || 'mock-password';
const TEST_USER_NAME = 'User';

export async function login() {
  await page.goto(baseURL, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#email');
  await page.type('#email', TEST_USER_EMAIL);
  await page.type('#password', TEST_USER_PASSWORD);
  await Promise.all([page.waitForNavigation(), expect(page).toClick('button', { text: 'Login' })]);
}

export async function logout() {
  // XPath of the dropdown trigger displaying the user's name
  const XPathDropdownTrigger = `::-p-xpath(//div[contains(@class, 'ant-dropdown-trigger') and descendant::*[contains(text(), '${TEST_USER_NAME}')]])`;

  // wait for the dropdown trigger to appear and be visible
  await page.waitForSelector(XPathDropdownTrigger, { visible: true, timeout: 5000 });

  // hover over the dropdown trigger (no need to click)
  await page.hover(XPathDropdownTrigger);

  // wait for the dropdown menu items to appear and be interactable
  // According to this issue (https://github.com/puppeteer/puppeteer/issues/10072),
  // Page.click (or expect(Page).toClick) following Page.waitForSelector may run into error "Node is either not clickable or not an HTMLElement".
  // A suggestion proposed there is to use the reference that Page.waitForSelector returns.
  const logoutMenuItem = await page.waitForSelector(
    `::-p-xpath(//li[descendant::*[contains(text(), 'Logout')]])`,
    {
      visible: true,
      timeout: 5000,
    },
  );

  // click the menu item "Logout"
  await page.evaluate((element) => {
    (element as HTMLElement)?.click();
  }, logoutMenuItem);

  // check displayed message
  await expect(page).toMatchTextContent('Logout successful!');
}
