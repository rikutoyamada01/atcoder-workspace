(function () {
  'use strict';

  // Parse contest and task IDs from pathname
  const pathMatch = window.location.pathname.match(/\/contests\/([^/]+)\/tasks\/([^/]+)/);
  if (!pathMatch) return;

  const contestId = pathMatch[1];
  const problemId = pathMatch[2];

  let langSelect = null;
  let isEditorReady = false;
  let editorPort = null;
  const messageQueue = [];

  /**
   * Safely retrieves the language select element, binding change listener if newly found.
   * @returns {HTMLSelectElement|null}
   */
  function getLangSelect() {
    if (!langSelect) {
      langSelect = document.querySelector('select[name="data.LanguageId"]');
      if (langSelect) {
        langSelect.addEventListener('change', () => {
          notifyEditor({
            type: 'language-change',
            languageId: langSelect.value,
          });
          if (
            langSelect.value &&
            typeof chrome !== 'undefined' &&
            chrome.storage &&
            chrome.storage.local
          ) {
            chrome.storage.local.set({ 'settings:last_selected_language': langSelect.value });
          }
        });
      }
    }
    return langSelect;
  }

  /**
   * Initializes the workspace and coordinates modules.
   */
  function init() {
    getLangSelect();

    const layout = window.AtCoderWorkspace.Layout;
    if (!layout) {
      console.error('[AtCoder Workspace] Layout module not found!');
      return;
    }

    // Initialize layout; notify editor on resizing
    layout.init(() => {
      notifyEditor({ type: 'resize' });
    });

    setupMessageEvents();
    checkPendingSubmission();
  }

  /**
   * Binds communication events between the extension background/editor page and host AtCoder page.
   */
  function setupMessageEvents() {
    const layout = window.AtCoderWorkspace.Layout;
    const scraper = window.AtCoderWorkspace.Scraper;
    const runner = window.AtCoderWorkspace.Runner;
    const pendingPorts = new Map();
    let expectedBridgeId = null;

    const bindEditor = (bridgeId, port) => {
      if (bridgeId !== expectedBridgeId) return;
      if (editorPort && editorPort !== port) editorPort.disconnect();
      editorPort = port;
      isEditorReady = false;
      port.postMessage({ type: 'workspace-connected' });
    };

    // This browser-generated event identifies the managed iframe only. Commands
    // and data still travel exclusively through the authenticated runtime Port.
    window.addEventListener('message', (event) => {
      if (
        !event.isTrusted ||
        event.origin !== chrome.runtime.getURL('').replace(/\/$/, '') ||
        event.source !== layout.getIframe()?.contentWindow ||
        event.data?.type !== 'workspace-identify' ||
        typeof event.data.bridgeId !== 'string'
      )
        return;
      expectedBridgeId = event.data.bridgeId;
      const port = pendingPorts.get(expectedBridgeId);
      if (port) bindEditor(expectedBridgeId, port);
    });

    chrome.runtime.onConnect.addListener((port) => {
      if (port.name !== 'workspace-editor' || port.sender?.id !== chrome.runtime.id) return;
      port.onMessage.addListener((data) => {
        if (data?.type === 'workspace-identify' && typeof data.bridgeId === 'string') {
          pendingPorts.set(data.bridgeId, port);
          bindEditor(data.bridgeId, port);
        } else if (editorPort === port) {
          handleEditorMessage({ data });
        }
      });
      port.onDisconnect.addListener(() => {
        // Read lastError here so Chrome does not report an unchecked disconnect error.
        void chrome.runtime.lastError;
        for (const [bridgeId, pending] of pendingPorts) {
          if (pending === port) pendingPorts.delete(bridgeId);
        }
        if (editorPort === port) {
          editorPort = null;
          isEditorReady = false;
        }
      });
    });

    function detectExternalDarkMode() {
      const bodyBg = window.getComputedStyle(document.body).backgroundColor;
      const rgba = bodyBg.match(/[\d.]+/g);
      if (rgba && rgba.length >= 3 && (rgba.length < 4 || parseFloat(rgba[3]) > 0)) {
        const brightness =
          (parseInt(rgba[0], 10) * 299 +
            parseInt(rgba[1], 10) * 587 +
            parseInt(rgba[2], 10) * 114) /
          1000;
        return brightness < 125;
      }
      return false;
    }

    function resolveEditorIsDark(themeMode) {
      const Theme =
        window.AtCoderWorkspaceTheme || (window.AtCoderWorkspace && window.AtCoderWorkspace.Theme);
      if (Theme && typeof Theme.resolveIsDark === 'function') {
        return Theme.resolveIsDark(
          themeMode,
          Theme.getSystemPrefersDark(),
          detectExternalDarkMode()
        );
      }
      if (themeMode === 'dark') return true;
      if (themeMode === 'light') return false;
      if (themeMode === 'auto') {
        return (
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches
        );
      }
      return detectExternalDarkMode();
    }

    let currentThemeMode;

    if (
      typeof chrome !== 'undefined' &&
      chrome.storage &&
      chrome.storage.onChanged &&
      typeof chrome.storage.onChanged.addListener === 'function'
    ) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName && areaName !== 'local') return;
        if (Object.prototype.hasOwnProperty.call(changes, 'settings:theme')) {
          currentThemeMode = changes['settings:theme'].newValue;
          notifyEditor({
            type: 'theme-change',
            isDark: resolveEditorIsDark(currentThemeMode),
          });
        }
      });
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const handleMediaChange = () => {
        if (currentThemeMode === 'auto') {
          notifyEditor({
            type: 'theme-change',
            isDark: resolveEditorIsDark(currentThemeMode),
          });
        }
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleMediaChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(handleMediaChange);
      }
    }

    function handleEditorMessage(e) {
      if (!e.data || typeof e.data !== 'object') return;

      console.log(
        '[AtCoder Workspace] Content Script: Received message from iframe',
        e.data.type,
        e.data
      );

      switch (e.data.type) {
        case 'editor-ready':
          isEditorReady = true;
          while (messageQueue.length > 0) {
            const queuedMsg = messageQueue.shift();
            notifyEditor(queuedMsg);
          }
          if (!scraper) return;
          scraper.loadNavigationUrls(contestId, (prevUrl, nextUrl) => {
            const proceedWithTheme = (themeMode) => {
              currentThemeMode = themeMode;
              const isDark = resolveEditorIsDark(themeMode);

              // AtCoder language selection element helper logic (with retries)
              const sendConfigWithRetry = (retriesLeft) => {
                const currentLangSelect = getLangSelect();
                const selectedLanguageId = currentLangSelect ? currentLangSelect.value : null;

                const options = [];
                if (currentLangSelect) {
                  currentLangSelect.querySelectorAll('option').forEach((opt) => {
                    options.push({
                      value: opt.value,
                      text: opt.textContent,
                    });
                  });
                }

                if (
                  (!currentLangSelect || !selectedLanguageId || options.length === 0) &&
                  retriesLeft > 0
                ) {
                  console.log(
                    '[AtCoder Workspace] Language selection or options empty, retrying in 100ms...'
                  );
                  setTimeout(() => sendConfigWithRetry(retriesLeft - 1), 100);
                  return;
                }

                const sendConfig = (finalLangId) => {
                  notifyEditor({
                    type: 'init-config',
                    contestId,
                    problemId,
                    selectedLanguageId: finalLangId,
                    languages: options,
                    prevUrl,
                    nextUrl,
                    isDark,
                  });
                };

                if (
                  !selectedLanguageId &&
                  typeof chrome !== 'undefined' &&
                  chrome.storage &&
                  chrome.storage.local
                ) {
                  chrome.storage.local.get(['settings:last_selected_language'], (res) => {
                    const lastLang = res['settings:last_selected_language'];
                    const existsInOptions = options.some((opt) => opt.value === lastLang);
                    const finalLangId =
                      lastLang && existsInOptions
                        ? lastLang
                        : options.length > 0
                          ? options[0].value
                          : null;

                    // Update the native select element as well
                    if (
                      finalLangId &&
                      currentLangSelect &&
                      currentLangSelect.value !== finalLangId
                    ) {
                      currentLangSelect.value = finalLangId;
                      currentLangSelect.dispatchEvent(new Event('change'));
                    }

                    sendConfig(finalLangId);
                  });
                } else {
                  const finalLangId =
                    selectedLanguageId || (options.length > 0 ? options[0].value : null);
                  sendConfig(finalLangId);
                }
              };

              sendConfigWithRetry(10);
            };

            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
              chrome.storage.local.get(['settings:theme'], (res) => {
                proceedWithTheme(res ? res['settings:theme'] : undefined);
              });
            } else {
              proceedWithTheme(undefined);
            }
          });
          break;

        case 'update-language': {
          const currentLangSelect = getLangSelect();
          if (currentLangSelect && e.data.languageId) {
            currentLangSelect.value = e.data.languageId;
            currentLangSelect.dispatchEvent(new Event('change'));
          }
          break;
        }

        case 'navigate':
          if (e.data.url) {
            window.location.href = e.data.url;
          }
          break;

        case 'submit-code':
          try {
            const submitter = window.AtCoderWorkspace.Submitter;
            if (!submitter) {
              notifyEditor({
                type: 'submit-error',
                message: '提出モジュールが見つかりません。',
              });
              break;
            }
            if (!e.data.code || !e.data.code.trim()) {
              notifyEditor({
                type: 'submit-error',
                message: '提出するコードを入力してください。',
              });
              break;
            }
            if (!e.data.languageId) {
              notifyEditor({
                type: 'submit-error',
                message: 'プログラミング言語が選択されていません。',
              });
              break;
            }

            notifyEditor({
              type: 'submit-start',
            });

            submitter.submit(contestId, problemId, e.data.languageId, e.data.code, (res) => {
              if (res.error) {
                notifyEditor({
                  type: 'submit-error',
                  message: res.error,
                });
              } else if (res.status === 'WAITING_CAPTCHA') {
                notifyEditor({
                  type: 'submit-captcha-waiting',
                  message: res.message,
                });
              } else if (res.isComplete) {
                notifyEditor({
                  type: 'submit-complete',
                  submissionId: res.submissionId,
                  status: res.status,
                  time: res.time,
                  memory: res.memory,
                  turnstileDebug: res.turnstileDebug,
                  isContestActive: isContestActive(),
                  contestId: contestId,
                  problemId: problemId,
                });

                if (res.status === 'AC') {
                  const currentPathMatch = window.location.pathname.match(
                    /\/contests\/([^/]+)\/tasks\/([^/]+)/
                  );
                  const currentProblemId = currentPathMatch ? currentPathMatch[2] : null;
                  if (problemId === currentProblemId) {
                    const select = document.getElementById('ac-status-select');
                    if (select && (select.value === 'unsolved' || !select.value)) {
                      select.value = 'self_ac';
                      select.dispatchEvent(new Event('change'));
                    }
                  }
                }
              } else {
                notifyEditor({
                  type: 'submit-status',
                  submissionId: res.submissionId,
                  status: res.status,
                  time: res.time,
                  memory: res.memory,
                  turnstileDebug: res.turnstileDebug,
                  contestId: contestId,
                  problemId: problemId,
                });
              }
            });
          } catch (err) {
            console.error('Submission execution failed:', err);
            notifyEditor({
              type: 'submit-error',
              message: '提出処理中にエラーが発生しました: ' + err.message,
            });
          }
          break;

        case 'fetch-latest-submission': {
          const mode = e.data.mode;

          const RUNTIME_MODE_MAP = {
            'python:codon': 'codon',
          };

          const LANGUAGE_MODE_MAP = {
            'c++': 'cpp',
            'clang++': 'cpp',
            'g++': 'cpp',
            c: 'c',
            gcc: 'c',
            clang: 'c',
            codon: 'codon',
            python: 'python',
            pypy: 'python',
            rust: 'rust',
            java: 'java',
            go: 'go',
            golang: 'go',
            nim: 'nim',
            zig: 'zig',
            d: 'd',
            dmd: 'd',
            gdc: 'd',
            ldc: 'd',
            julia: 'julia',
            dart: 'dart',
            lua: 'lua',
            haskell: 'haskell',
            javascript: 'javascript',
            'node.js': 'javascript',
            node: 'javascript',
            js: 'javascript',
            typescript: 'typescript',
            ts: 'typescript',
            ruby: 'ruby',
            crystal: 'crystal',
            'c#': 'csharp',
            csharp: 'csharp',
            mono: 'csharp',
            'f#': 'fsharp',
            fsharp: 'fsharp',
            php: 'php',
            kotlin: 'kotlin',
            swift: 'swift',
            scala: 'scala',
            elixir: 'elixir',
            clojure: 'clojure',
            perl: 'perl',
            raku: 'perl',
            r: 'r',
            rscript: 'r',
            scheme: 'scheme',
            gauche: 'scheme',
            lisp: 'scheme',
            'common lisp': 'scheme',
            sbcl: 'scheme',
            pascal: 'pascal',
            fpc: 'pascal',
            ocaml: 'ocaml',
            fortran: 'fortran',
            bash: 'shell',
            zsh: 'shell',
            sh: 'shell',
            shell: 'shell',
          };

          const getLanguageMode = (langText) => {
            if (!langText) return 'plaintext';
            const [head, rest = ''] = langText.toLowerCase().split('(');
            const lang = head.trim().replace(/[\s\d.]+$/, '');
            const runtime = rest.trim().split(/[\s)]/)[0];
            return RUNTIME_MODE_MAP[`${lang}:${runtime}`] || LANGUAGE_MODE_MAP[lang] || 'plaintext';
          };

          // Fetch user's submissions page
          fetch(`/contests/${contestId}/submissions/me?f.Task=${problemId}`)
            .then((res) => {
              if (!res.ok) throw new Error('Failed to fetch submissions list');
              return res.text();
            })
            .then((html) => {
              const parser = new DOMParser();
              const doc = parser.parseFromString(html, 'text/html');
              const rows = Array.from(doc.querySelectorAll('table tbody tr'));
              let foundSubmissionId = null;

              const currentLangSelect = getLangSelect();
              const selectedOption = currentLangSelect
                ? currentLangSelect.options[currentLangSelect.selectedIndex]
                : null;
              const selectedLanguageText = selectedOption ? selectedOption.textContent.trim() : '';

              for (const row of rows) {
                const cells = row.querySelectorAll('td');
                if (cells.length < 4) continue;

                const rowLanguageText = cells[3].textContent.trim();
                if (rowLanguageText === selectedLanguageText) {
                  const detailLink = Array.from(row.querySelectorAll('a')).find((a) => {
                    const href = a.getAttribute('href');
                    return href && href.match(/\/submissions\/\d+/);
                  });
                  if (detailLink) {
                    const href = detailLink.getAttribute('href');
                    const match = href.match(/\/submissions\/(\d+)/);
                    if (match) {
                      foundSubmissionId = match[1];
                      break;
                    }
                  }
                }
              }

              if (!foundSubmissionId) {
                // Fallback to match by language mode name (case-insensitive)
                for (const row of rows) {
                  const cells = row.querySelectorAll('td');
                  if (cells.length < 4) continue;
                  const rowLanguageText = cells[3].textContent.trim();
                  if (getLanguageMode(rowLanguageText) === mode) {
                    const detailLink = Array.from(row.querySelectorAll('a')).find((a) => {
                      const href = a.getAttribute('href');
                      return href && href.match(/\/submissions\/\d+/);
                    });
                    if (detailLink) {
                      const href = detailLink.getAttribute('href');
                      const match = href.match(/\/submissions\/(\d+)/);
                      if (match) {
                        foundSubmissionId = match[1];
                        break;
                      }
                    }
                  }
                }
              }

              if (!foundSubmissionId) {
                notifyEditor({ type: 'latest-submission-loaded', code: null, mode });
                return;
              }

              // Fetch submission details
              return fetch(`/contests/${contestId}/submissions/${foundSubmissionId}`)
                .then((res) => {
                  if (!res.ok) throw new Error('Failed to fetch submission details');
                  return res.text();
                })
                .then((detailHtml) => {
                  const detailParser = new DOMParser();
                  const detailDoc = detailParser.parseFromString(detailHtml, 'text/html');
                  const codeElem = detailDoc.getElementById('submission-code');
                  if (codeElem) {
                    const code = codeElem.textContent;
                    notifyEditor({ type: 'latest-submission-loaded', code, mode });
                  } else {
                    notifyEditor({ type: 'latest-submission-loaded', code: null, mode });
                  }
                });
            })
            .catch((err) => {
              console.warn('[AtCoder Workspace] Error fetching past submission:', err);
              notifyEditor({ type: 'latest-submission-loaded', code: null, mode });
            });
          break;
        }

        case 'run-tests':
          try {
            if (!e.data.languageId) {
              notifyEditor({
                type: 'test-error',
                message: 'プログラミング言語が選択されていません。',
              });
              break;
            }
            if (!e.data.code || !e.data.code.trim()) {
              notifyEditor({
                type: 'test-error',
                message: '実行するコードを入力してください。',
              });
              break;
            }
            if (!scraper || !runner) {
              notifyEditor({
                type: 'test-error',
                message: 'モジュール初期化エラーが発生しました。',
              });
              break;
            }

            // Extract sample test cases and merge with custom test cases
            const scrapeResult = scraper.extractSampleCases();
            const sampleCases = scrapeResult.cases || [];
            const customCases = Array.isArray(e.data.customCases)
              ? e.data.customCases.map((c) => ({
                  input: c.input || '',
                  expected: c.expected !== undefined ? c.expected : '',
                  name: c.name || '',
                  id: c.id,
                  isCustom: true,
                }))
              : [];

            if (sampleCases.length === 0 && customCases.length === 0 && scrapeResult.error) {
              notifyEditor({
                type: 'test-error',
                message: scrapeResult.error,
              });
              break;
            }

            if (scrapeResult.warning) {
              console.warn(`[AtCoder Workspace] ${scrapeResult.warning}`);
            }

            const allCases = [...sampleCases, ...customCases];
            if (allCases.length === 0) {
              notifyEditor({
                type: 'test-error',
                message: '実行可能なテストケースが見つかりませんでした。',
              });
              break;
            }

            notifyEditor({
              type: 'test-start',
              total: allCases.length,
            });

            runner.runSampleTests(
              contestId,
              e.data.code,
              e.data.languageId,
              allCases,
              (caseRes) => {
                notifyEditor({
                  type: 'test-case-result',
                  index: caseRes.index,
                  status: caseRes.status,
                  time: caseRes.time,
                  memory: caseRes.memory,
                  output: caseRes.output,
                  expected: caseRes.expected,
                  stderr: caseRes.stderr,
                  message: caseRes.message,
                  name: caseRes.name,
                  isCustom: caseRes.isCustom,
                });
              },
              () => {
                notifyEditor({ type: 'test-complete' });
              }
            );
          } catch (err) {
            console.error('Test execution failed:', err);
            notifyEditor({
              type: 'test-error',
              message: 'テスト実行中にエラーが発生しました: ' + err.message,
            });
          }
          break;
      }
    }
  }

  /**
   * Helper function to post messages to the editor iframe.
   * @param {Object} message
   */
  function notifyEditor(message) {
    if (!isEditorReady || !editorPort) {
      console.log(
        '[AtCoder Workspace] Content Script: Queueing message to iframe (editor not ready yet)',
        message.type,
        message
      );
      messageQueue.push(message);
      return;
    }

    if (editorPort) {
      console.log(
        '[AtCoder Workspace] Content Script: Sending message to iframe',
        message.type,
        message
      );
      editorPort.postMessage(message);
    } else {
      console.log(
        '[AtCoder Workspace] Content Script: Queueing message (iframe not available)',
        message.type,
        message
      );
      messageQueue.push(message);
    }
  }

  // Keyboard shortcut listener (Ctrl+J) to toggle console visibility
  window.addEventListener('keydown', (e) => {
    const layout = window.AtCoderWorkspace.Layout;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
      if (layout && layout.isOpen()) {
        const iframe = layout.getIframe();
        if (iframe && iframe.contentWindow) {
          e.preventDefault();
          notifyEditor({ type: 'toggle-console' });
        }
      }
    }
  });

  /**
   * Checks if the current contest is active/running.
   * @returns {boolean}
   */
  function isContestActive() {
    const timer = document.getElementById('contest-timer');
    if (!timer) return false;
    const text = timer.textContent.trim();
    if (
      !text ||
      text === '00:00:00' ||
      text.includes('終了') ||
      text.includes('Finished') ||
      text.includes('閉じる')
    ) {
      return false;
    }
    return true;
  }

  /**
   * Checks if there is a pending submission in storage and resumes polling if found.
   */
  function checkPendingSubmission() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;

    chrome.storage.local.get(['pending_submission'], (res) => {
      const pending = res.pending_submission;
      if (!pending) return;

      console.log(
        '[AtCoder Workspace] Found pending submission in storage. Resuming polling...',
        pending
      );

      const submitter = window.AtCoderWorkspace.Submitter;
      if (!submitter) {
        console.error('[AtCoder Workspace] Submitter module not found during resume!');
        return;
      }

      // Notify editor that we are resuming a background submission polling
      notifyEditor({
        type: 'pending-submit-status',
        problemId: pending.problemId,
        submissionId: pending.submissionId,
        status: 'WJ',
        time: '',
        memory: '',
      });

      submitter.poll(pending.contestId, pending.submissionId, (pollRes) => {
        if (pollRes.error) {
          notifyEditor({
            type: 'submit-error',
            message: pollRes.error,
          });
        } else if (pollRes.isComplete) {
          notifyEditor({
            type: 'pending-submit-complete',
            submissionId: pollRes.submissionId,
            contestId: pending.contestId,
            problemId: pending.problemId,
            languageId: pending.languageId,
            code: pending.code,
            status: pollRes.status,
            time: pollRes.time,
            memory: pollRes.memory,
            isContestActive: isContestActive(),
          });

          if (pollRes.status === 'AC' && pending.problemId === problemId) {
            const select = document.getElementById('ac-status-select');
            if (select && (select.value === 'unsolved' || !select.value)) {
              select.value = 'self_ac';
              select.dispatchEvent(new Event('change'));
            }
          }
        } else {
          notifyEditor({
            type: 'pending-submit-status',
            contestId: pending.contestId,
            problemId: pending.problemId,
            submissionId: pollRes.submissionId,
            status: pollRes.status,
            time: pollRes.time,
            memory: pollRes.memory,
          });
        }
      });
    });
  }

  // Run initializer on document ready
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
