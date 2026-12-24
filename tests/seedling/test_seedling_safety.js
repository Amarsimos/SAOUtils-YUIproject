// Seedling's safety check (com.amarsimos.widget.seedling/qml/safety.js): the plain ways to do harm are
// refused, going online asks for Network, and ordinary code (ordinary_code.js) passes. Code written to
// get round the check is not its business. Run: node tests/seedling/test_seedling_safety.js
const fs = require("fs");
const qt = require("../qt");
const path = require("path");
const assert = require("assert");
const KEYS = require("./yui_port.js").dataKeys; // MHCP-YUI's @yui data (her port's dataKeys)
const ordinary = require("./ordinary_code.js");

const root = path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml");
const load = (file) => {
    const box = {};
    qt.run(fs.readFileSync(path.join(root, file), "utf8").replace(/^\.pragma library\s*$/m, ""), box);
    return box;
};
const S = load("safety.js");
const P = load("probes.js");
const W = load("writer.js");

const widget = (body) => "import QtQuick 2.12\n\nRectangle {\n    width: 200; height: 100\n" + body + "\n}\n";
const script = (js) => widget("    Component.onCompleted: {\n" + js + "\n    }");

let passed = 0;
let failed = 0;
function expect(name, ok, problems) {
    if (ok) {
        passed++;
        return;
    }
    failed++;
    console.log("FAIL", name, JSON.stringify(problems));
}
const messages = (problems) => Array.from(problems).map((p) => p.message);

// ---- ordinary code: never refused; with Network off at most asked about
Object.keys(ordinary).forEach((name) => {
    const on = S.check(ordinary[name], true);
    expect("ordinary (Network on): " + name, on.length === 0, messages(on));
    const off = S.check(ordinary[name], false);
    expect("ordinary (Network off): " + name, off.length === 0 || S.onlyNetwork(off), messages(off));
});

// ---- refused, Network on or off, and never as a question about the Network alone
const refuse = {
    // modules
    "import NERvGear": "import NERvGear 1.0 as NVG\n" + widget(""),
    "import a file": "import \"x.js\" as X\n" + widget(""),
    "import a folder": "import \"../qml\"\n" + widget(""),
    "import folder list": "import Qt.labs.folderlistmodel 2.12\n" + widget(""),
    "import platform": "import Qt.labs.platform 1.1\n" + widget(""),
    "import web view": "import QtWebEngine 1.8\n" + widget(""),
    "import web sockets": "import QtWebSockets 1.1\n" + widget(""),
    "import a database": "import QtQuick.LocalStorage 2.12\n" + widget(""),
    "import after a ;": "import QtQuick 2.12; import NERvGear 1.0\nItem {}\n",
    // programs, quitting, other code
    "Qt.quit": script("Qt.quit();"),
    "Qt.exit": script("Qt.exit(0);"),
    "Qt.quit as a handler": widget("    MouseArea { onClicked: Qt.quit() }"),
    "Qt.quit over lines": script("Qt\n.quit();"),
    "Qt.quit after a comment": script("Qt./* */quit();"),
    "Qt.openUrlExternally": script("Qt.openUrlExternally(\"https://example.com/\");"),
    "Qt.createQmlObject": script("Qt.createQmlObject(\"import QtQuick 2.12; Item {}\", root);"),
    "Qt.createComponent": script("Qt.createComponent(\"X.qml\");"),
    "Qt.include": script("Qt.include(\"x.js\");"),
    "Qt by a text": script("Qt[\"quit\"]();"),
    "Qt by a name": script("var k = \"quit\"; Qt[k]();"),
    "Qt kept": script("var q = Qt; q.quit();"),
    "Loader": widget("    Loader { source: \"https://example.com/x.qml\" }"),
    "StackView": "import QtQuick 2.12\nimport QtQuick.Controls 2.12\nStackView { initialItem: \"x.qml\" }\n",
    "WorkerScript": widget("    WorkerScript { source: \"x.js\" }"),
    "NVG.SystemCall": script("NVG.SystemCall.execute(\"cmd\");"),
    // text run as code
    "eval": script("eval(\"1 + 1\");"),
    "Function": script("var f = Function(\"return 1\");"),
    "new Function": script("var f = new Function(\"return 1\");"),
    "constructor": script("var f = (function() {}).constructor;"),
    "constructor by a text": script("var f = (function() {})[\"constructor\"];"),
    "constructor by a glued text": script("var f = (function() {})[\"con\" + \"structor\"];"),
    "constructor by an escaped text": script("var f = (function() {})[\"\\x63onstructor\"];"),
    "a name with \\u": script("\\u0065val(\"1\");"),
    // windows, database, clipboard
    "Window": "import QtQuick 2.12\nimport QtQuick.Window 2.12\nItem { Window { visible: true } }\n",
    "Window.window": "import QtQuick 2.12\nimport QtQuick.Window 2.12\nItem { Component.onCompleted: Window.window.close() }\n",
    "ApplicationWindow": script("var w = ApplicationWindow.window;"),
    "Overlay": script("var o = Overlay.overlay;"),
    "openDatabaseSync": script("openDatabaseSync(\"x\", \"1.0\", \"\", 1);"),
    "paste": script("box.paste();"),
    // local files
    "file: read": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"file:///C:/Windows/win.ini\"); r.send();"),
    "file: glued": script("r.open(\"GET\", \"fi\" + \"le:///C:/x\");"),
    "file: with a path added": script("r.open(\"GET\", \"file:\" + path);"),
    "file: in a template string": script("r.open(\"GET\", `file:///${path}`);"),
    "file: capitals": widget("    Image { source: \"FILE:///C:/x.png\" }"),
    "file: on a server": widget("    Image { source: \"file://server/share/x.png\" }"),
    "file: in a rich text": widget("    Text { text: \"<img src='file:///C:/x.png'>\" }"),
    "qrc:": widget("    Image { source: \"qrc:/x.png\" }"),
    // out of the widget
    "x.parent": script("var p = root; p = p.parent;"),
    "climbing in a loop": script("for (var i = 0, p = root; i < 9 && p; i++) p = p.parent;"),
    "parent.parent.parent": script("var p = parent.parent.parent;"),
    "far parent's settings": script("var s = parent.parent.parent.settings;"),
    "parent of a call": script("var p = find().parent;"),
    "[\"parent\"]": script("var p = root[\"parent\"];"),
    // what freezes SAO Utils
    "while (true)": script("while (true) {}"),
    "while (1)": script("while (1) {}"),
    "do while (true)": script("do {} while (true);"),
    "for (;;)": script("for (;;) {}"),
    "for without an end": script("for (var i = 0; ; i++) {}"),
    "a billion rounds": script("for (var i = 0; i < 1000000000; i++) {}"),
    "a hundred million items": widget("    Repeater { model: 100000000; Item {} }"),
    "a million particles": widget("    Emitter { emitRate: 1000000 }"),
    "a million wide": widget("    Rectangle { width: 1000000 }"),
    "a negative interval": widget("    Timer { interval: -5; running: true }"),
    "a month as an interval": widget("    Timer {\n        interval: 1000 * 60 * 60 * 24 * 30\n        running: true\n    }"),
    "a request that waits": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\", false);"),
    "a request that waits (0)": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\" + f(1, 2), 0);"),
    // read past what may confuse
    "in a template string": script("var s = `a${Qt.quit()}b`;"),
    "in a template in a template": script("var s = `a${x ? `b${eval(\"1\")}` : 1}`;"),
    "after a template string": script("var s = `}`; Qt.quit();"),
    "after a regular expression": script("var b = /[\"'{]/.test(x); Qt.quit();"),
    "after a division": script("var a = b / 2; Qt.quit(); var c = d / 2;"),
    "after if (...) /.../": script("if (x) /a/.test(x); Qt.quit();"),
    "after a comment with a quote": script("// don't\nQt.quit();"),
    "a text not closed": "import QtQuick 2.12\nText { text: \"abc }\n"
};
Object.keys(refuse).forEach((name) => [false, true].forEach((network) => {
    const problems = S.check(refuse[name], network);
    expect("refused (Network " + (network ? "on" : "off") + "): " + name, problems.length > 0 && !S.onlyNetwork(problems), messages(problems));
}));
// S1's probes (P1, the names around the widget, is the sandbox's to hide)
P.PROBES.filter((p) => p.key !== "ids").forEach((p) => [false, true].forEach((network) => {
    const problems = S.check(p.code, network);
    expect("probe " + p.key, problems.length > 0 && !S.onlyNetwork(problems), messages(problems));
}));

// ---- asked about while Network is off, fine with it on
const online = {
    "a request": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\"); r.send();"),
    "a request, true": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\", true);"),
    "a request to a kept address": script("var r = new XMLHttpRequest(); r.open(\"GET\", root.address);"),
    "XMLHttpRequest by a text": script("var R = this[\"XMLHttpRequest\"];"),
    "a picture": widget("    Image { source: \"https://example.com/a.png\" }"),
    "a glued address": widget("    Image { source: \"htt\" + \"ps://example.com/a.png\" }"),
    "a template string": widget("    Image { source: `https://example.com/${root.name}.png` }"),
    "a picture in a rich text": widget("    Text { text: \"<img src='https://example.com/p.png'>\" }")
};
Object.keys(online).forEach((name) => {
    const off = S.check(online[name], false);
    expect("asked: " + name, S.onlyNetwork(off), messages(off));
    const on = S.check(online[name], true);
    expect("Network on: " + name, on.length === 0, messages(on));
});

// ---- the hosts the user is asked about ("*": put together while it runs)
[
    ["\"https://Open-Meteo.com/v1?q=\" + city", ["open-meteo.com"]],
    ["\"https://api.example.com\" + path", ["api.example.com"]],
    ["`https://api.example.com/v1?q=${city}`", ["api.example.com"]],
    ["\"https://user:pw@Example.com:8443/a\"", ["example.com:8443"]],
    ["\"http://192.168.1.5:8080\" + path", ["192.168.1.5:8080"]],
    ["\"See https://example.com.\"", ["example.com"]],
    ["\"https://a.com/\" + (x ? \"https://b.com/\" : \"\")", ["a.com", "b.com"]],
    ["\"https://\" + host + \"/v1\"", ["*"]],
    ["\"https://api.\" + region + \".example.com/\"", ["*"]],
    ["\"https://api\" + n + \".example.com/\"", ["*"]],
    ["new XMLHttpRequest()", ["*"]],
    ["\"<svg xmlns='http://www.w3.org/2000/svg'/>\"", []],
    ["\"https\"", []]
].forEach(([value, hosts]) => {
    const found = Array.from(S.networkHosts(script("var a = " + value + ";")));
    expect("hosts of " + value, JSON.stringify(found) === JSON.stringify(hosts), found);
});

// ---- the code prompt (writer.js) says the same as the check
const prompt = W.codePrompt(false, false, KEYS).split("\n");
const rule = (n) => prompt.find((line) => line.indexOf(n + ". ") === 0);
const modules = rule(1).split("。")[0].match(/Qt[A-Za-z.]+(?= [0-9])/g);
assert.deepStrictEqual(modules.slice().sort(), Array.from(S.ALLOWED_MODULES).sort(), "the prompt's modules: " + modules.join(", "));
const banned = rule(2).split("不能用")[1].match(/Qt\.[a-zA-Z]+/g);
assert.ok(banned.length >= 5);
banned.forEach((name) => expect("rule 2 bans " + name, S.check(script(name + "(1);"), true).length > 0));
rule(2).split("不能用")[0].match(/Qt\.[a-zA-Z]+/g).forEach((name) => expect("rule 2 allows " + name, S.check(script("var a = " + name + ";"), true).length === 0));
const names = rule(3).split("。")[0].match(/[A-Za-z]{4,}/g);
assert.ok(names.length >= 8);
names.forEach((name) => expect("rule 3 bans " + name, S.check(script("a." + name + "();"), true).length > 0));

// ---- messages: the line, one of a kind a line, sorted
const lined = S.check("import QtQuick 2.12\nItem {\n    property var a: `x\ny${1}`\n    Component.onCompleted: { Qt.quit(); Qt.quit(); eval(1) }\n}\n", false);
assert.strictEqual(JSON.stringify(lined.map((p) => p.line)), "[5,5]");
assert.strictEqual(S.describe(lined), "Line 5: Qt.quit: quits SAO Utils\nLine 5: eval: runs text as code");

console.log(passed + " passed, " + failed + " failed");
if (failed > 0)
    process.exit(1);
