# Translations

All text in the settings dialogs, the widget menu and the input row is written in English in
the QML files and wrapped in `qsTr()`. SAO Utils loads `Locales/<language>.qm` from this package
for its UI language (same convention as the bundled gpbeta packages: `zh`, `zh_TW`, `ja`, ...).

- `i18n/<language>.ts` – translation sources, edited by hand or with Qt Linguist.
- `Locales/<language>.qm` – compiled translations shipped with the package.

The SAO-style names (Cardinal System, Seed Server, Link Start!, Yui's Heart, ...) are left
untranslated on purpose, so they stay in English; the descriptions under each setting and the
status texts are translated.

## Updating

After changing any `qsTr()` text, run `i18n/update.bat` (needs Qt 5 `lupdate` / `lrelease` in
PATH). It adds new strings to every `.ts` file as unfinished and recompiles the `.qm` files.
Translate the new entries in the `.ts` file, then run the script again.

## Adding a language

Add a `call :lang <file name> <Qt language code>` line to `update.bat`, e.g.
`call :lang ja ja_JP`, run it, translate `i18n/ja.ts`, and run it again.

Languages: `zh` (Chinese) and `ja` (Japanese); English is the source text itself.

Yui's own lines (greetings, warnings, errors, the System Call easter egg, Cardinal System's notes, the
default personality prompt) are in `qsTr()` too, with the English as source: the Chinese in `zh.ts` is
the original wording. What only the model reads (the rules and context of a request) stays Chinese in
the code and is not translated; outside Chinese a line at the end of each request asks the model to
answer in the UI's language (`Yui.replyLanguageLine`, the code from `qsTr("en")`).

New texts: put them in `qsTr()`, list their translations in `i18n/pending/<any>.json`
(`{ "English": { "zh": "…", "ja": "…" } }`, the tests read them at once), run `update.bat`, then
`node tests/i18n_fill.js <package folder> --clear-pending`, and `update.bat` again.