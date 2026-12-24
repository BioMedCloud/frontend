import { type JestPuppeteerConfig } from 'jest-environment-puppeteer';

// This configuration is intended for writing the tests or debugging.
// Therefore, it should show extra information.
const config: JestPuppeteerConfig = {
  launch: {
    // let us watch the testing process visually
    headless: false,
    // slow down operations to make them more visible
    slowMo: 50,
    // Use English as browser's language,
    // because the tests are targeted at English,
    // and the website's language setting follows the browser's.
    args: ['--lang=en'],
  },
};

export default config;
