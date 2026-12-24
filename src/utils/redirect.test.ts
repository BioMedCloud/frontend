import { getSafeRedirect } from './redirect';

describe('getSafeRedirect', () => {
  it.each(['/', '/tasks', '/tasks/1/visualization?dim=3#a'])('accepts the path %s', (path) => {
    expect(getSafeRedirect(path)).toBe(path);
  });

  it.each([
    null,
    '',
    'tasks',
    'https://example.com',
    '//example.com/a',
    '/\\example.com',
    '/\t/example.com',
    'javascript:alert(1)',
  ])('rejects %j', (redirect) => {
    expect(getSafeRedirect(redirect)).toBe('/');
  });

  it('never returns something that is resolved to another site', () => {
    const { origin } = window.location;
    expect(new URL(getSafeRedirect('/.//example.com'), origin).origin).toBe(origin);
  });
});
