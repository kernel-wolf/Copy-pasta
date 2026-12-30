/*
 * Copy Pasta - extension-world bridge.
 * Reads the per-site setting, forwards it to the MAIN-world unblocker,
 * and handles popup requests.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'disabledSites';
  const STATE_MESSAGE = 'copy-pasta:state';

  function isDisabled(hostname, list) {
    return (list || []).some((site) =>
      hostname === site || hostname.endsWith('.' + site)
    );
  }

  function postState(enabled) {
    window.postMessage({ source: 'copy-pasta', type: STATE_MESSAGE, enabled }, '*');
  }

  async function getState() {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    const disabledSites = data[STORAGE_KEY] || [];
    const hostname = location.hostname;
    return { enabled: !isDisabled(hostname, disabledSites), hostname, disabledSites };
  }

  async function writeClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Fall back to execCommand below.
      }
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    if (!ok) throw new Error('Clipboard write was blocked.');
  }

  getState().then((state) => postState(state.enabled));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[STORAGE_KEY]) return;
    const list = changes[STORAGE_KEY].newValue || [];
    postState(!isDisabled(location.hostname, list));
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'getStatus') {
      getState().then(sendResponse);
      return true;
    }
    if (message.type === 'copyAllText') {
      (async () => {
        try {
          const text = (
            (document.body && (document.body.innerText || document.body.textContent)) || ''
          ).trim();
          if (!text) {
            sendResponse({ ok: false, error: 'No text found on this page.' });
            return;
          }
          await writeClipboard(text);
          sendResponse({ ok: true, length: text.length });
        } catch (error) {
          sendResponse({ ok: false, error: error.message || String(error) });
        }
      })();
      return true;
    }
    return false;
  });
})();
