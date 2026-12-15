(function () {
  'use strict';

  const Theme =
    (typeof window !== 'undefined' && window.AtCoderWorkspaceTheme) ||
    (typeof window !== 'undefined' && window.AtCoderWorkspace && window.AtCoderWorkspace.Theme);

  if (!Theme) return;

  let currentThemeMode;
  let currentDarkAtCoderPages;

  /**
   * Applies or removes the dark mode class on <html>.
   */
  function applyPageTheme() {
    const shouldDarken = Theme.shouldDarkenAtCoderPage(
      currentThemeMode,
      currentDarkAtCoderPages,
      Theme.getSystemPrefersDark()
    );
    if (document.documentElement) {
      document.documentElement.classList.toggle(Theme.DARK_PAGE_CLASS, shouldDarken);
    }
  }

  /**
   * Loads theme settings from chrome.storage.local and applies immediately.
   */
  function loadAndApply() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get([Theme.THEME_STORAGE_KEY, Theme.DARK_ATCODER_PAGES_KEY], (res) => {
        currentThemeMode = res ? res[Theme.THEME_STORAGE_KEY] : undefined;
        currentDarkAtCoderPages = res ? res[Theme.DARK_ATCODER_PAGES_KEY] : undefined;
        applyPageTheme();
      });
    } else {
      applyPageTheme();
    }
  }

  // Listen for instant changes from options page or other tabs
  if (
    typeof chrome !== 'undefined' &&
    chrome.storage &&
    chrome.storage.onChanged &&
    typeof chrome.storage.onChanged.addListener === 'function'
  ) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName && areaName !== 'local') return;
      let updated = false;
      if (Object.prototype.hasOwnProperty.call(changes, Theme.THEME_STORAGE_KEY)) {
        currentThemeMode = changes[Theme.THEME_STORAGE_KEY].newValue;
        updated = true;
      }
      if (Object.prototype.hasOwnProperty.call(changes, Theme.DARK_ATCODER_PAGES_KEY)) {
        currentDarkAtCoderPages = changes[Theme.DARK_ATCODER_PAGES_KEY].newValue;
        updated = true;
      }
      if (updated) {
        applyPageTheme();
      }
    });
  }

  // Listen for OS color-scheme changes when theme is set to 'auto'
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      if (currentThemeMode === 'auto') {
        applyPageTheme();
      }
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleMediaChange);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(handleMediaChange);
    }
  }

  loadAndApply();

  window.AtCoderWorkspace = window.AtCoderWorkspace || {};
  window.AtCoderWorkspace.ThemeLoader = {
    refresh: loadAndApply,
    applyPageTheme,
  };
})();
