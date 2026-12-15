// Qt's translation functions for the unit tests, which run the packages' .js files in Node: qsTr gives
// the Chinese of i18n/zh.ts (both packages), so the tests read the texts as SAO Utils in Chinese shows
// them; String.prototype.arg as Qt's (replaces the lowest %n). Set QT_LANG=ja (or en) for another.
// Usage: const qt = require("../qt"); qt.run(source, box) in place of vm.runInNewContext(source, box).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const lang = process.env.QT_LANG || "zh";
const root = path.join(__dirname, "..");
const table = {};

function unescape(s) {
    return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, "&");
}

if (lang !== "en")
    for (const pkg of ["com.amarsimos.widget.yui", "com.amarsimos.widget.seedling"]) {
        const file = path.join(root, pkg, "i18n", lang + ".ts");
        if (!fs.existsSync(file))
            continue;
        // Windows line endings (git may check the .ts out so) are not part of the texts.
        const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
        const re = /<source>([\s\S]*?)<\/source>\s*(?:<comment>[\s\S]*?<\/comment>\s*)?<translation(?:\s+type="(\w+)")?>([\s\S]*?)<\/translation>/g;
        let m;
        while ((m = re.exec(text)))
            if (m[3] !== "" && m[2] !== "obsolete" && m[2] !== "vanished")
                table[unescape(m[1])] = unescape(m[3]);
    }

// Texts newly put in qsTr whose translations are not in the .ts files yet: i18n/pending/*.json of each
// package, { "English source": { "zh": "…", "ja": "…" } } (tests/i18n_fill.js moves them into the .ts).
if (lang !== "en")
    for (const pkg of ["com.amarsimos.widget.yui", "com.amarsimos.widget.seedling"]) {
        const dir = path.join(root, pkg, "i18n", "pending");
        if (!fs.existsSync(dir))
            continue;
        for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
            const map = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
            for (const source in map)
                if (map[source][lang])
                    table[source] = map[source][lang];
        }
    }

function qsTr(source) {
    return Object.prototype.hasOwnProperty.call(table, source) ? table[source] : source;
}

const PRELUDE = "String.prototype.arg = function(v) { var s = String(this), low = null, re = /%(\\d+)/g, m; while ((m = re.exec(s))) if (low === null || +m[1] < low) low = +m[1]; return low === null ? s : s.split('%' + low).join(String(v)); };\n";

function run(source, box) {
    box.qsTr = qsTr;
    box.QT_TRANSLATE_NOOP = (c, s) => s;
    box.QT_TR_NOOP = (s) => s;
    return vm.runInNewContext(PRELUDE + source, box);
}

module.exports = { run, qsTr, lang };
