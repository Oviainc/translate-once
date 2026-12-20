// Generate step: produce the per-language dictionaries ONCE and write
// them into i18n/ to be committed. Run: node build/generate.js
//
// Sources, in priority order:
//   1. A hand-set file at build/handset/<lang>.json. Every string in
//      it is locked: it always wins, in this build and every later
//      one, and the manifest marks it hand-set.
//   2. A machine source for the remaining keys, selected with the
//      TO_MACHINE environment variable:
//        TO_MACHINE=argos  local Argos Translate models, driven
//                          through build/argos_translate.py with the
//                          interpreter in TO_ARGOS_PYTHON.
//        TO_MACHINE=none   no machine source (the default). Missing
//                          keys are recorded as gaps in the manifest
//                          and never filled with source-language
//                          copies: a gap is honest, a fake dictionary
//                          is not.
// Placeholders such as {name} and the protected terms in
// build/protected.json are masked before any machine pass and
// restored after it, and the result is verified: a generated string
// whose placeholders or protected terms differ from the source is
// rejected and recorded as a gap instead of shipping altered.
//
// Output: i18n/<lang>.json per language that has at least one string,
// and i18n/manifest.json marking every string hand-set or generated,
// listing every gap, per language.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const i18nDir = path.join(root, 'i18n');
const source = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf8'));
const protectedTerms = JSON.parse(fs.readFileSync(path.join(__dirname, 'protected.json'), 'utf8'));
const keys = Object.keys(source).sort();
const languages = (process.argv[2] || 'fr,es,de,pt,it').split(',').map(s => s.trim()).filter(Boolean);
const machine = (process.env.TO_MACHINE || 'none').toLowerCase();

function placeholders(text) {
  const found = [];
  const re = /\{([^{}]+)\}/g;
  let match;
  while ((match = re.exec(String(text))) !== null) { found.push(match[1]); }
  return found;
}

function mask(text) {
  const saved = [];
  let out = String(text);
  placeholders(out).forEach((name, i) => {
    const token = `ZXQPH${i}QXZ`;
    out = out.split(`{${name}}`).join(token);
    saved.push({ token, value: `{${name}}` });
  });
  protectedTerms.forEach((term, i) => {
    if (out.includes(term)) {
      const token = `ZXQPT${i}QXZ`;
      out = out.split(term).join(token);
      saved.push({ token, value: term });
    }
  });
  return { masked: out, saved };
}

function unmask(text, saved) {
  let out = String(text);
  saved.forEach(({ token, value }) => { out = out.split(token).join(value); });
  return out;
}

function machineTranslate(lang, texts) {
  if (machine === 'argos') {
    const python = process.env.TO_ARGOS_PYTHON || 'python3';
    const input = texts.map((text, i) => JSON.stringify({ id: i, text })).join('\n') + '\n';
    const out = execFileSync(python, [path.join(__dirname, 'argos_translate.py'), 'en', lang], {
      input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
    });
    const byId = {};
    out.trim().split('\n').filter(Boolean).forEach(line => {
      const row = JSON.parse(line);
      byId[row.id] = row.text;
    });
    return texts.map((_, i) => byId[i]);
  }
  return null;
}

const manifest = {
  source: 'i18n/en.json',
  note: 'Provenance for every committed dictionary string. hand-set means a person wrote or approved the wording and the string is locked; generated means a machine source produced it once at build time and it stands until a hand-set correction replaces it. Gaps are keys with no string yet: the runtime falls back to the source wording for them, and no gap is ever filled with a source-language copy.',
  languages: {}
};

for (const lang of languages) {
  const handsetPath = path.join(__dirname, 'handset', `${lang}.json`);
  const handset = fs.existsSync(handsetPath) ? JSON.parse(fs.readFileSync(handsetPath, 'utf8')) : {};
  const dict = {};
  const provenance = {};
  const gaps = [];

  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(handset, key)) {
      dict[key] = handset[key];
      provenance[key] = { source: 'hand-set', locked: true };
    }
  }

  const missing = keys.filter(key => !(key in dict));
  if (missing.length && machine !== 'none') {
    const masked = missing.map(key => mask(source[key]));
    let translated = null;
    try {
      translated = machineTranslate(lang, masked.map(m => m.masked));
    } catch (err) {
      console.error(`generate: machine source failed for ${lang}: ${err.message}`);
      translated = null;
    }
    if (translated) {
      missing.forEach((key, i) => {
        const restored = unmask(translated[i] == null ? '' : translated[i], masked[i].saved);
        const wantPlaceholders = placeholders(source[key]).slice().sort();
        const gotPlaceholders = placeholders(restored).slice().sort();
        const termsOk = protectedTerms.every(term => !source[key].includes(term) || restored.includes(term));
        if (restored.trim() && JSON.stringify(wantPlaceholders) === JSON.stringify(gotPlaceholders) && termsOk) {
          dict[key] = restored;
          provenance[key] = { source: 'generated', locked: false };
        } else {
          gaps.push(key);
        }
      });
    } else {
      gaps.push(...missing);
    }
  } else {
    gaps.push(...missing);
  }

  const ordered = {};
  keys.forEach(key => { if (key in dict) { ordered[key] = dict[key]; } });
  const handCount = Object.values(provenance).filter(p => p.source === 'hand-set').length;
  const genCount = Object.values(provenance).filter(p => p.source === 'generated').length;

  if (Object.keys(ordered).length) {
    fs.writeFileSync(path.join(i18nDir, `${lang}.json`), JSON.stringify(ordered, null, 2) + '\n');
  }
  manifest.languages[lang] = {
    status: Object.keys(ordered).length ? 'committed' : 'not generated',
    machineSource: machine === 'none' ? null : machine,
    strings: Object.keys(ordered).length,
    handSet: handCount,
    generated: genCount,
    gaps,
    keys: provenance
  };
  console.log(`generate: ${lang}: ${Object.keys(ordered).length} strings (${handCount} hand-set, ${genCount} generated), ${gaps.length} gaps`);
}

fs.writeFileSync(path.join(i18nDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('generate: i18n/manifest.json written');
