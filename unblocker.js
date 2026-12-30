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
  const SHORTCUT_KEYS = new Set(['c', 'v', 'x', 'a']);

  // :not(#id) gives high specificity so class-based !important rules lose.
  const STYLE_CSS = `
    html body *:not(#__copy_pasta_no_match),
    html body *:not(#__copy_pasta_no_match)::before,
    html body *:not(#__copy_pasta_no_match)::after {
      user-select: auto !important;
      -webkit-user-select: auto !important;
      -moz-user-select: auto !important;
      -ms-user-select: auto !important;
      -webkit-touch-callout: default !important;
    }
    html body input:not(#__copy_pasta_no_match),
    html body textarea:not(#__copy_pasta_no_match),
    html body [contenteditable]:not(#__copy_pasta_no_match) {
      user-select: text !important;
      -webkit-user-select: text !important;
    }
  `;

  const nativeAddEventListener = EventTarget.prototype.addEventListener;
  let enabled = true;
  let styleEl = null;
  let observer = null;

  function isShortcut(event) {
    return (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      SHORTCUT_KEYS.has((event.key || '').toLowerCase());
  }

  function shield(event) {
    if (!enabled) return;
    // Stop the page's listeners (including inline on* handlers) from
    // cancelling the native clipboard / selection / context menu action.
    event.stopImmediatePropagation();
  }

  function shieldShortcut(event) {
    if (enabled && isShortcut(event)) {
      event.stopImmediatePropagation();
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

  function setEnabled(value) {
    enabled = !!value;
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
        if (MOUSE_EVENTS.has(type) &&
            SELECTION_BLOCK_PATTERN.test(Function.prototype.toString.call(listener))) {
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

    nativeAddEventListener.call(window, 'message', (event) => {
      if (event.source !== window || !event.data) return;
      if (event.data.source === 'copy-pasta' && event.data.type === STATE_MESSAGE) {
        setEnabled(event.data.enabled);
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
