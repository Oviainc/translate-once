// End-to-end smoke test of the demo page script against a stub DOM:
// the page initialises the library on the committed dictionaries,
// the picker switches the whole page, the parameter strings fill,
// and the no-drift check passes with the wording identical after
// twenty switches.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

let pass = 0, fail = 0;
function ok(label, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', label); } }
function eq(label, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) { pass++; } else { fail++; console.log('FAIL', label, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); } }

const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

// Stub DOM built from the real page markup: one stub per tag that
// carries an id or a data-i18n attribute.
function makeEl(tag, attrs) {
  return {
    tagName: tag.toUpperCase(),
    attrs: Object.assign({}, attrs),
    textContent: '',
    value: '',
    options: [],
    children: [],
    handlers: {},
    ownerDocument: null,
    getAttribute(name) { return this.attrs[name] || null; },
    setAttribute(name, value) { this.attrs[name] = value; },
    addEventListener(name, fn) { (this.handlers[name] = this.handlers[name] || []).push(fn); },
    appendChild(child) { this.children.push(child); if (this.tagName === 'SELECT') { this.options.push(child); } return child; },
    fire(name) { (this.handlers[name] || []).forEach(fn => fn()); }
  };
}

const elements = [];
for (const match of html.matchAll(/<([a-z0-9]+)((?:\s+[a-zA-Z0-9-]+(?:="[^"]*")?)+)\s*\/?>/g)) {
  const attrs = {};
  for (const a of match[2].matchAll(/([a-zA-Z0-9-]+)(?:="([^"]*)")?/g)) { attrs[a[1]] = a[2] || ''; }
  if (attrs.id || attrs['data-i18n']) { elements.push(makeEl(match[1], attrs)); }
}
const select = elements.find(e => e.attrs.id === 'langPick');
for (const m of html.matchAll(/<option value="([^"]+)"/g)) {
  const opt = makeEl('option', { value: m[1] });
  opt.value = m[1];
  select.options.push(opt);
}
select.value = 'en';

const documentStub = {
  readyState: 'complete',
  documentElement: { lang: '', dir: '' },
  getElementById(id) { return elements.find(e => e.attrs.id === id) || null; },
  querySelectorAll(sel) {
    if (sel === '[data-i18n]') { return elements.filter(e => e.attrs['data-i18n']); }
    if (sel === '[data-i18n-attr]') { return elements.filter(e => e.attrs['data-i18n-attr']); }
    return [];
  },
  createElement(tag) { return makeEl(tag, {}); },
  addEventListener() {}
};
elements.forEach(e => { e.ownerDocument = documentStub; });

const mem = {};
global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
global.document = documentStub;
global.window = {};
new Function('window', fs.readFileSync(path.join(dir, 'dictionaries.js'), 'utf8'))(global.window);
global.window.TranslateOnce = require(path.join(dir, 'translate-once.js'));

const pageScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop();
new Function('window', 'document', pageScript)(global.window, documentStub);

const TO = global.window.TranslateOnce;
eq('page starts in english', TO.language(), 'en');
eq('stat counts the committed dictionaries', documentStub.getElementById('statDictCount').textContent, String(TO.languages().length));
eq('stat counts the strings per dictionary', documentStub.getElementById('statStringCount').textContent, '50');
eq('welcome fills its placeholder on load', documentStub.getElementById('vsWelcome').textContent, 'Welcome back, Alex.');
eq('price fills its placeholder on load', documentStub.getElementById('vsPrice').textContent, 'Projects from $4,800 per engagement.');

// Switch through the picker, as a visitor does
select.value = 'fr';
select.fire('change');
eq('picker switch lands on french', TO.language(), 'fr');
const cta = elements.find(e => e.attrs['data-i18n'] === 'vsCta');
eq('marked strings swap to french', cta.textContent, 'Réserver un appel');
eq('welcome is french with the placeholder filled', documentStub.getElementById('vsWelcome').textContent, 'Bon retour, Alex.');
eq('html lang follows the picker', documentStub.documentElement.lang, 'fr');
ok('dictionary table renders rows', documentStub.getElementById('dictTable').textContent.includes('vsWelcome') || String(documentStub.getElementById('dictTable').innerHTML || '').includes('vsWelcome'));

// The no-drift check, run from the page button
documentStub.getElementById('driftBtn').fire('click');
eq('drift check reports twenty identical passes in french', documentStub.getElementById('driftResult').textContent, '20 passages vérifiés : le texte conservé était identique à chaque passage.');
eq('drift check restores the picked language', TO.language(), 'fr');

select.value = 'es';
select.fire('change');
eq('spanish welcome', documentStub.getElementById('vsWelcome').textContent, 'Bienvenido de nuevo, Alex.');
select.value = 'ja';
select.fire('change');
eq('a language with no dictionary falls back to the source wording', cta.textContent, 'Book a call');

console.log(`test-translate-once-demo: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
