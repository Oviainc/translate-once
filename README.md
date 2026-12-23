# Translate Once

Translate Once gives any site every language with no drift: wording is translated once at build time, stored in dictionary files in the repo, and served as a static lookup at run time, for site owners who want many languages without live machine translation.

![Preview of the tool: the demo page in French, with the committed dictionary count, zero network calls at switch time and zero drift](assets/preview.svg)

**Try it:** https://oviainc.github.io/translate-once/

## What we built

We built this tool for the problem every multilingual site knows: translation that happens live, while a visitor reads, can word the same sentence differently on different visits, flattens the terms a brand cares about, and costs a network call on every switch. Here the translation happens once, before anyone visits, and the page only ever looks words up.

With this tool, we:

- **Translate once, at build time**: a build pipeline reads one source dictionary (`i18n/en.json`), produces one dictionary file per language, and commits them with the site; at run time the library (`translate-once.js`) swaps text from those files and nothing else
- **Serve the same words on every visit**: a lookup returns the stored string byte for byte, so wording cannot drift between visits, between devices, or between deploys that did not touch the dictionary
- **Switch instantly, with no network call**: the dictionaries are already on the page when a visitor picks a language, so switching is a local lookup, measured in nothing; the library contains no fetch, no request code, no translation service
- **Let hand-set wording always win**: any string can be written or corrected by a person in a hand-set file; the build takes it first and locks it, and later builds keep it even when the machine source would word the string differently
- **Protect the terms that must never change**: brand names and chosen words sit on a protected list; the build masks them before any machine pass and restores them after it, and the library can check a committed dictionary for any protected term that went missing
- **Keep placeholders exact**: tokens such as `{name}` and `{price}` are masked before machine translation and restored after it, and the run time fills them only with the values a page passes, never altering the token itself
- **Publish the quality state**: every dictionary ships with a manifest (`i18n/manifest.json`) that marks each string hand-set or generated and lists every gap, so what is finished and what is a starting point is open to review, string by string
- **Fall back honestly**: a key with no string in the picked language shows the source wording, and a language with no committed dictionary shows the source wording throughout, never a live machine guess dressed as a translation
- **Prove the product on the demo page itself**: the demo page at the live link runs on this library and these dictionaries, carries the full 76-language picker, includes a fictional Verano Studio site wired the same way a real site wires it, and runs a no-drift check that switches languages twenty times and compares the wording after every switch
- **Stay local-first**: no account, no server, and the language a visitor picks is stored only in the browser on that device

## Who we built it for

Site owners, studios, shops, clinics, trades and publishers who serve readers in more than one language and cannot accept wording that changes between visits: documentation sites, product pages, booking and menu pages, and any site where a sentence is a promise and a promise must read the same way every time.

## How it works

1. **Write the source once.** The site is written in one source language, every string under a key in `i18n/en.json`, and pages mark strings with `data-i18n` attributes.
2. **Translate once.** `node build/extract.js` collects the keys into a worklist; `node build/generate.js` writes one dictionary per language into `i18n/`, hand-set files first, a pluggable machine source for the rest, with placeholders and protected terms masked across the machine pass; `node build/bundle.js` packs the committed dictionaries into `dictionaries.js` for pages that prefer script tags.
3. **Serve forever.** The page loads the library and the dictionaries once. Picking a language is a static lookup. Adding a language later is a build step, not a redesign: generate, review, lock the strings that matter, commit. The page code never changes.

The demo dictionaries in this repo carry English as the source, French, Spanish, German, Portuguese and Italian fully hand-set and locked, and further languages generated once by a local machine source where one is available; the manifest states, per language, exactly how many strings are hand-set, how many are generated, and which keys are still gaps.

## How the moat works

- **The committed dictionary is an accumulating asset.** Every hand-set correction locks forever and compounds: the tenth page a site translates reuses the locked wording of the first nine, so the dictionary grows more exact and more valuable with every page and every fix.
- **Switching cost grows with the dictionary.** A rival tool can copy a lookup library in a day; it cannot copy two years of locked, reviewed, brand-exact wording across forty pages. Leaving means abandoning that asset or rebuilding it string by string.
- **Language depth is the niche.** Live translation widgets treat every language as a fresh machine guess. Here the languages a business cares about most get hand-set, locked wording, and the rest get an honest generated start with the quality state published in the manifest.
- **The weekly rhythm is the habit.** Sites change weekly, and every change runs through the same build: extract, generate, review, lock, commit. The dictionary is where the wording lives, so the routine keeps returning to it.
- **No drift is the trust.** A price, a term, a safety line reads the same on the first visit and the five hundredth. That sameness is checkable by anyone, in the open, in the committed files.

## Speed

There is no translation call at run time. The dictionaries travel with the page, switching language is a local lookup in files already loaded, and the work a live translation service would do on every visit was done once, at build time, on the builder's machine.

## Local-first and private

There is no account and no server. The library never fetches anything, visitor language choices stay in the browser's local storage on the device, and nothing about a visitor leaves the page. The build's machine source, where one is used, runs on the builder's own machine at build time and sees site strings only, never visitor data.

## Honest limits

A generated string is a starting point, not a finished translation: it carries the meaning, and a person who knows the language makes it exact. Quality here is locked string by string, so a dictionary is only as finished as its hand-set share, and the manifest says plainly what that share is. Machine sources differ in quality by language, and a language the machine source cannot reach stays a recorded gap until a dictionary is written for it. The library translates the strings a site marks; it does not rewrite page structure, and right-to-left languages still need a page layout that reads well in that direction.

## Use it

Open the demo, pick a language in the header, and watch the whole page, the fictional site included, change at once. Then run the no-drift check. To adopt it: copy `translate-once.js` and the `i18n/` dictionaries into a site, mark the strings, run the build, and commit.

## The managed version: Never Miss a Customer

We built Translate Once as the free front door to **Never Miss a Customer**, the OVIA system for answering and serving every customer who arrives. The dictionaries stay free either way, and they stay yours. When a site outgrows hand-kept dictionaries, the managed system takes the same rhythm over: strings extracted as pages change, dictionaries rebuilt and reviewed, new languages added on the same keys, and the locked wording carried across every page. The system is simply there when the work is better handed over.

## Licence

MIT, see `LICENSE`.
