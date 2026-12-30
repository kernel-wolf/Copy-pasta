/*
 * Copy Pasta - page-world unblocker.
 * Runs at document_start in the MAIN world so that page scripts cannot
 * register copy/paste blocking listeners before us.
 */
(() => {
  'use strict';

  if (window.__copyPastaUnblockerLoaded) return;
  window.__copyPastaUnblockerLoaded = true;

  const STYLE_ID = 'copy-pasta-unblock-style';
  const STATE_MESSAGE = 'copy-pasta:state';
  const BLOCKED_EVENTS = new Set([
    'copy', 'cut', 'paste', 'contextmenu', 'selectstart', 'dragstart', 'select'
  ]);
  const BLOCKED_ATTRS = [
    'oncopy', 'oncut', 'onpaste', 'oncontextmenu', 'onselectstart', 'ondragstart', 'onselect'
  ];
  // Page handlers on mouse events that explicitly clear the selection or
  // force user-select:none are stripped, while normal UI handlers stay intact.
  const SELECTION_BLOCK_PATTERN = /removeAllRanges|\.empty\s*\(|userSelect|user-select/i;
  const MOUSE_EVENTS = new Set(['mousedown', 'mouseup', 'click']);
  const PASTE_ENFORCEMENT_EVENTS = new Set([
    'keydown', 'keyup', 'beforeinput', 'input', 'drop', 'focus', 'focusin'
  ]);
  const PASTE_ENFORCEMENT_PATTERN =
    /(?:(?:paste|clipboard)[^;]{0,100}(?:not\s+allowed|not\s+permitted|block|den|disable|forbid|reject|prevent|toast|alert|warn))|(?:(?:not\s+allowed|not\s+permitted|block|den|forbid|reject)[^;]{0,100}(?:paste|clipboard))|insertFromPaste/i;
  const TAB_WATCH_EVENTS = new Set([
    'visibilitychange', 'webkitvisibilitychange', 'blur', 'focusout',
    'pagehide', 'mouseleave', 'mouseout'
  ]);
  const SHORTCUT_KEYS = new Set(['c', 'v', 'x', 'a']);

  // Repeated :not(#id) bumps specificity so page !important rules lose.
  const STYLE_CSS = `
    html body *:not(#__cp_a):not(#__cp_b),
    html body *:not(#__cp_a):not(#__cp_b)::before,
    html body *:not(#__cp_a):not(#__cp_b)::after {
      user-select: text !important;
      -webkit-user-select: text !important;
      -moz-user-select: text !important;
      -ms-user-select: text !important;
      -webkit-touch-callout: default !important;
      -webkit-user-drag: auto !important;
    }
    html body input:not(#__cp_a):not(#__cp_b),
    html body textarea:not(#__cp_a):not(#__cp_b),
    html body [contenteditable]:not(#__cp_a):not(#__cp_b),
    html body [contenteditable]:not(#__cp_a):not(#__cp_b) *:not(#__cp_a):not(#__cp_b) {
      user-select: text !important;
      -webkit-user-select: text !important;
      -webkit-user-drag: auto !important;
    }
  `;

  const nativeAddEventListener = EventTarget.prototype.addEventListener;
  let enabled = true;
  let hideTabSwitch = false;
  let styleEl = null;
  let observer = null;

  function isShortcut(event) {
    return (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      SHORTCUT_KEYS.has((event.key || '').toLowerCase());
  }

  function shield(event) {
    if (!enabled) return;
    if (event.type === 'copy') {
      const text = (window.getSelection() || '').toString();
      if (text) {
        window.postMessage({ source: 'copy-pasta', type: 'copy-pasta:copied', text }, '*');
      }
    }
    // Stop the page's listeners (including inline on* handlers) from
    // cancelling the native clipboard / selection / context menu action.
    event.stopImmediatePropagation();
  }

  function shieldShortcut(event) {
    if (enabled && isShortcut(event)) {
      event.stopImmediatePropagation();
    }
  }

  function shieldPaste(event) {
    if (!enabled) return;
    if (event.type === 'beforeinput' || event.type === 'input') {
      if (!/paste|drop/i.test(event.inputType || '')) return;
    }
    if (event.type === 'drop') {
      const types = event.dataTransfer && event.dataTransfer.types;
      if (!types || !Array.from(types).some((type) => /text|html|uri/i.test(type))) return;
    }
    event.stopImmediatePropagation();
  }

  function shieldTabSwitch(event) {
    if (hideTabSwitch) event.stopImmediatePropagation();
  }

  function installTabVisibilitySpoof() {
    const pairs = [
      ['hidden', false],
      ['webkitHidden', false],
      ['visibilityState', 'visible'],
      ['webkitVisibilityState', 'visible']
    ];
    for (const [prop, fakeValue] of pairs) {
      const desc = Object.getOwnPropertyDescriptor(Document.prototype, prop);
      if (desc && desc.get) {
        Object.defineProperty(document, prop, {
          configurable: true,
          get: () => (hideTabSwitch ? fakeValue : desc.get.call(document))
        });
      }
    }
    const nativeHasFocus = document.hasFocus ? document.hasFocus.bind(document) : () => true;
    Object.defineProperty(document, 'hasFocus', {
      configurable: true,
      value: () => (hideTabSwitch ? true : nativeHasFocus())
    });

    // Block direct property assignment like window.onblur = fn / document.onvisibilitychange = fn.
    for (const [target, prop] of [
      [window, 'onblur'],
      [window, 'onfocusout'],
      [window, 'onpagehide'],
      [document, 'onvisibilitychange'],
      [document, 'onwebkitvisibilitychange']
    ]) {
      const desc = Object.getOwnPropertyDescriptor(target, prop);
      if (desc && desc.set) {
        Object.defineProperty(target, prop, {
          configurable: true,
          get: desc.get,
          set: (fn) => {
            if (hideTabSwitch) return;
            return desc.set.call(target, fn);
          }
        });
      }
    }
  }

  function cleanElement(element) {
    if (!element || element.nodeType !== 1) return;
    for (const attr of BLOCKED_ATTRS) {
      if (element.hasAttribute(attr)) element.removeAttribute(attr);
    }
    const style = element.getAttribute('style');
    if (style && /(?:-webkit-|-moz-|-ms-)?user-select\s*:/i.test(style)) {
      const cleaned = style.replace(/(?:-webkit-|-moz-|-ms-)?user-select\s*:[^;]+;?/gi, '');
      element.setAttribute('style', cleaned.trim());
    }
  }

  function ensureStyle() {
    if (!enabled) return;
    const head = document.head || document.documentElement;
    if (!head) return;
    if (!styleEl || !styleEl.isConnected) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.textContent = STYLE_CSS;
    }
    // Re-append only when needed, so we don't trigger our own observer loop.
    if (head.lastElementChild !== styleEl) {
      head.appendChild(styleEl);
    }
  }

  function setEnabled(value, tabSwitchValue) {
    enabled = !!value;
    if (typeof tabSwitchValue === 'boolean') hideTabSwitch = tabSwitchValue;
    if (enabled) {
      ensureStyle();
      cleanDocument();
    } else if (styleEl) {
      styleEl.remove();
    }
  }

  function cleanDocument() {
    if (!enabled) return;
    ensureStyle();
    const root = document.documentElement || document.body;
    if (!root) return;
    cleanElement(root);
    for (const el of root.querySelectorAll('*')) cleanElement(el);
  }

  function onMutations(mutations) {
    if (!enabled) return;
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        cleanElement(mutation.target);
      }
    }
    // Keep our stylesheet at the end of <head> when sites inject CSS dynamically.
    ensureStyle();
  }

  function install() {
    ensureStyle();

    // Drop page listeners that block clipboard events, right-click, or selection.
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (enabled && typeof listener === 'function') {
        if (BLOCKED_EVENTS.has(type)) return;
        if (hideTabSwitch && TAB_WATCH_EVENTS.has(type)) return;
        const source = Function.prototype.toString.call(listener);
        if (MOUSE_EVENTS.has(type) && SELECTION_BLOCK_PATTERN.test(source)) return;
        if (PASTE_ENFORCEMENT_EVENTS.has(type) && PASTE_ENFORCEMENT_PATTERN.test(source)) {
          return;
        }
      }
      return nativeAddEventListener.call(this, type, listener, options);
    };

    // Capture-phase shield catches inline on* attributes and any listener
    // registered before the hook (or via other APIs).
    for (const type of BLOCKED_EVENTS) {
      nativeAddEventListener.call(window, type, shield, true);
    }
    nativeAddEventListener.call(window, 'keydown', shieldShortcut, true);
    nativeAddEventListener.call(window, 'keyup', shieldShortcut, true);
    for (const type of ['beforeinput', 'input', 'drop']) {
      nativeAddEventListener.call(window, type, shieldPaste, true);
    }
    for (const type of TAB_WATCH_EVENTS) {
      nativeAddEventListener.call(window, type, shieldTabSwitch, true);
      nativeAddEventListener.call(document, type, shieldTabSwitch, true);
    }
    installTabVisibilitySpoof();

    nativeAddEventListener.call(window, 'message', (event) => {
      if (!event.data || event.data.source !== 'copy-pasta') return;
      if (event.data.type === STATE_MESSAGE) {
        setEnabled(event.data.enabled, event.data.hideTabSwitch);
      }
    });

    observer = new MutationObserver(onMutations);
    const root = document.documentElement;
    if (root) {
      observer.observe(root, {
        subtree: true,
        attributes: true,
        childList: true,
        attributeFilter: ['style', ...BLOCKED_ATTRS, 'id']
      });
      cleanDocument();
    } else {
      // document.documentElement does not exist yet at earliest document_start.
      nativeAddEventListener.call(document, 'readystatechange', () => {
        if (!document.documentElement || observer) return;
        observer.observe(document.documentElement, {
          subtree: true,
          attributes: true,
          childList: true,
          attributeFilter: ['style', ...BLOCKED_ATTRS, 'id']
        });
        cleanDocument();
      });
    }
  }

  install();
})();
