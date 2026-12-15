(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.AtCoderWorkspaceTheme = api;
  root.AtCoderWorkspace = root.AtCoderWorkspace || {};
  root.AtCoderWorkspace.Theme = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const THEME_STORAGE_KEY = 'settings:theme';
  const DARK_ATCODER_PAGES_KEY = 'settings:dark_atcoder_pages';
  const VALID_THEMES = ['auto', 'light', 'dark'];
  const DEFAULT_THEME = 'light';
  const DEFAULT_DARK_ATCODER_PAGES = true;
  const DARK_PAGE_CLASS = 'atcoder-workspace-dark';

  /**
   * Normalizes a theme mode value to one of 'auto', 'light', or 'dark'.
   * @param {string|undefined|null} value
   * @returns {'auto'|'light'|'dark'}
   */
  function normalizeThemeMode(value) {
    return VALID_THEMES.includes(value) ? value : DEFAULT_THEME;
  }

  /**
   * Normalizes the dark_atcoder_pages flag (defaults to true).
   * @param {boolean|undefined|null} value
   * @returns {boolean}
   */
  function normalizeDarkAtCoderPages(value) {
    return value !== false;
  }

  /**
   * Checks whether the OS/browser currently prefers a dark color scheme.
   * @returns {boolean}
   */
  function getSystemPrefersDark() {
    try {
      return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    } catch (e) {
      return false;
    }
  }

  /**
   * Resolves whether dark mode should be active.
   * When themeMode is unset (undefined/null), falls back to fallbackExternalDark
   * so existing external dark-mode extensions (e.g. Dark Reader) keep working.
   *
   * @param {string|undefined|null} themeMode
   * @param {boolean} [systemPrefersDark]
   * @param {boolean} [fallbackExternalDark=false]
   * @returns {boolean}
   */
  function resolveIsDark(themeMode, systemPrefersDark, fallbackExternalDark = false) {
    if (themeMode === undefined || themeMode === null) {
      return Boolean(fallbackExternalDark);
    }
    if (themeMode === 'dark') {
      return true;
    }
    if (themeMode === 'auto') {
      return systemPrefersDark !== undefined ? Boolean(systemPrefersDark) : getSystemPrefersDark();
    }
    return false;
  }

  /**
   * Resolves whether AtCoder host pages themselves should be darkened.
   * Never uses external-dark fallback (if an external extension already darkened
   * AtCoder, we must not double-apply our own page CSS).
   *
   * @param {string|undefined|null} themeMode
   * @param {boolean|undefined|null} darkAtcoderPages
   * @param {boolean} [systemPrefersDark]
   * @returns {boolean}
   */
  function shouldDarkenAtCoderPage(themeMode, darkAtcoderPages, systemPrefersDark) {
    const isDark = resolveIsDark(themeMode, systemPrefersDark, false);
    return isDark && normalizeDarkAtCoderPages(darkAtcoderPages);
  }

  return {
    THEME_STORAGE_KEY,
    DARK_ATCODER_PAGES_KEY,
    VALID_THEMES,
    DEFAULT_THEME,
    DEFAULT_DARK_ATCODER_PAGES,
    DARK_PAGE_CLASS,
    normalizeThemeMode,
    normalizeDarkAtCoderPages,
    getSystemPrefersDark,
    resolveIsDark,
    shouldDarkenAtCoderPage,
  };
});
