/* Translate Once: the runtime library.
 *
 * A site loads this file plus its committed dictionary files, marks
 * strings with data-i18n keys, and offers a language picker. Switching
 * language is a static lookup in the dictionaries already on the page:
 * no network call, no live machine translation, and the same stored
 * string on every visit, so the wording never drifts.
 *
 * Dictionary entries may be plain strings, or objects of the form
 * { text: "...", source: "hand-set" | "generated", locked: true }.
 * Precedence when a key is registered more than once: a locked entry
 * always wins; a hand-set entry wins over a generated one; within the
 * same tier the latest registration wins. A missing key falls back to
 * the source language, and a key missing everywhere falls back to the
 * key itself. Placeholders such as {name} are preserved exactly and
 * filled only when a value is passed for them.
 *
 * The library never fetches anything. Works in the browser as
 * window.TranslateOnce and in Node as a plain module.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  if (root) { root.TranslateOnce = api; }
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var SOURCE = 'en';
  var STORAGE_KEY = 'translate-once-lang';
  var dictionaries = {};   // lang -> key -> { text, source, locked }
  var protectedTerms = [];
  var current = SOURCE;
  var listeners = [];

  function normalizeEntry(value) {
    if (typeof value === 'string') { return { text: value, source: 'generated', locked: false }; }
    value = value || {};
    return {
      text: value.text == null ? '' : String(value.text),
      source: value.source === 'hand-set' ? 'hand-set' : 'generated',
      locked: !!value.locked
    };
  }

  function rank(entry) {
    return (entry.locked ? 2 : 0) + (entry.source === 'hand-set' ? 1 : 0);
  }

  // Register a dictionary for a language. Options: { source, locked }
  // apply a default provenance to plain string entries.
  function register(lang, dict, options) {
    if (!lang || !dict) { return api; }
    options = options || {};
    var target = dictionaries[lang] || (dictionaries[lang] = {});
    Object.keys(dict).forEach(function (key) {
      var entry = normalizeEntry(dict[key]);
      if (options.source && typeof dict[key] === 'string') { entry.source = options.source; }
      if (options.locked) { entry.locked = true; }
      var existing = target[key];
      if (!existing || rank(entry) >= rank(existing)) { target[key] = entry; }
    });
    return api;
  }

  function entry(lang, key) {
    var dict = dictionaries[lang];
    return dict ? dict[key] : undefined;
  }

  function lookup(lang, key) {
    var found = entry(lang, key);
    return found ? found.text : undefined;
  }

  function placeholders(text) {
    var found = [];
    var re = /\{([^{}]+)\}/g;
    var match;
    while ((match = re.exec(String(text))) !== null) { found.push(match[1]); }
    return found;
  }

  // The one lookup every string goes through. Deterministic: the same
  // key, language and values always produce the same output.
  function t(key, values) {
    var text = lookup(current, key);
    if (text === undefined) { text = lookup(SOURCE, key); }
    if (text === undefined) { text = key; }
    if (values) {
      text = text.replace(/\{([^{}]+)\}/g, function (whole, name) {
        return Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole;
      });
    }
    return text;
  }

  function languages() { return Object.keys(dictionaries).sort(); }
  function has(lang) { return !!dictionaries[lang]; }
  function language() { return current; }
  function source() { return SOURCE; }

  function store(lang) {
    try {
      if (typeof localStorage !== 'undefined') { localStorage.setItem(STORAGE_KEY, lang); }
    } catch (err) { /* storage unavailable: the choice lasts for the visit */ }
  }

  function stored() {
    try {
      if (typeof localStorage !== 'undefined') { return localStorage.getItem(STORAGE_KEY); }
    } catch (err) { /* fall through */ }
    return null;
  }

  var RTL = ['ar', 'he', 'fa', 'ur'];

  // Apply the current language to a document subtree. Elements carry
  // data-i18n="key" for text content and
  // data-i18n-attr="title:key;placeholder:key" for attributes.
  function apply(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') { return api; }
    var nodes = rootEl.querySelectorAll('[data-i18n]');
    for (var n = 0; n < nodes.length; n++) {
      nodes[n].textContent = t(nodes[n].getAttribute('data-i18n'));
    }
    var attrNodes = rootEl.querySelectorAll('[data-i18n-attr]');
    for (var a = 0; a < attrNodes.length; a++) {
      var spec = attrNodes[a].getAttribute('data-i18n-attr') || '';
      spec.split(';').forEach(function (pair) {
        var parts = pair.split(':');
        if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
          attrNodes[a].setAttribute(parts[0].trim(), t(parts[1].trim()));
        }
      });
    }
    if (typeof document !== 'undefined' && rootEl === document) {
      if (document.documentElement) {
        document.documentElement.lang = current;
        document.documentElement.dir = RTL.indexOf(current) >= 0 ? 'rtl' : 'ltr';
      }
    }
    return api;
  }

  function setLanguage(lang) {
    if (!lang) { return api; }
    current = String(lang);
    store(current);
    if (typeof document !== 'undefined') { apply(document); }
    listeners.forEach(function (fn) { fn(current); });
    return api;
  }

  function onChange(fn) { if (typeof fn === 'function') { listeners.push(fn); } return api; }

  // Wire a select element as the picker: it is filled with the
  // registered languages plus any extra codes the page offers, set to
  // the current language, and switches on change.
  function bindPicker(select, labels) {
    if (!select) { return api; }
    var codes = languages();
    var currentCodes = [];
    for (var o = 0; o < select.options.length; o++) { currentCodes.push(select.options[o].value); }
    codes.forEach(function (code) {
      if (currentCodes.indexOf(code) < 0) {
        var option = select.ownerDocument.createElement('option');
        option.value = code;
        option.textContent = (labels && labels[code]) || code;
        select.appendChild(option);
      }
    });
    select.value = current;
    select.addEventListener('change', function () { setLanguage(select.value); });
    onChange(function (lang) { select.value = lang; });
    return api;
  }

  // Report every protected term that a committed dictionary altered:
  // a term present in the source string must appear, word for word, in
  // the translation of that string. An empty result means the terms
  // survived untouched.
  function checkProtected(lang) {
    var violations = [];
    var sourceDict = dictionaries[SOURCE] || {};
    Object.keys(sourceDict).forEach(function (key) {
      var sourceText = sourceDict[key].text;
      var target = entry(lang, key);
      if (!target) { return; }
      protectedTerms.forEach(function (term) {
        if (term && sourceText.indexOf(term) >= 0 && target.text.indexOf(term) < 0) {
          violations.push({ lang: lang, key: key, term: term });
        }
      });
    });
    return violations;
  }

  function configure(options) {
    options = options || {};
    if (options.source) { SOURCE = String(options.source); current = SOURCE; }
    if (options.storageKey) { STORAGE_KEY = String(options.storageKey); }
    if (options.protectedTerms) { protectedTerms = options.protectedTerms.slice(); }
    if (options.dictionaries) {
      Object.keys(options.dictionaries).forEach(function (lang) {
        register(lang, options.dictionaries[lang]);
      });
    }
    return api;
  }

  // Browser entry point: register the dictionaries, restore the stored
  // language where one was picked before, and apply.
  function init(options) {
    configure(options);
    var saved = stored();
    if (saved) { current = saved; }
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { setLanguage(current); });
      } else {
        setLanguage(current);
      }
    }
    return api;
  }

  var api = {
    version: '1.0.0',
    configure: configure,
    init: init,
    register: register,
    setLanguage: setLanguage,
    language: language,
    source: source,
    languages: languages,
    has: has,
    entry: entry,
    t: t,
    apply: apply,
    bindPicker: bindPicker,
    onChange: onChange,
    placeholders: placeholders,
    checkProtected: checkProtected
  };
  return api;
});
