/*
 * Copy Pasta - extension-world bridge.
 * Reads the per-site setting, forwards it to the MAIN-world unblocker,
 * and handles popup requests.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'disabledSites';
  const TAB_SWITCH_KEY = 'hideTabSwitchSites';
  const STATE_MESSAGE = 'copy-pasta:state';

  let lastCopiedText = '';
  let lastEditable = null;

  function isDisabled(hostname, list) {
    return (list || []).some((site) =>
      hostname === site || hostname.endsWith('.' + site)
    );
  }

  function postState(state) {
    window.postMessage({
      source: 'copy-pasta',
      type: STATE_MESSAGE,
      enabled: state.enabled,
      hideTabSwitch: state.hideTabSwitch
    }, '*');
  }

  async function getState() {
    const data = await chrome.storage.local.get([STORAGE_KEY, TAB_SWITCH_KEY]);
    const disabledSites = data[STORAGE_KEY] || [];
    const hostname = location.hostname;
    return {
      enabled: !isDisabled(hostname, disabledSites),
      hideTabSwitch: isDisabled(hostname, data[TAB_SWITCH_KEY] || []),
      hostname,
      disabledSites
    };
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

  function isEditable(element) {
    if (!element) return false;
    if (element.isContentEditable) return true;
    const tag = element.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      return !/^(button|submit|reset|checkbox|radio|file|image|hidden|range)$/i.test(element.type);
    }
    return false;
  }

  function findEditor() {
    const active = document.activeElement;
    if (isEditable(active)) return active;
    if (lastEditable && lastEditable.isConnected && isEditable(lastEditable)) return lastEditable;
    return document.querySelector(
      'textarea, [contenteditable="true"], [contenteditable=""], input[type="text"]'
    );
  }

  function insertText(element, text) {
    element.focus();
    if (document.execCommand && document.execCommand('insertText', false, text)) return;

    if ('value' in element) {
      const descriptor = Object.getOwnPropertyDescriptor(
        element.constructor.prototype, 'value'
      );
      const next = (element.value || '') + text;
      if (descriptor && descriptor.set) descriptor.set.call(element, next);
      else element.value = next;
    } else {
      element.textContent = (element.textContent || '') + text;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function injectText(text) {
    const editor = findEditor();
    if (!editor) throw new Error('Click inside the code editor first, then try again.');
    insertText(editor, text);
    return { ok: true, length: text.length };
  }

  window.addEventListener('message', (event) => {
    if (!event.data || event.data.source !== 'copy-pasta') return;
    if (event.data.type === 'copy-pasta:copied' && typeof event.data.text === 'string') {
      lastCopiedText = event.data.text;
    }
  });

  document.addEventListener('focusin', (event) => {
    if (isEditable(event.target)) lastEditable = event.target;
  }, true);

  getState().then((state) => postState(state.enabled));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !(STORAGE_KEY in changes || TAB_SWITCH_KEY in changes)) return;
    getState().then(postState);
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'getStatus') {
      getState().then(sendResponse);
      return true;
    }
    if (message.type === 'getLastCopied') {
      sendResponse({ text: lastCopiedText });
      return false;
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
    if (message.type === 'injectText') {
      try {
        sendResponse(injectText(String(message.text || '')));
      } catch (error) {
        sendResponse({ ok: false, error: error.message || String(error) });
      }
      return false;
    }
    return false;
  });
})();
