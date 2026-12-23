// Tests for the committed dictionaries and their manifest: every
// language carries every key or a recorded gap, provenance matches
// the hand-set files, placeholders and protected terms survive in
// every translation, and no dictionary is a fake copy of the source.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

let pass = 0, fail = 0;
function ok(label, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', label); } }
function eq(label, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) { pass++; } else { fail++; console.log('FAIL', label, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); } }

const en = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'en.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'manifest.json'), 'utf8'));
const protectedTerms = JSON.parse(fs.readFileSync(path.join(dir, 'build', 'protected.json'), 'utf8'));
const enKeys = Object.keys(en).sort();

function placeholders(text) {
  const found = [];
  const re = /\{([^{}]+)\}/g;
  let match;
  while ((match = re.exec(String(text))) !== null) { found.push(match[1]); }
  return found.sort();
}

ok('source dictionary has at least 40 strings', enKeys.length >= 40);
ok('no empty source strings', Object.values(en).every(v => String(v).trim().length > 0));
eq('manifest source names the source dictionary', manifest.source, 'i18n/en.json');

for (const lang of ['fr', 'es', 'de', 'pt', 'it']) {
  const file = path.join(dir, 'i18n', `${lang}.json`);
  const record = manifest.languages[lang];
  ok(`manifest records ${lang}`, !!record);
  if (!record) { continue; }
  if (!fs.existsSync(file)) {
    eq(`${lang} without a file is honestly not generated`, record.status, 'not generated');
    eq(`${lang} gaps cover every key`, record.gaps.slice().sort(), enKeys);
    continue;
  }
  const dict = JSON.parse(fs.readFileSync(file, 'utf8'));
  const dictKeys = Object.keys(dict).sort();
  const gapKeys = record.gaps.slice().sort();
  eq(`${lang} keys plus gaps cover the source keys`, [...dictKeys, ...gapKeys].sort(), enKeys);
  eq(`${lang} manifest string count matches the file`, record.strings, dictKeys.length);
  ok(`${lang} has no empty strings`, Object.values(dict).every(v => String(v).trim().length > 0));

  // Provenance: every key in the file has a manifest entry, and the
  // counts agree
  const provKeys = Object.keys(record.keys).sort();
  eq(`${lang} manifest provenance covers exactly the file keys`, provKeys, dictKeys);
  eq(`${lang} hand-set count agrees`, record.handSet, Object.values(record.keys).filter(p => p.source === 'hand-set').length);
  eq(`${lang} generated count agrees`, record.generated, Object.values(record.keys).filter(p => p.source === 'generated').length);
  ok(`${lang} hand-set strings are all locked`, Object.values(record.keys).every(p => p.source !== 'hand-set' || p.locked === true));

  // Placeholders survive word for word in every translated string
  for (const key of dictKeys) {
    eq(`${lang}:${key} placeholders match the source`, placeholders(dict[key]), placeholders(en[key]));
  }
  // Protected terms survive wherever the source carries them
  for (const key of dictKeys) {
    for (const term of protectedTerms) {
      if (en[key].includes(term)) { ok(`${lang}:${key} keeps protected term ${term}`, dict[key].includes(term)); }
    }
  }
  // No fake dictionary: a committed translation is not the source
  // text copied across. Long strings must always differ (the product
  // name key excepted, a protected term); a short word may coincide
  // across languages, so only a couple of those are tolerated.
  const copiedLong = dictKeys.filter(key => dict[key] === en[key] && en[key].length > 12 && key !== 'title');
  eq(`${lang} long strings are real translations, not source copies`, copiedLong, []);
  const copiedShort = dictKeys.filter(key => dict[key] === en[key] && en[key].length <= 12 && key !== 'title');
  ok(`${lang} coinciding short words stay rare`, copiedShort.length <= 2);
}

// The hand-set files are the provenance ground truth
for (const lang of ['fr', 'es', 'de', 'pt', 'it']) {
  const handset = JSON.parse(fs.readFileSync(path.join(dir, 'build', 'handset', `${lang}.json`), 'utf8'));
  const dict = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', `${lang}.json`), 'utf8'));
  eq(`${lang} hand-set file covers every source key`, Object.keys(handset).sort(), enKeys);
  ok(`${lang} committed dictionary equals the hand-set file`, Object.keys(dict).length === Object.keys(handset).length && Object.keys(handset).every(k => dict[k] === handset[k]));
  ok(`${lang} manifest marks every string hand-set`, Object.values(manifest.languages[lang].keys).every(p => p.source === 'hand-set'));
}

// Extract worklist agrees with the source dictionary
const worklist = JSON.parse(fs.readFileSync(path.join(dir, 'build', 'keys.json'), 'utf8'));
eq('extract worklist count matches the source', worklist.count, enKeys.length);
eq('extract worklist keys match the source', worklist.keys.map(k => k.key).sort(), enKeys);
ok('extract worklist carries placeholders', worklist.keys.find(k => k.key === 'vsWelcome').placeholders.join() === 'name');

console.log(`test-translate-once-i18n: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
