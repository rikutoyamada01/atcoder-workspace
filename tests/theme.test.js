/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');
const Theme = require('../src/lib/theme');

const themeLoaderCode = fs.readFileSync(
  path.resolve(__dirname, '../src/content/theme-loader.js'),
  'utf8'
);

describe('Theme Resolution Module (src/lib/theme.js)', () => {
  test('normalizeThemeMode returns valid modes and defaults to light', () => {
    expect(Theme.normalizeThemeMode('light')).toBe('light');
    expect(Theme.normalizeThemeMode('dark')).toBe('dark');
    expect(Theme.normalizeThemeMode('auto')).toBe('auto');
    expect(Theme.normalizeThemeMode(undefined)).toBe('light');
    expect(Theme.normalizeThemeMode('invalid')).toBe('light');
  });

  test('normalizeDarkAtCoderPages defaults to true unless explicitly false', () => {
    expect(Theme.normalizeDarkAtCoderPages(undefined)).toBe(true);
    expect(Theme.normalizeDarkAtCoderPages(true)).toBe(true);
    expect(Theme.normalizeDarkAtCoderPages(false)).toBe(false);
  });

  test('resolveIsDark handles dark, light, auto, and unset fallback', () => {
    expect(Theme.resolveIsDark('dark', false, false)).toBe(true);
    expect(Theme.resolveIsDark('light', true, true)).toBe(false);
    expect(Theme.resolveIsDark('auto', true, false)).toBe(true);
    expect(Theme.resolveIsDark('auto', false, true)).toBe(false);
    // Unset falls back to external dark-mode detection (e.g. Dark Reader)
    expect(Theme.resolveIsDark(undefined, true, false)).toBe(false);
    expect(Theme.resolveIsDark(undefined, false, true)).toBe(true);
  });

  test('shouldDarkenAtCoderPage respects darkAtcoderPages toggle and never uses external fallback', () => {
    expect(Theme.shouldDarkenAtCoderPage('dark', true, false)).toBe(true);
    expect(Theme.shouldDarkenAtCoderPage('dark', undefined, false)).toBe(true);
    expect(Theme.shouldDarkenAtCoderPage('dark', false, false)).toBe(false);
    expect(Theme.shouldDarkenAtCoderPage('auto', true, true)).toBe(true);
    expect(Theme.shouldDarkenAtCoderPage('auto', false, true)).toBe(false);
    expect(Theme.shouldDarkenAtCoderPage('light', true, true)).toBe(false);
    expect(Theme.shouldDarkenAtCoderPage(undefined, true, true)).toBe(false);
  });
});

describe('Theme Loader Content Script (src/content/theme-loader.js)', () => {
  let onChangedListeners;
  let storedState;

  beforeEach(() => {
    document.documentElement.className = '';
    onChangedListeners = [];
    storedState = {};

    window.AtCoderWorkspaceTheme = Theme;
    window.AtCoderWorkspace = { Theme };

    global.chrome = {
      storage: {
        local: {
          get: jest.fn((keys, cb) => cb({ ...storedState })),
        },
        onChanged: {
          addListener: jest.fn((fn) => onChangedListeners.push(fn)),
        },
      },
    };
  });

  afterEach(() => {
    delete global.chrome;
    delete window.AtCoderWorkspaceTheme;
    delete window.AtCoderWorkspace;
  });

  test('applies and removes atcoder-workspace-dark class immediately on load and storage change', () => {
    storedState['settings:theme'] = 'dark';
    storedState['settings:dark_atcoder_pages'] = true;

    const script = document.createElement('script');
    script.textContent = themeLoaderCode;
    document.body.appendChild(script);

    expect(document.documentElement.classList.contains('atcoder-workspace-dark')).toBe(true);

    // Disable AtCoder page darkening while keeping dark mode active
    onChangedListeners.forEach((fn) =>
      fn({ 'settings:dark_atcoder_pages': { newValue: false } }, 'local')
    );
    expect(document.documentElement.classList.contains('atcoder-workspace-dark')).toBe(false);

    // Re-enable AtCoder page darkening
    onChangedListeners.forEach((fn) =>
      fn({ 'settings:dark_atcoder_pages': { newValue: true } }, 'local')
    );
    expect(document.documentElement.classList.contains('atcoder-workspace-dark')).toBe(true);

    // Switch back to light mode
    onChangedListeners.forEach((fn) => fn({ 'settings:theme': { newValue: 'light' } }, 'local'));
    expect(document.documentElement.classList.contains('atcoder-workspace-dark')).toBe(false);
  });
});

describe('Dark Mode CSS Coverage', () => {
  test('atcoder-dark.css scopes rules under html.atcoder-workspace-dark and protects diagrams', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/content/atcoder-dark.css'), 'utf8');
    expect(css).toMatch(/html\.atcoder-workspace-dark/);
    expect(css).toMatch(/#task-statement img/);
    expect(css).toMatch(/pre\.prettyprint/);
    expect(css).toMatch(/#vue-standings/);
    expect(css).toMatch(/\.insert-participant-box/);
    expect(css).toMatch(/\.info-card/);
    expect(css).toMatch(/#fixed-server-timer/);
    expect(css).toMatch(/\.ace_editor/);
    expect(css).toMatch(/\.select2-container\s+\.select2-selection--single/);
  });

  test('editor.css includes dark mode styles for toolbar and console panel', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/editor/editor.css'), 'utf8');
    expect(css).toMatch(/body\.vs-dark-theme\s+#toolbar/);
    expect(css).toMatch(/body\.vs-dark-theme\s+#console-panel/);
    expect(css).toMatch(/body\.vs-dark-theme\s+\.console-body/);
    expect(css).toMatch(/body\.vs-dark-theme\s+#console-slider-btn/);
  });

  test('options.css drives dark mode via html.dark-mode / body.dark-mode rather than prefers-color-scheme', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/options/options.css'), 'utf8');
    expect(css).toMatch(/html\.dark-mode/);
    expect(css).not.toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
  });
});
