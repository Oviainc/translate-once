// Extract step: collect the keys of the source dictionary into a
// build worklist. Run: node build/extract.js
// Reads i18n/en.json and build/protected.json, writes build/keys.json
// with, per key, the source text, its placeholders and the protected
// terms it carries. The generate step works from this list, so the
// source dictionary stays the single place strings are written.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'en.json'), 'utf8'));
const protectedTerms = JSON.parse(fs.readFileSync(path.join(__dirname, 'protected.json'), 'utf8'));

function placeholders(text) {
  const found = [];
  const re = /\{([^{}]+)\}/g;
  let match;
  while ((match = re.exec(String(text))) !== null) { found.push(match[1]); }
  return found;
}

const keys = Object.keys(source).sort().map(key => ({
  key,
  text: source[key],
  placeholders: placeholders(source[key]),
  protectedTerms: protectedTerms.filter(term => source[key].includes(term))
}));

const worklist = { source: 'en', count: keys.length, keys };
fs.writeFileSync(path.join(__dirname, 'keys.json'), JSON.stringify(worklist, null, 2) + '\n');
console.log(`extract: ${keys.length} keys collected from i18n/en.json into build/keys.json`);
