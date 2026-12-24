import { type JestPuppeteerConfig } from 'jest-environment-puppeteer';

// This configuration is intended for checking correctness of implementation of the project.
// Therefore, it should be fast and thus shouldn't show extra information.
const config: JestPuppeteerConfig = {
  launch: {
    args: ['--lang=en'],
  },
};

export default config;
