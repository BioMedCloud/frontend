import { setDefaultOptions } from 'expect-puppeteer';

// Modify default timeout for expect-puppeteer functions.
// Note that this setting will be automatically adjusted (upward) when `slowMo` is set,
// see this pull request: https://github.com/argos-ci/jest-puppeteer/pull/48.
setDefaultOptions({ timeout: 2 * 1000 });
