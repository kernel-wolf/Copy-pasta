const STORAGE_KEY = 'disabledSites';
const TAB_SWITCH_KEY = 'hideTabSwitchSites';

const badge = document.getElementById('status-badge');
const domainEl = document.getElementById('domain');
const toggle = document.getElementById('enabled-toggle');
const tabSwitchToggle = document.getElementById('tab-switch-toggle');
const copyButton = document.getElementById('copy-all');
const pasteEditorButton = document.getElementById('paste-editor');
const feedback = document.getElementById('feedback');
const pausedSection = document.getElementById('paused-section');
const pausedList = document.getElementById('paused-list');

let activeTab = null;
let disabledSites = [];
let hideTabSwitchSites = [];
let hostname = '';

function matchesSite(list) {
  return (list || []).some((site) => hostname === site || hostname.endsWith('.' + site));
}

function setFeedback(message, isError = false) {
  feedback.textContent = message || '';
  feedback.classList.toggle('error', !!isError);
}

function renderStatus() {
  const enabled = !matchesSite(disabledSites);
  toggle.checked = enabled;
  toggle.disabled = !activeTab;
  tabSwitchToggle.checked = matchesSite(hideTabSwitchSites);
  tabSwitchToggle.disabled = !activeTab;
  copyButton.disabled = !activeTab;
  pasteEditorButton.disabled = !activeTab;
  badge.textContent = enabled ? 'Active' : 'Paused';
  badge.classList.toggle('paused', !enabled);
}

function renderPausedSites() {
  pausedList.replaceChildren();
  pausedSection.hidden = disabledSites.length === 0;
  for (const site of disabledSites) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = site;
    label.title = site;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Resume';
    remove.addEventListener('click', () => resumeSite(site));
    li.append(label, remove);
    pausedList.appendChild(li);
  }
}

async function saveSites() {
  await chrome.storage.local.set({ [STORAGE_KEY]: disabledSites });
  renderStatus();
  renderPausedSites();
}

function pauseSite() {
  if (!disabledSites.includes(hostname)) disabledSites.push(hostname);
  saveSites();
}

function resumeSite(site) {
  disabledSites = disabledSites.filter(
    (entry) => entry !== site && !site.endsWith('.' + entry)
  );
  saveSites();
}

async function copyAllText() {
  setFeedback('');
  copyButton.disabled = true;
  try {
    let result;
    try {
      result = await chrome.tabs.sendMessage(activeTab.id, { type: 'copyAllText' });
    } catch (_) {
      // Content script may not be present on an already-open tab.
      const injected = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => {
          const text = (
            (document.body && (document.body.innerText || document.body.textContent)) || ''
          ).trim();
          if (!text) return { ok: false, error: 'No text found on this page.' };
          return navigator.clipboard.writeText(text)
            .then(() => ({ ok: true, length: text.length }))
            .catch(() => ({ ok: false, error: 'Could not access the clipboard.' }));
        }
      });
      result = injected && injected[0] && injected[0].result;
    }
    if (result && result.ok) {
      setFeedback(`Copied ${result.length} characters.`);
    } else {
      setFeedback((result && result.error) || 'Could not copy page text.', true);
    }
  } catch (error) {
    setFeedback(error.message || String(error), true);
  } finally {
    copyButton.disabled = !activeTab;
  }
}

async function pasteIntoEditor() {
  setFeedback('');
  pasteEditorButton.disabled = true;
  try {
    let text = '';
    if (navigator.clipboard && navigator.clipboard.readText) {
      try {
        text = await navigator.clipboard.readText();
      } catch (_) {
        // Fall back to the last text copied on this page.
      }
    }
    if (!text) {
      const last = await chrome.tabs
        .sendMessage(activeTab.id, { type: 'getLastCopied' })
        .catch(() => null);
      text = (last && last.text) || '';
    }
    if (!text) {
      setFeedback('Clipboard is empty. Copy some code first.', true);
      return;
    }
    const result = await chrome.tabs.sendMessage(activeTab.id, {
      type: 'injectText',
      text
    });
    if (result && result.ok) {
      setFeedback(`Inserted ${result.length} characters.`);
    } else {
      setFeedback((result && result.error) || 'Could not paste into the editor.', true);
    }
  } catch (error) {
    setFeedback(error.message || String(error), true);
  } finally {
    pasteEditorButton.disabled = !activeTab;
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab && tab.url ? tab : null;
  let parsed = null;
  if (activeTab) {
    try {
      const url = new URL(activeTab.url);
      if (url.protocol === 'http:' || url.protocol === 'https:') parsed = url;
    } catch (_) {
      parsed = null;
    }
  }
  if (!parsed) {
    activeTab = null;
    domainEl.textContent = 'Open a web page to use Copy Pasta.';
    renderStatus();
    return;
  }

  hostname = parsed.hostname;
  domainEl.textContent = hostname;
  const stored = await chrome.storage.local.get([STORAGE_KEY, TAB_SWITCH_KEY]);
  disabledSites = stored[STORAGE_KEY] || [];
  hideTabSwitchSites = stored[TAB_SWITCH_KEY] || [];
  renderStatus();
  renderPausedSites();
}

toggle.addEventListener('change', () => {
  if (toggle.checked) resumeSite(hostname);
  else pauseSite();
});

tabSwitchToggle.addEventListener('change', () => {
  if (tabSwitchToggle.checked) {
    if (!hideTabSwitchSites.includes(hostname)) hideTabSwitchSites.push(hostname);
  } else {
    hideTabSwitchSites = hideTabSwitchSites.filter(
      (site) => site !== hostname && !hostname.endsWith('.' + site)
    );
  }
  chrome.storage.local.set({ [TAB_SWITCH_KEY]: hideTabSwitchSites });
});
copyButton.addEventListener('click', copyAllText);
pasteEditorButton.addEventListener('click', pasteIntoEditor);

init();
