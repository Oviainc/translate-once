// Tests for the Translate Once runtime library: lookup precedence
// (locked beats hand-set beats generated), fallback, placeholder
// preservation, determinism, protected terms, persistence, and the
// DOM apply pass against a minimal stub document.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

let pass = 0, fail = 0;
function ok(label, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', label); } }
function eq(label, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) { pass++; } else { fail++; console.log('FAIL', label, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); } }

const mem = {};
global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };

function fresh() {
  const libPath = path.join(dir, 'translate-once.js');
  delete require.cache[require.resolve(libPath)];
  return require(libPath);
}

const en = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'en.json'), 'utf8'));
const fr = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'fr.json'), 'utf8'));

// Basic lookup and language state
let TO = fresh();
TO.init({ dictionaries: { en, fr } });
eq('source language is en', TO.language(), 'en');
eq('english lookup', TO.t('vsCta'), 'Book a call');
TO.setLanguage('fr');
eq('french lookup', TO.t('vsCta'), 'Réserver un appel');
eq('language persisted', mem['translate-once-lang'], 'fr');

// Fallback: a language with no dictionary reads as the source
TO.setLanguage('de');
eq('unregistered language falls back to source', TO.t('vsCta'), 'Book a call');
eq('missing key falls back to the key itself', TO.t('no-such-key'), 'no-such-key');
TO.setLanguage('en');

// Placeholders: preserved exactly without values, filled with values
eq('placeholder preserved without values', TO.t('vsWelcome'), 'Welcome back, {name}.');
eq('placeholder filled with values', TO.t('vsWelcome', { name: 'Alex' }), 'Welcome back, Alex.');
eq('unrelated values leave the placeholder alone', TO.t('vsWelcome', { other: 'x' }), 'Welcome back, {name}.');
eq('placeholder scan', TO.placeholders(en.vsPrice), ['price']);

// Precedence: locked wins over hand-set wins over generated
TO = fresh();
TO.register('fr', { a: 'generated one' });
TO.register('fr', { a: 'hand one' }, { source: 'hand-set' });
eq('hand-set beats generated', TO.entry('fr', 'a').text, 'hand one');
TO.register('fr', { a: 'generated two' });
eq('later generated does not displace hand-set', TO.entry('fr', 'a').text, 'hand one');
TO.register('fr', { a: { text: 'locked one', source: 'generated', locked: true } });
eq('locked beats hand-set', TO.entry('fr', 'a').text, 'locked one');
TO.register('fr', { a: 'hand two' }, { source: 'hand-set' });
eq('hand-set does not displace locked', TO.entry('fr', 'a').text, 'locked one');
TO.register('fr', { b: 'first' });
TO.register('fr', { b: 'second' });
eq('same tier, latest registration wins', TO.entry('fr', 'b').text, 'second');

// Rich entries from the bundle behave the same way
const bundleSrc = fs.readFileSync(path.join(dir, 'dictionaries.js'), 'utf8');
const fakeWindow = {};
new Function('window', bundleSrc)(fakeWindow);
TO = fresh();
TO.init({ dictionaries: fakeWindow.TO_DICTS });
eq('bundle fr entries are locked hand-set', TO.entry('fr', 'vsCta'), { text: 'Réserver un appel', source: 'hand-set', locked: true });
eq('bundle en entries stay plain source strings', TO.entry('en', 'vsCta').text, 'Book a call');

// Determinism: the same lookups, run twice in different orders,
// produce byte-identical output
function renderAll(lib) {
  const out = [];
  for (const lang of lib.languages()) {
    lib.setLanguage(lang);
    for (const key of Object.keys(en).sort()) { out.push(lang + ':' + key + '=' + lib.t(key, { name: 'Alex', price: '$4,800', n: 20 })); }
  }
  return out.join('\n');
}
TO = fresh();
TO.init({ dictionaries: fakeWindow.TO_DICTS });
const first = renderAll(TO);
const second = renderAll(TO);
eq('determinism: two full renders are identical', second, first);
TO = fresh();
Object.keys(fakeWindow.TO_DICTS).sort().reverse().forEach(lang => TO.register(lang, fakeWindow.TO_DICTS[lang]));
eq('determinism: registration order does not change output', renderAll(TO), first);

// Protected terms: intact in the shipped dictionaries, flagged when altered
TO = fresh();
TO.init({ dictionaries: fakeWindow.TO_DICTS, protectedTerms: ['OVIA', 'Translate Once', 'Verano Studio', 'Never Miss a Customer'] });
eq('protected terms intact in fr', TO.checkProtected('fr'), []);
eq('protected terms intact in es', TO.checkProtected('es'), []);
eq('protected terms intact in de', TO.checkProtected('de'), []);
eq('protected terms intact in pt', TO.checkProtected('pt'), []);
eq('protected terms intact in it', TO.checkProtected('it'), []);
TO.register('fr', { abouttext: 'Un texte sans le nom du système.' }, { source: 'hand-set', locked: true });
ok('altered protected term is flagged', TO.checkProtected('fr').some(v => v.term === 'Never Miss a Customer'));

// Persistence: a stored choice is restored on init
mem['translate-once-lang'] = 'es';
TO = fresh();
TO.init({ dictionaries: fakeWindow.TO_DICTS });
eq('stored language restored on init', TO.language(), 'es');
delete mem['translate-once-lang'];

// DOM apply against a stub document
function stubEl(attrs) {
  return {
    attrs: Object.assign({}, attrs),
    textContent: '',
    getAttribute(name) { return this.attrs[name] || null; },
    setAttribute(name, value) { this.attrs[name] = value; }
  };
}
const textEl = stubEl({ 'data-i18n': 'vsCta' });
const attrEl = stubEl({ 'data-i18n-attr': 'title:vsCta' });
const stubRoot = {
  querySelectorAll(sel) {
    if (sel === '[data-i18n]') { return [textEl]; }
    if (sel === '[data-i18n-attr]') { return [attrEl]; }
    return [];
  }
};
TO = fresh();
TO.init({ dictionaries: { en, fr } });
TO.setLanguage('fr');
TO.apply(stubRoot);
eq('apply sets text content from the dictionary', textEl.textContent, 'Réserver un appel');
eq('apply sets attributes from the dictionary', attrEl.attrs.title, 'Réserver un appel');
const onceApplied = textEl.textContent + '|' + attrEl.attrs.title;
TO.apply(stubRoot);
eq('apply is idempotent, no drift on a second pass', textEl.textContent + '|' + attrEl.attrs.title, onceApplied);

// The library performs no network access of any kind
const libSrc = fs.readFileSync(path.join(dir, 'translate-once.js'), 'utf8');
ok('library has no fetch', !/fetch\s*\(/.test(libSrc));
ok('library has no XMLHttpRequest', !libSrc.includes('XMLHttpRequest'));
ok('library has no WebSocket', !libSrc.includes('WebSocket'));

console.log(`test-translate-once-core: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
