// Fills translations into a package's .ts files (run after i18n/update.bat's lupdate has added the new
// sources): from i18n/pending/*.json ({ "English source": { "zh": "…", "ja": "…" } }) and from any
// extra JSON given as "<lang>=<file>" ({ "English source": "translation" }). A filled message loses
// type="unfinished". Then run update.bat again to compile the .qm files.
// Usage: node tests/i18n_fill.js <package folder> [ja=extra.json ...] [--clear-pending]
const fs = require("fs");
const path = require("path");

const pkg = path.resolve(process.argv[2]);
const extra = process.argv.slice(3).filter((a) => /^\w+=/.test(a));
const clear = process.argv.includes("--clear-pending");
const byLang = {};

const pendingDir = path.join(pkg, "i18n", "pending");
const pendingFiles = fs.existsSync(pendingDir) ? fs.readdirSync(pendingDir).filter((n) => n.endsWith(".json")) : [];
for (const name of pendingFiles) {
    const map = JSON.parse(fs.readFileSync(path.join(pendingDir, name), "utf8"));
    for (const source in map)
        for (const lang in map[source])
            (byLang[lang] = byLang[lang] || {})[source] = map[source][lang];
}
for (const arg of extra) {
    const [lang, file] = arg.split("=");
    Object.assign(byLang[lang] = byLang[lang] || {}, JSON.parse(fs.readFileSync(file, "utf8")));
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, "&");

let missingTotal = 0;
for (const lang in byLang) {
    const file = path.join(pkg, "i18n", lang + ".ts");
    if (!fs.existsSync(file)) {
        console.log("no " + file);
        continue;
    }
    const map = byLang[lang];
    const used = new Set();
    let filled = 0;
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").replace(/(<source>([\s\S]*?)<\/source>\s*(?:<comment>[\s\S]*?<\/comment>\s*)?)<translation[^>]*>[\s\S]*?<\/translation>/g, (all, head, src) => {
        const source = unesc(src);
        if (!Object.prototype.hasOwnProperty.call(map, source))
            return all;
        used.add(source);
        filled++;
        return head + "<translation>" + esc(map[source]) + "</translation>";
    });
    fs.writeFileSync(file, text);
    const missing = Object.keys(map).filter((s) => !used.has(s));
    missingTotal += missing.length;
    console.log(lang + ".ts: " + filled + " filled" + (missing.length ? ", not in the file (run lupdate first?): " + missing.length : ""));
    missing.slice(0, 10).forEach((s) => console.log("   - " + s.slice(0, 90)));
}
if (clear && missingTotal === 0)
    for (const name of pendingFiles)
        fs.unlinkSync(path.join(pendingDir, name));
