// Tests for the Translate Once demo page and repo copy: the house
// standards (favicon set, the mandated title suffix as the only em
// dash, the 76-language picker, the footer master block) and the
// product proof (the page runs on the library and the committed
// dictionaries, and every marked string exists in the source
// dictionary).
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

let pass = 0, fail = 0;
function ok(label, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', label); } }
function eq(label, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) { pass++; } else { fail++; console.log('FAIL', label, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); } }

const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const lib = fs.readFileSync(path.join(dir, 'translate-once.js'), 'utf8');
const en = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'en.json'), 'utf8'));
const readmes = ['README.md', 'README.fr.md', 'README.es.md'].map(f => fs.readFileSync(path.join(dir, f), 'utf8'));

ok('title carries the mandated suffix', html.includes('<title>Translate Once: Any site in any language, with no drift — Ovia Inc</title>'));
eq('index carries exactly the two mandated em dash forms and no other', (html.match(/—/g) || []).length, 2);
ok('diagram alt carries the mandated prefix form', html.includes('alt="Ovia Inc — Diagram of the Translate Once build'));
ok('five favicon tags in the head', (html.match(/rel="icon"|rel="apple-touch-icon"/g) || []).length === 5);
ok('dark scheme icon split present', html.includes('favicon-white.ico') && html.includes('favicon-32-white.png'));
ok('fonts are the house pair', html.includes('Manrope') && html.includes('Zen Kaku Gothic New'));
ok('square corners rule present', html.includes('border-radius:0'));

const opts = [...html.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
eq('language picker carries 76 options', opts.length, 76);
ok('picker starts with the hand-set and generated languages', opts.slice(0, 6).join(',') === 'en,fr,es,de,it,pt');

ok('page loads the dictionary bundle before the library', html.indexOf('dictionaries.js') < html.indexOf('translate-once.js'));
ok('page initialises the library with the bundle', html.includes('TranslateOnce.init({ dictionaries: window.TO_DICTS'));
ok('page binds the picker through the library', html.includes('TO.bindPicker'));
ok('page carries the fictional demo banner wording', html.includes('data-i18n="demo"') && en.demo === 'Demo data, fictional');
ok('page proves the product on a fictional site', html.includes('Verano Studio') && html.includes('data-i18n="vsHead"'));
ok('page carries the no-drift check', html.includes('id="driftBtn"') && html.includes('data-i18n="driftnote"'));
ok('page renders the committed dictionaries table', html.includes('id="dictTable"'));

// Every string the page marks exists in the source dictionary, and
// the static English text on the page matches the dictionary, so the
// no-script reading and the library reading agree
const marked = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
ok('page marks at least 40 strings', new Set(marked).size >= 40);
for (const key of new Set(marked)) { ok(`marked key exists in the source dictionary: ${key}`, key in en); }

ok('footer master block headline', html.includes('data-i18n="mbhead"') && en.mbhead === 'Designed in the Studio. Proven in the Lab.');
ok('footer master block definition', en.mbdef.includes('systems that answer, learn, create, immerse, secure and last'));
ok('footer door links to the contact section', html.includes('href="https://oviainc.com/#contact"'));
ok('footer carries the tag', html.includes('#toyoursatisfaction'));
ok('footer carries Version 1.0.0', html.includes('Version 1.0.0'));
ok('integration with the managed system is stated', en.abouttext.includes('Never Miss a Customer'));

for (const [name, s] of [['index', html], ['library', lib], ...readmes.map((r, i) => ['readme' + i, r])]) {
  ok(name + ' has no Canada/Quebec reference', !/canada|québec|quebec/i.test(s));
  ok(name + ' has no Claude mention', !/claude/i.test(s));
  ok(name + ' has no standalone first person singular', !/\bI\b/.test(s.replace(/<[^>]+>/g, ' ')));
}
readmes.forEach((r, i) => {
  ok('readme ' + i + ' carries no em dash', !r.includes('—'));
  ok('readme ' + i + ' links the live tool', r.includes('https://oviainc.github.io/translate-once/'));
  ok('readme ' + i + ' states the speed fact', /no network|aucun appel|sin llamada|no translation call/i.test(r));
  ok('readme ' + i + ' states the honest limits', /Honest limits|Limites honnêtes|Límites honestos/.test(r));
});
ok('readme en states the moat', readmes[0].includes('How the moat works'));
ok('readme fr states the moat', readmes[1].includes('Comment l’avantage se construit'));
ok('readme es states the moat', readmes[2].includes('Cómo funciona la ventaja'));

console.log(`test-translate-once-page: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
