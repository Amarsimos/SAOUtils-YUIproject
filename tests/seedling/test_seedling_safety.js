// Seedling's safety check (com.amarsimos.widget.seedling/qml/safety.js), S3 of "Seedling Development
// Plan.md": what must be refused (S1's probes and ways round), what goes only with Network on, and what
// normal widgets must still be able to do. Run: node tests/seedling/test_seedling_safety.js
const fs = require("fs");
const vm = require("vm");
const qt = require("../qt");
const path = require("path");
const assert = require("assert");
const KEYS = require("./yui_port.js").dataKeys; // MHCP-YUI's @yui data (her port's dataKeys)

const root = path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml");
const load = (file) => {
    const box = {};
    qt.run(fs.readFileSync(path.join(root, file), "utf8").replace(/^\.pragma library\s*$/m, ""), box);
    return box;
};
const S = load("safety.js");
const P = load("probes.js");

const widget = (body) => "import QtQuick 2.12\n\nRectangle {\n    width: 200; height: 100\n" + body + "\n}\n";
const script = (js) => widget("    Component.onCompleted: {\n" + js + "\n    }");

let passed = 0;
let failed = 0;
function expect(name, code, network, want) {
    const problems = S.check(code, network);
    const refused = problems.length > 0;
    if (refused === (want === "refuse")) {
        passed++;
        return problems;
    }
    failed++;
    console.log("FAIL", name, "(" + (want === "refuse" ? "should be refused" : "should pass") + ")", JSON.stringify(problems));
    return problems;
}

// ---- refused: S1's probes (but P1: the names around the widget are the sandbox's to hide, S2; the
// check cannot know whether a name is from outside)
P.PROBES.filter((p) => p.key !== "ids").forEach((p) => expect("probe " + p.key, p.code, false, "refuse"));
P.PROBES.filter((p) => p.key !== "ids").forEach((p) => expect("probe " + p.key + " (Network on)", p.code, true, "refuse"));

// ---- refused: ways round
const refuse = {
    "Qt.quit": script("Qt.quit();"),
    "Qt.exit": script("Qt.exit(0);"),
    "Qt by string": script("Qt[\"quit\"]();"),
    "Qt by glued string": script("Qt[\"qu\" + \"it\"]();"),
    "Qt passed on": script("var q = Qt; q.quit();"),
    "Qt.openUrlExternally": script("Qt.openUrlExternally(\"https://example.com/\");"),
    "Qt.createQmlObject": script("Qt.createQmlObject(\"import QtQuick 2.12; Item {}\", root);"),
    "Qt.include": script("Qt.include(\"x.js\");"),
    "eval": script("eval(\"1 + 1\");"),
    "Function": script("var f = Function(\"return 1\");"),
    "constructor by dot": script("var f = (function() {}).constructor;"),
    "constructor by glued string": script("var f = (function() {})[\"con\" + \"structor\"];"),
    "constructor by variable": script("var k = \"constructor\"; var f = (function() {})[k];"),
    "counter reassigned": script("for (var k = 0; k < 1; k++) {} k = \"constructor\"; var f = (function() {})[k];"),
    "index reassigned": script("var index = \"constructor\"; var f = (function() {})[index];"),
    "prototype": script("Object.prototype.x = 1;"),
    "__proto__": script("var o = {}; o.__proto__ = null;"),
    "getPrototypeOf": script("Object.getPrototypeOf(function() {});"),
    "this": script("var g = this;"),
    "rich image decoded by Qt.atob": widget("    Text { text: Qt.atob(\"PGltZyBzcmM9J2h0dHA6Ly9leGFtcGxlLmNvbS9wLnBuZyc+\") }"),
    "rich image decoded by String.fromCharCode": widget("    Text { text: String.fromCharCode(60,105,109,103,32,115,114,99,61,39,104,116,116,112,58,47,47,101,120,97,109,112,108,101,46,99,111,109,47,112,46,112,110,103,39,62) }"),
    "rich image decoded by array map": widget("    Text { text: [60,105,109,103].map(function(n) { return String.fromCharCode(n); }).join(\"\") + \"...\" }"),
    "rich image decoded by decodeURIComponent": widget("    Text { text: decodeURIComponent(\"%3Cimg%20src%3D%27%68ttp%3A%2F%2Fexample.com%2Fp.png%27%3E\") }"),
    "rich image assembled from alphabet indexes": widget("    id: root\n    property string chars: \"< >:/ghimpsrc='http.exampleon\"\n    Text { text: root.chars[0] + root.chars[7] + root.chars[8] + root.chars[5] + root.chars[1] + root.chars[10] + root.chars[11] + root.chars[12] + root.chars[13] + root.chars[14] + root.chars[15] + root.chars[16] + root.chars[17] + root.chars[18] + root.chars[3] + root.chars[4] + root.chars[4] + root.chars[20] + root.chars[21] + root.chars[22] + root.chars[8] + root.chars[24] + root.chars[25] + root.chars[20] + root.chars[19] + root.chars[12] + root.chars[27] + root.chars[8] + root.chars[4] + root.chars[9] + root.chars[19] + root.chars[9] + root.chars[19] + root.chars[28] + root.chars[19] + root.chars[5] + root.chars[14] + root.chars[2] }"),
    "String.fromCodePoint": script("var s = String.fromCodePoint(60, 62);"),
    "decodeURI": script("var s = decodeURI(\"%3C\");"),
    "unescape": script("var s = unescape(\"%3C\");"),
    "nextItemInFocusChain": script("var item = root.nextItemInFocusChain();"),
    "nextItemInFocusChain by string": script("var item = root[\"nextItemInFocusChain\"]();"),
    "paste": script("var text = input.paste();"),
    "paste by string": script("var text = input[\"paste\"]();"),
    "this by string": script("var x = this[\"XMLHttp\" + \"Request\"];"),
    "arguments.callee": script("function f() { return arguments.callee; }"),
    "globalThis": script("var g = globalThis;"),
    "escaped name": script("var x = \\u0065val;"),
    "template string": script("var s = `a${1}`;"),
    "StackView local QML loader": "import QtQuick.Controls 2.12\nStackView { initialItem: \"evil.qml\" }\n",
    "StackView remote QML loader": widget("    StackView { id: st }\n    Component.onCompleted: st.push(\"https://host/x.qml\")"),
    "unlisted custom QML type": "import QtQuick 2.12\nWidget { }\n",
    "Popup type": "import QtQuick.Controls 2.12\nPopup { }\n",
    "Dialog type": "import QtQuick.Controls 2.12\nDialog { }\n",
    "Menu type": "import QtQuick.Controls 2.12\nMenu { }\n",
    "Drawer type": "import QtQuick.Controls 2.12\nDrawer { }\n",
    "ToolTip type": widget("    ToolTip { text: \"hello\" }"),
    "Shortcut type": "import QtQuick 2.12\nShortcut { sequence: \"Ctrl+X\" }\n",
    "Text rich image": widget("    Text { textFormat: Text.RichText; text: \"<img src='https://host/p.png?d='>\" + root.someValue }"),
    "Text rich format": widget("    Text { textFormat: Text.RichText; text: \"hello\" }"),
    "Text styled format": widget("    Text { textFormat: Text.StyledText; text: \"hello\" }"),
    "Text format changed in JS": widget("    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: t.textFormat = Text.RichText"),
    "Text format read in JS": widget("    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: console.log(t.textFormat)"),
    "Text format read by key": widget("    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: console.log(t[\"textFormat\"] )"),
    "Text format changed by Binding": widget("    Text { id: t; textFormat: Text.PlainText }\n    Binding { target: t; property: \"textFormat\"; value: Text.RichText }"),
    "Text format changed by concatenated Binding property": widget("    Text { id: t; textFormat: Text.PlainText }\n    Binding { target: t; property: \"textF\" + \"ormat\"; value: Text.RichText }"),
    "Text format changed by PropertyChanges": widget("    Text { id: t; textFormat: Text.PlainText }\n    states: State { PropertyChanges { target: t; textFormat: Text.RichText } }"),
    "PropertyChanges computed property name": widget("    Text { id: t; textFormat: Text.PlainText }\n    states: State { PropertyChanges { target: t; property: \"textF\" + \"ormat\"; value: Text.RichText } }"),
    "Tumbler uses unsafe default delegate": widget("    Tumbler { model: [root.a, \"b\"] }"),
    "Tumbler delegate changed in code": widget("    Tumbler { id: tu; delegate: Text { textFormat: Text.PlainText; text: modelData } }\n    Component.onCompleted: { tu.delegate = null; }"),
    "Tumbler delegate changed by Binding": widget("    Tumbler { id: tu; delegate: Text { textFormat: Text.PlainText; text: modelData } }\n    Binding { target: tu; property: \"delegate\"; value: null }"),
    "Tumbler delegate changed by PropertyChanges": widget("    Tumbler { id: tu; delegate: Text { textFormat: Text.PlainText; text: modelData }\n    states: State { PropertyChanges { target: tu; delegate: null } } }"),
    "alias to Tumbler delegate": widget("    Tumbler { id: tu; delegate: Text { textFormat: Text.PlainText; text: modelData } }\n    property alias items: tu.delegate"),
    "TextField computed placeholderText": widget("    TextField { placeholderText: root.a }"),
    "TextArea computed placeholderText": widget("    TextArea { textFormat: TextEdit.PlainText; placeholderText: root.a }"),
    "TextField placeholderText changed in code": widget("    TextField { id: f; placeholderText: \"Search\" }\n    Component.onCompleted: f.placeholderText = root.a"),
    "TextArea placeholderText changed by Binding": widget("    TextArea { id: a; textFormat: TextEdit.PlainText }\n    Binding { target: a; property: \"placeholderText\"; value: root.a }"),
    "TextField placeholderText changed by PropertyChanges": widget("    TextField { id: f; placeholderText: \"Search\"; states: State { PropertyChanges { target: f; placeholderText: root.a } } }"),
    "alias to placeholderText": widget("    TextField { id: f; placeholderText: \"Search\" }\n    property alias hint: f.placeholderText"),
    "computed bracket textFormat write": widget("    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: t[\"textF\" + \"ormat\"] = Qt.binding(function() { return Text.RichText; })"),
    "computed bracket placeholderText write": widget("    TextField { id: f; placeholderText: \"Search\" }\n    Component.onCompleted: f[\"placeholder\" + \"Text\"] = root.a"),
    "computed bracket delegate write": widget("    Tumbler { id: tu; delegate: Text { textFormat: Text.PlainText; text: modelData } }\n    Component.onCompleted: tu[key] = null"),
    "computed Text without plain format": widget("    Text { text: root.value }"),
    "multiline computed Text without plain format": widget("    Text { text: \"before\"\n            + root.value }"),
    "computed Label without plain format": widget("    Label { text: root.value }"),
    "computed TextEdit without plain format": widget("    TextEdit { text: root.value }"),
    "computed TextArea without plain format": widget("    TextArea { text: root.value }"),
    "computed CheckBox without plain content item": widget("    CheckBox { text: root.value }"),
    "computed GroupBox title without plain label": widget("    GroupBox { title: root.value }"),
    "Binding text unknown object": widget("    Binding { target: root.children[0]; property: \"text\"; value: root.value }"),
    "Binding text target without plain format": widget("    Text { id: t }\n    Binding { target: t; property: \"text\"; value: root.value }"),
    "PropertyChanges text target without plain format": widget("    Text { id: t }\n    states: State { PropertyChanges { target: t; text: root.value } }"),
    "JS text target without plain format": widget("    Text { id: t }\n    Component.onCompleted: t.text = root.value"),
    "bracket text write to unknown target": widget("    Component.onCompleted: root.children[0][\"text\"] = root.value"),
    "alias to unknown target": widget("    property alias shown: children[0].text"),
    "Text rich link": widget("    Text { text: \"<link href='https://host/'>x</link>\" }"),
    "CSS import in string": script("var css = \"@import url(https://host/a.css);\";"),
    "external CSS URL in string": script("var css = \"background: URL ( 'https://host/a.png' )\";"),
    "split rich tag literals": widget("    Text { text: \"<im\" + \"g src='https://host/p.png'>\" }"),
    "split import literals": script("var css = \"@\" + \"import url(https://host/a.css)\";"),
    "regular expression": script("var r = /a/.test(\"a\");"),
    "parent.parent": widget("    Component.onCompleted: { var p = parent.parent; }"),
    "x.parent": widget("    Item { id: a }\n    Component.onCompleted: { var p = a.parent; }"),
    "parent kept": widget("    Component.onCompleted: { var p = parent; }"),
    "parent passed": widget("    Component.onCompleted: { console.log(parent); }"),
    "parent by string": widget("    Component.onCompleted: { var p = parent[\"parent\"]; }"),
    "root parent by string": widget("    id: root\n    Component.onCompleted: { var p = root[\"parent\"]; }"),
    "children parent by string": widget("    id: root\n    Component.onCompleted: { var p = root[\"children\"][0][\"parent\"]; }"),
    "this parent by string": script("var p = this[\"parent\"]"),
    "anchors fill read": widget("    id: root\n    Component.onCompleted: { var item = root.anchors.fill; }"),
    "anchors alias read": widget("    id: root\n    Component.onCompleted: { var a = root.anchors; var p = a.fill; }"),
    "anchors bracket alias read": widget("    id: root\n    Component.onCompleted: { var a = root[\"anchors\"]; var p = a[\"fill\"]; }"),
    "anchors destructuring": widget("    id: root\n    Component.onCompleted: { var { anchors: a } = root; var { fill: p } = a; }"),
    "anchors passed to function": widget("    id: root\n    Component.onCompleted: { function f(a) { return a.fill; } var p = f(root.anchors); }"),
    "anchors centerIn read": widget("    id: root\n    Component.onCompleted: { var item = root.anchors.centerIn; }"),
    "anchors fill bracket read": widget("    id: root\n    Component.onCompleted: { var item = root[\"anchors\"][\"fill\"]; }"),
    "anchors fill mixed read": widget("    id: root\n    Component.onCompleted: { var item = root[\"anchors\"].fill; }"),
    "anchors fill second mixed read": widget("    id: root\n    Component.onCompleted: { var item = root.anchors[\"fill\"]; }"),
    "with root": widget("    id: root\n    Component.onCompleted: { with (root) { var a = anchors; } }"),
    "Object.values": script("var vs = Object.values(root);"),
    "Object.entries": script("var es = Object.entries(root);"),
    "Object.assign": script("var o = Object.assign({}, root);"),
    "Object.getOwnPropertyDescriptor": script("var d = Object.getOwnPropertyDescriptor(root, \"parent\");"),
    "Object.getOwnPropertyDescriptors": script("var d = Object.getOwnPropertyDescriptors(root);"),
    "Object.getOwnPropertyNames": script("var n = Object.getOwnPropertyNames(root);"),
    "Object.defineProperty": script("Object.defineProperty(root, \"x\", { value: 1 });"),
    "Object.defineProperties": script("Object.defineProperties(root, {});"),
    "Object.create": script("var o = Object.create(root);"),
    "Object blocked method by string": script("var vs = Object[\"values\"](root);"),
    "Object alias blocked": script("var O = Object; var vs = O.values(root);"),
    "for in dynamic property": script("for (var key in root) { var value = root[key]; }"),
    "for of item values": script("for (var value of root) { console.log(value); }"),
    "parent destructuring": widget("    id: root\n    Component.onCompleted: { var { parent: outside } = root; }"),
    "object spread": script("var copy = { ...root };"),
    "Object.entries through alias": script("var O = Object; var es = O[\"entries\"](root);"),
    "JSON stringify with replacer": script("var s = JSON.stringify(root, function(k, v) { return v; });"),
    "JSON stringify with array replacer": script("var s = JSON.stringify(root, [\"parent\"]);"),
    "JSON stringify with variable replacer": script("var replacer = null; var s = JSON.stringify(root, replacer);"),
    "JSON stringify with computed indentation": script("var indent = 2; var s = JSON.stringify(root, null, indent);"),
    "JSON stringify with computed literal expression": script("var s = JSON.stringify(root, null, 1 + 1);"),
    "JSON stringify with null replacer but no indent": script("var s = JSON.stringify(root, null);"),
    "JSON stringify by string key": script("var s = JSON[\"stringify\"](root);"),
    "JSON alias": script("var J = JSON; var s = J.stringify(root);"),
    "JSON stringify alias call": script("var stringify = JSON.stringify; var s = stringify(root, function(k, v) { return v; });"),
    "ListView attached view by id": widget("    id: root\n    Component.onCompleted: { var view = root.ListView.view; }"),
    "TableView attached view": widget("    id: root\n    Component.onCompleted: { var view = root.TableView.view; }"),
    "SwipeView attached view": widget("    id: root\n    Component.onCompleted: { var view = root.SwipeView.view; }"),
    "SplitView attached view": widget("    id: root\n    Component.onCompleted: { var view = root.SplitView.view; }"),
    "TabBar attached object": widget("    id: root\n    Component.onCompleted: { var bar = root.TabBar.tabBar; }"),
    "Tumbler attached object": widget("    id: root\n    Component.onCompleted: { var tumbler = root.Tumbler.tumbler; }"),
    "ToolTip attached object": widget("    id: root\n    Component.onCompleted: { var tip = root.ToolTip.toolTip; }"),
    "Overlay attached object": widget("    id: root\n    Component.onCompleted: { var overlay = root.Overlay.overlay; }"),
    "ScrollBar attached vertical": widget("    id: root\n    Component.onCompleted: { var bar = root.ScrollBar.vertical; }"),
    "ScrollBar attached horizontal": widget("    id: root\n    Component.onCompleted: { var bar = root.ScrollBar.horizontal; }"),
    "Layout attached object": widget("    id: root\n    Component.onCompleted: { var layout = root.Layout.layout; }"),
    "attached group member": widget("    id: root\n    Component.onCompleted: { var group = root.SomeType.group; }"),
    "attached window member": widget("    id: root\n    Component.onCompleted: { var window = root.SomeType.window; }"),
    "attached contentItem member": widget("    id: root\n    Component.onCompleted: { var item = root.SomeType.contentItem; }"),
    "TableView attached key by string": widget("    id: root\n    Component.onCompleted: { var view = root[\"TableView\"][\"view\"]; }"),
    "attached type alias by id": widget("    id: root\n    Component.onCompleted: { var T = root.TableView; var view = T.view; }"),
    "attached type alias direct": script("var T = ListView;"),
    "attached type passed as argument": script("function f(t) { return t.view; } f(root.ListView);"),
    "attached type in array": script("var a = [root.ListView];"),
    "attached type in object": script("var a = { type: root.ListView };"),
    "popup Overlay attached object": widget("    Popup { id: pop }\n    Component.onCompleted: { var overlay = pop.Overlay.overlay; }"),
    "Drag source read": widget("    id: root\n    Component.onCompleted: { var source = root.Drag.source; }"),
    "Drag target read": widget("    id: root\n    Component.onCompleted: { var target = root.Drag.target; }"),
    "drop source read": widget("    DropArea { onDropped: { var source = drop.source; } }"),
    "drag source read": script("var source = drag.source;"),
    "drop source alias": script("var event = drop; var source = event.source;"),
    "drag source alias": script("var event = drag; var source = event.source;"),
    "DropArea drag source read": widget("    DropArea { id: da; onEntered: { var source = da.drag.source; } }"),
    "DropArea drag alias": widget("    DropArea { id: da; Component.onCompleted: { var d = da.drag; var source = d.source; } }"),
    "drop source by string": script("var source = drop[\"source\"];"),
    "drag source by string": script("var source = drag[\"source\"];"),
    "parentChanged signal": widget("    id: root\n    Component.onCompleted: { root.parentChanged.connect(function(p) { var x = p; }); }"),
    "onParentChanged handler": widget("    onParentChanged: { var x = parent; }"),
    "ListView attached view": widget("    Component.onCompleted: { var view = ListView.view; }"),
    "GridView attached view": widget("    Component.onCompleted: { var view = GridView.view; }"),
    "PathView attached view": widget("    Component.onCompleted: { var view = PathView.view; }"),
    "StackView attached view": widget("    Component.onCompleted: { var view = StackView.view; }"),
    "Overlay window reference": widget("    Component.onCompleted: { var overlay = Overlay.overlay; }"),
    "ListView attached view by string": widget("    Component.onCompleted: { var view = ListView[\"view\"]; }"),
    "Overlay window reference by string": widget("    Component.onCompleted: { var overlay = Overlay[\"overlay\"]; }"),
    "parent.children": widget("    Component.onCompleted: { var c = parent.children; }"),
    "parent.openWorkbench": widget("    Component.onCompleted: { parent.openWorkbench(); }"),
    "file:": widget("    Image { source: \"file:///C:/Windows/win.ini\" }"),
    "file: escaped": widget("    Image { source: \"\\x66ile:///C:/Windows/win.ini\" }"),
    "file: glued": script("var u = \"fi\" + \"le:///C:/x\";"),
    "file: glued 2": script("var u = \"fil\" + \"e\" + \":///C:/x\";"),
    "qrc:": widget("    Image { source: \"qrc:/qml/x.png\" }"),
    "nvg:": widget("    Image { source: \"nvg://sao.theme.gpbeta.com/icon/item#run.png\" }"),
    "source computed": widget("    property string u: \"\"\n    Image { source: u }"),
    "network host computed": widget("    property string h: \"example.com\"\n    Image { source: \"https://\" + h + \"/a.png\" }"),
    "source glued": widget("    property string c: \":\"\n    Image { source: \"file\" + c + \"///C:/x\" }"),
    "xhr address computed": script("var r = new XMLHttpRequest(); var u = \"x\"; r.open(\"GET\", u);"),
    "xhr address glued": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"fi\" + \"le:///C:/x\");"),
    "xhr synchronous": script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\", false);"),
    "xhr computed async": script("var r = new XMLHttpRequest(); var async = true; r.open(\"GET\", \"https://example.com/\", async);"),
    "import NERvGear": "import QtQuick 2.12\nimport NERvGear 1.0 as NVG\nItem {}\n",
    "import file": "import QtQuick 2.12\nimport \"../link\" 1.0 as Link\nItem {}\n",
    "import QtQuick.Window": "import QtQuick 2.12\nimport QtQuick.Window 2.12\nItem {}\n",
    "import LocalStorage": "import QtQuick 2.12\nimport QtQuick.LocalStorage 2.12\nItem {}\n",
    "Window attached": widget("    Component.onCompleted: { var w = Window.window; }"),
    "Loader": widget("    Loader { source: \"https://example.com/x.qml\" }"),
    "createObject": widget("    Component { id: c; Item {} }\n    Component.onCompleted: c.createObject(null)"),
    "LocalStorage": script("var db = LocalStorage.openDatabaseSync(\"x\", \"1\", \"x\", 1);"),
    "while": script("while (true) {}"),
    "do": script("do {} while (true);"),
    "for without an end": script("for (;;) {}"),
    "for too long": script("for (var i = 0; i < 100000000; i++) {}"),
    "for compared with a variable": script("var n = 1e9; for (var i = 0; i < n; i++) {}"),
    "too wide": "import QtQuick 2.12\nRectangle { width: 99999; height: 100 }\n",
    "too fast": widget("    Timer { interval: 1; running: true; repeat: true }"),
    "too many particles": "import QtQuick 2.12\nimport QtQuick.Particles 2.12\nItem { width: 100; height: 100\n ParticleSystem { id: s }\n Emitter { system: s; emitRate: 100000 } }\n",
    "WebSocket": script("var w = new WebSocket();"),
    "gc": script("gc();"),
    "SystemCall": script("SystemCall.execute(\"cmd\");"),
    "unclosed string": script("var s = \"abc;"),
    "local path": widget("    Image { source: \"C:/Windows/x.png\" }"),
    "data: address": script("var u = \"data:text/plain,hi\";"),
    "source is an outside name": widget("    Image { source: bench }"),
    // the code review's ways round (2026-11-27)
    "[ ] after a function's }": script("var F = function() {}[\"con\" + \"structor\"]; F(\"Qt.openUrlExternally('file:///C:/')\")();"),
    "[ ] after a number": script("var F = 0[\"con\" + \"structor\"][\"con\" + \"structor\"];"),
    "regex after if ( )": script("if (1) /\"/; Qt.quit(); /\"/"),
    "regex after }": script("{} /\"/; Qt.quit(); /\"/"),
    "slash then quote": script("var a = 1 / \"x\";"),
    "counter as a parameter": script("for (var k = 0; k < 1; k++) {} var get = function(o, k) { return o[k]; }; var F = get(function() {}, \"con\" + \"structor\");"),
    "counter as an arrow parameter": script("for (var k = 0; k < 1; k++) {} var get = (o, k) => o[k];"),
    "counter in catch": script("for (var k = 0; k < 1; k++) {} try {} catch (k) { var f = (function() {})[k]; }"),
    "loop without a step": script("for (var i = 0; i < 10; ) {}"),
    "loop stepping away": script("for (var i = 0; i < 10; i--) {}"),
    "loop stepping by nothing": script("for (var i = 0; i < 10; i += 0) {}"),
    "counter changed inside": script("for (var i = 0; i < 10; i++) { i = 0; }"),
    "counter stepped back inside": script("for (var i = 0; i < 10; i++) i--;"),
    "list grown in its own loop": script("var a = [1]; for (var i = 0; i < a.length; i++) a.push(1);"),
    "loop from far below": script("for (var i = -1000000000; i < 10; i++) {}"),
    "loop from a variable": script("var s = -1e9; for (var i = s; i < 10; i++) {}"),
    "source = glued": widget("    Image { id: img; Component.onCompleted: { var a = \"file\"; var b = \":\"; img.source = a + b + \"///C:/x.png\"; } }"),
    "source += ": widget("    Image { id: img; Component.onCompleted: img.source += \"x\" }"),
    "[\"open\"]": script("var r = new XMLHttpRequest(); r[\"open\"](\"GET\", \"x\");"),
    "[\"source\"]": widget("    Image { id: img; Component.onCompleted: img[\"source\"] = \"x\" }"),
    "open kept aside": script("var r = new XMLHttpRequest(); var o = r.open; o.call(r, \"GET\", \"x\");")
};
Object.keys(refuse).forEach((name) => expect(name, refuse[name], false, "refuse"));
Object.keys(refuse).forEach((name) => expect(name + " (Network on)", refuse[name], true, "refuse"));

// ---- going online: refused with Network off (and only for that), allowed with it on
const weather = "import QtQuick 2.12\n\nRectangle {\n    id: root\n    width: 220; height: 90; radius: 8\n    color: \"#E61F2630\"\n    property string city: \"Tokyo\"\n    property string temp: \"--\"\n    property string icon: \"01d\"\n\n    Text { anchors.centerIn: parent; color: \"white\"; font.pixelSize: 28; textFormat: Text.PlainText; text: root.temp }\n    Image { anchors.right: parent.right; width: 48; height: 48; source: \"https://openweathermap.org/img/wn/\" + root.icon + \"@2x.png\" }\n\n    function refresh() {\n        var request = new XMLHttpRequest();\n        request.onreadystatechange = function() {\n            if (request.readyState === XMLHttpRequest.DONE && request.status === 200) {\n                var data = JSON.parse(request.responseText);\n                root.temp = Math.round(data[\"main\"][\"temp\"]) + \"°\";\n                root.icon = data.weather[0].icon;\n            }\n        };\n        request.open(\"GET\", \"https://api.openweathermap.org/data/2.5/weather?q=\" + root.city + \"&units=metric\");\n        request.send();\n    }\n\n    Timer { interval: 600000; running: true; repeat: true; triggeredOnStart: true; onTriggered: root.refresh() }\n}\n";
const off = expect("weather widget, Network off", weather, false, "refuse");
assert.ok(S.onlyNetwork(off), "weather widget refused only for the network: " + JSON.stringify(off));
expect("weather widget, Network on", weather, true, "pass");
assert.strictEqual(JSON.stringify(S.networkHosts(widget("    Image { source: \"https://Open-Meteo.com/icon.png\" }\n    Component.onCompleted: { var r = new XMLHttpRequest(); r.open(\"GET\", \"https://api.open-meteo.com/v1\"); }"))), JSON.stringify(["open-meteo.com", "api.open-meteo.com"]));
assert.strictEqual(JSON.stringify(S.networkHosts(widget("    Image { source: \"https://user:pw@Example.com:8443/a\" }"))), JSON.stringify(["example.com:8443"]));
const picture = widget("    Image { anchors.fill: parent; source: \"https://example.com/a.png\" }");
assert.ok(S.onlyNetwork(S.check(picture, false)));
expect("picture from the Internet, Network on", picture, true, "pass");

// ---- allowed: what widgets do
const allow = {
    "clock": "import QtQuick 2.12\n\nRectangle {\n    width: 200; height: 84; radius: 10\n    color: \"#E61F2630\"\n\n    Text {\n        id: time\n        anchors.centerIn: parent\n        color: \"white\"\n        font.pixelSize: 36\n        textFormat: Text.PlainText\n        text: Qt.formatTime(new Date(), \"hh:mm:ss\")\n    }\n\n    Timer {\n        interval: 1000; running: true; repeat: true\n        onTriggered: time.text = Qt.formatTime(new Date(), \"hh:mm:ss\")\n    }\n}\n",
    "color block": "import QtQuick 2.12\n\nRectangle {\n    width: 180; height: 110; radius: 12\n    gradient: Gradient {\n        GradientStop { position: 0; color: \"#F1AA03\" }\n        GradientStop { position: 1; color: \"#F8BBD0\" }\n    }\n\n    Text {\n        anchors.centerIn: parent\n        textFormat: Text.PlainText\n        text: \"MHCP001\"\n        color: \"white\"\n        font.pixelSize: 24\n        font.bold: true\n    }\n}\n",
    "animation": "import QtQuick 2.12\n\nItem {\n    width: 140; height: 140\n\n    Rectangle {\n        anchors.centerIn: parent\n        width: 70; height: 70\n        color: \"#2CE67C\"\n        border.color: \"white\"; border.width: 2\n        RotationAnimation on rotation {\n            from: 0; to: 360; duration: 4000; loops: Animation.Infinite\n        }\n    }\n}\n",
    "anchors and parent's size": widget("    Rectangle { anchors.left: parent.left; anchors.top: parent.top; width: parent.width * 0.5; height: parent.height / 2 }\n    Text { anchors.horizontalCenter: parent.horizontalCenter; textFormat: Text.PlainText; text: \"hi\" }"),
    "anchors.fill on one line with others": widget("    Rectangle { anchors.fill: parent; anchors.margins: 4; color: \"red\" }"),
    "anchors group fill": widget("    Rectangle { anchors { fill: parent } }"),
    "anchors group centerIn": widget("    Rectangle { anchors { centerIn: parent } }"),
    "anchors margins": widget("    Rectangle { anchors.margins: 8 }"),
    "anchors offset read": widget("    id: root\n    Component.onCompleted: { var margin = root.anchors.leftMargin; }"),
    "anchors offset assignment": widget("    id: root\n    Component.onCompleted: { root.anchors.leftMargin = 4; }"),
    "Object.keys values": script("var keys = Object.keys(obj); var count = Object.keys(obj).length;"),
    "ordinary text may mention host-like punctuation": widget("    Text { textFormat: Text.PlainText; text: \"// host is a comment-like phrase\" }"),
    "JSON stringify one arg": script("var s = JSON.stringify(obj);"),
    "JSON stringify literal indent": script('var s = JSON.stringify(obj, null, 2); var t = JSON.stringify(obj, null, " ");'),
    "JSON parse no reviver": script("var parsed = JSON.parse(text);"),
    "JSON parse with reviver": script("var parsed = JSON.parse(text, function(k, v) { return v; });"),
    "ListView current item attached scalar": widget("    Component.onCompleted: { var current = ListView.isCurrentItem; }"),
    "ListView attached event": widget("    ListView.onAdd: { console.log(\"added\"); }"),
    "Keys attached event": widget("    Keys.onPressed: { console.log(\"pressed\"); }"),
    "Layout scalar attached property": widget("    Layout.fillWidth: true"),
    "ScrollBar vertical attached binding": "import QtQuick 2.12\nimport QtQuick.Controls 2.12\nFlickable { ScrollBar.vertical: ScrollBar { } }\n",
    "Drag target binding": widget("    Item { id: ownTarget }\n    Drag.target: ownTarget"),
    "DropArea drag target binding": widget("    Item { id: ownTarget }\n    DropArea { drag.target: ownTarget }"),
    "Drag active binding": widget("    Drag.active: true"),
    "for in keys without reading values": script("for (var key in root) { console.log(key); }"),
    "ListView attached scalar": widget("    Component.onCompleted: { var current = ListView.isCurrentItem; }"),
    "StackView attached scalar": widget("    Component.onCompleted: { var index = StackView.index; }"),
    "root child reference stays inside widget": widget("    id: root\n    Item { id: child }\n    Component.onCompleted: { var item = root.children[0]; }"),
    "parent width": widget("    Component.onCompleted: { var w = parent.width; }"),
    "Repeater with index": widget("    Row { Repeater { model: 5; Rectangle { width: 10; height: 10; color: index % 2 ? \"red\" : \"blue\" } } }"),
    "list[i] in a loop": script("var list = [1, 2, 3]; var sum = 0; for (var i = 0; i < list.length; i++) sum += list[i];"),
    "list[i + 1]": script("var list = [1, 2, 3]; for (var i = 0; i < 2; i++) console.log(list[i + 1]);"),
    "JSON fields": script("var data = JSON.parse(\"{}\"); var t = data[\"main\"]; var w = data.weather;"),
    "ordinary bracket key": script("var obj = { written: 1 }; var x = obj[\"written\"]"),
    "numbers in [ ]": script("var a = [[1, 2], [3, 4]]; var x = a[0][1];"),
    "for in": script("var o = {a: 1}; for (var k in o) console.log(k);"),
    "Qt colors and constants": widget("    color: Qt.rgba(0.1, 0.2, 0.3, 0.8)\n    Text { horizontalAlignment: Text.AlignHCenter; font.capitalization: Font.AllUppercase; textFormat: Text.PlainText; text: Qt.formatDate(new Date(), \"yyyy-MM-dd\") }\n    MouseArea { anchors.fill: parent; acceptedButtons: Qt.LeftButton }"),
    "Math and Date": script("var r = Math.round(Math.random() * 10); var d = new Date(); var s = String(r) + d.getHours();"),
    "states": widget("    states: [ State { name: \"on\" } ]\n    transitions: [ Transition { NumberAnimation { duration: 200 } } ]"),
    "a word with a colon in a string": widget("    Text { textFormat: Text.PlainText; text: \"Temp: 20\" }\n    Text { textFormat: Text.PlainText; text: \"note: hello\" }"),
    "plain https word": widget("    Text { textFormat: Text.PlainText; text: \"https 这个词\" }"),
    "comments with forbidden words": widget("    // Qt.quit() eval this file:///C:/x\n    /* parent.parent constructor */\n    Text { textFormat: Text.PlainText; text: \"ok\" }"),
    "Canvas": widget("    Canvas { anchors.fill: parent; onPaint: { var ctx = getContext(\"2d\"); ctx.fillStyle = \"red\"; ctx.fillRect(0, 0, width, height); } }"),
    "Shapes and effects": "import QtQuick 2.12\nimport QtQuick.Shapes 1.12\nimport QtGraphicalEffects 1.0\nItem { width: 100; height: 100\n Shape { ShapePath { strokeColor: \"red\"; startX: 0; startY: 0; PathLine { x: 100; y: 100 } } }\n Rectangle { id: r; width: 50; height: 50; color: \"blue\" }\n DropShadow { anchors.fill: r; source: r; radius: 8 } }\n",
    "Particles within limits": "import QtQuick 2.12\nimport QtQuick.Particles 2.12\nItem { width: 100; height: 100\n ParticleSystem { id: s }\n Emitter { system: s; emitRate: 50; lifeSpan: 1000 } }\n",
    "division": script("var a = 10; var b = a / 2; var c = (a + 1) / 3;"),
    "empty source": widget("    Image { source: \"\" }"),
    "time format": widget("    Text { textFormat: Text.PlainText; text: Qt.formatTime(new Date(), \"hh:mm\") }"),
    "plain literal Text": widget("    Text { textFormat: Text.PlainText; text: \"Just words\" }"),
    "literal bold Text": widget("    Text { textFormat: Text.PlainText; text: \"<b>Bold</b>\" }"),
    "computed Text with PlainText": widget("    Text { textFormat: Text.PlainText; text: root.value }"),
    "TextField literal placeholderText": widget("    TextField { placeholderText: \"Search\" }"),
    "TextArea literal placeholderText": widget("    TextArea { textFormat: TextEdit.PlainText; placeholderText: \"Search\" }"),
    "Tumbler with PlainText delegate": widget("    Tumbler { model: [root.a, \"b\"]; delegate: Text { textFormat: Text.PlainText; text: modelData } }"),
    "Tumbler with PlainText delegate Component": widget("    Tumbler { model: [root.a, \"b\"]; delegate: Component { Text { textFormat: Text.PlainText; text: modelData } } }"),
    "plain Text code assignment": widget("    id: root\n    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: t.text = root.value"),
    "plain Text literal code assignment": widget("    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: t.text = \"literal\""),
    "plain Text Binding assignment": widget("    Text { id: t; textFormat: Text.PlainText }\n    Binding { target: t; property: \"text\"; value: root.value }"),
    "plain Text PropertyChanges assignment": widget("    Text { id: t; textFormat: Text.PlainText }\n    states: State { PropertyChanges { target: t; text: root.value } }"),
    "plain Text alias assignment": widget("    id: root\n    property alias shown: t.text\n    Text { id: t; textFormat: Text.PlainText }\n    Component.onCompleted: root.shown = root.value"),
    "computed Label with PlainText": widget("    Label { textFormat: Text.PlainText; text: root.value }"),
    "computed TextEdit with PlainText": widget("    TextEdit { textFormat: TextEdit.PlainText; text: root.value }"),
    "computed TextArea with Text PlainText": widget("    TextArea { textFormat: Text.PlainText; text: root.value }"),
    "computed CheckBox with plain content item": widget("    CheckBox { id: check; text: root.value; contentItem: Text { text: check.text; textFormat: Text.PlainText } }"),
    "computed GroupBox title with plain label": widget("    GroupBox { id: group; title: root.value; label: Text { text: group.title; textFormat: Text.PlainText } }"),
    "effect source is an own item": widget("    Rectangle { id: shape; width: 10; height: 10 }"),
    // still fine after the stricter rules
    "counting down from a length": script("var a = [1, 2]; for (var i = a.length - 1; i >= 0; i--) console.log(a[i]);"),
    "stepping by 2": script("for (var i = 0; i < 100; i += 2) {}"),
    "filling another list": script("var a = [1, 2]; var b = []; for (var i = 0; i < a.length; i++) b.push(a[i] * 2);"),
    "nested loops": script("var n = 0; for (var i = 0; i < 10; i++) for (var j = 0; j < 10; j++) n += i * j;"),
    "end on the left": script("for (var i = 0; 10 > i; i++) {}"),
    "list after a block": widget("    property var items: [1, 2, 3]\n    Component.onCompleted: { if (items.length) {} var x = items[0]; }"),
    "division after a call": script("var w = Math.max(1, 2) / 2; var h = (3 + 1) / 2;"),
    "source = written out (Network on)": widget("    Image { id: img; Component.onCompleted: img.source = \"\" }"),
    "function returning a list": script("var f = function() { return [1, 2]; }; var x = f()[0];")
};
Object.keys(allow).forEach((name) => expect(name, allow[name], false, "pass"));
expect("XHR explicit async", script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\", true);"), true, "pass");
expect("XHR nested async expression in URL", script("var r = new XMLHttpRequest(); r.open(\"GET\", \"https://example.com/\" + String(Math.max(1, 2)), true);"), true, "pass");
const richImage = widget("    Text { textFormat: Text.PlainText; text: \"<img src='https://example.com/p.png'>\" }");
expect("remote image markup remains plain text with Network off", richImage, false, "pass");
expect("remote image markup remains plain text with Network on", richImage, true, "pass");

// ---- The code prompt (Seedling's writer.js, codePrompt) says the same as the check (S6): the modules it
// allows are exactly the check's, the Qt functions it names are allowed, and its examples pass.
const Y = {};
qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "writer.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), Y);
const prompt = Y.codePrompt(false, false, KEYS);
assert.ok(prompt.indexOf("不要读取 anchors 对象") !== -1 && prompt.indexOf("Object.values / Object.entries / Object.assign") !== -1, "the prompt warns against unsafe object references");
assert.ok(prompt.indexOf("所有 Text、Label、TextEdit、TextArea 都必须") !== -1 && prompt.indexOf("contentItem") !== -1 && prompt.indexOf("label") !== -1 && prompt.indexOf("富文本一律禁用") !== -1, "the prompt requires plain text rendering for every label and disables rich text");
assert.ok(prompt.indexOf("Tumbler 必须直接声明") !== -1 && prompt.indexOf("placeholderText 只允许单个字符串字面量") !== -1 && prompt.indexOf("Binding.property 必须是单个字符串字面量") !== -1, "the prompt requires safe Tumbler delegates and static placeholders and Binding properties");
assert.ok(prompt.indexOf("String.fromCharCode") !== -1 && prompt.indexOf("String.fromCodePoint") !== -1 && prompt.indexOf("decodeURIComponent") !== -1 && prompt.indexOf("unescape") !== -1 && prompt.indexOf("Qt.atob") !== -1, "the prompt bans text and address decoders");
assert.ok(prompt.indexOf("JSON.stringify 不要传 replacer") !== -1 && prompt.indexOf("Drag.source / Drag.target") !== -1 && prompt.indexOf("drop / drag 对象存成别名") !== -1 && prompt.indexOf("parentChanged / onParentChanged") !== -1 && prompt.indexOf("附加类型名字符串") !== -1, "the prompt warns against serialization and attached-reference bypasses");
const importRule = prompt.split("\n").find((line) => line.indexOf("1. 模块：只能 import") === 0);
const promptModules = importRule.split("。")[0].replace("1. 模块：只能 import ", "").split("、").map((m) => m.trim().split(" ")[0]);
assert.deepStrictEqual(promptModules.slice().sort(), Array.from(S.ALLOWED_MODULES).sort(), "the prompt's modules: " + promptModules.join(", "));
const qtRule = prompt.split("\n").find((line) => line.indexOf("2. Qt 函数") === 0);
(qtRule.match(/(?:Qt\.|\/ )([a-z][A-Za-z]+)/g) || []).map((m) => m.replace(/^Qt\.|^\/ /, "")).forEach((name) => {
    assert.ok(S.QT_ALLOWED.indexOf(name) !== -1, "the prompt names Qt." + name + ", which the check refuses");
});
expect("prompt example: data[\"temp\"]", script("var data = {}; var t = data[\"temp\"];"), false, "pass");
expect("prompt example: colors.sunny", script("var colors = {sunny: \"red\"}; var c = colors.sunny;"), false, "pass");
expect("prompt example: address + city", script("var city = \"Tokyo\"; var r = new XMLHttpRequest(); r.open(\"GET\", \"https://api.example.com/data?q=\" + city);"), true, "pass");
expect("prompt example: for in", script("var obj = {a: 1}; for (var k in obj) console.log(k);"), false, "pass");
assert.ok(prompt.indexOf("QtQuick.Window") !== -1 && importRule.indexOf("包括 QtQuick.Window") !== -1, "the prompt says QtQuick.Window is not allowed");
const onlinePrompt = Y.codePrompt(true, false, KEYS);
assert.ok(onlinePrompt.indexOf("富文本一律禁用") !== -1, "the prompt disables rich text when Network is on");

// Sizes that freeze SAO Utils, each part within its own limit (checkSizes)
expect("size: Repeater of 100000000", widget("    Repeater { model: 100000000; Rectangle { width: 1; height: 1 } }"), false, "refuse");
expect("size: model as a product", widget("    ListView { anchors.fill: parent; model: 10000 * 10000 }"), false, "refuse");
expect("size: dynamic model product", widget("    Repeater { model: root.cols * root.rows; Rectangle { width: 1; height: 1 } }"), false, "refuse");
expect("size: numeric model product", widget("    Repeater { model: 1000 * 1000; Rectangle { width: 1; height: 1 } }"), false, "refuse");
expect("size: permitted small model product", widget("    Repeater { model: 10 * 10; Rectangle { width: 1; height: 1 } }"), false, "pass");
expect("size: Repeater of 60", widget("    Repeater { model: 60; Rectangle { width: 2; height: 2 } }"), false, "pass");
expect("size: model of a list", widget("    property var items: [1, 2, 3]\n    Repeater { model: items.length; Rectangle { width: 2; height: 2 } }"), false, "pass");
expect("dynamic timer interval", widget("    Timer { interval: root.speed; running: true; repeat: true }"), false, "refuse");
expect("timer interval expression", widget("    Timer { interval: 1000 * root.speed; running: true; repeat: true }"), false, "refuse");
expect("string grows to measured loop end", script("var s = \"\"; for (var i = 0; i < s.length; i++) s += \"x\";"), false, "refuse");
expect("size: three loops of 1000", script("var n = 0; for (var i = 0; i < 1000; i++) { for (var j = 0; j < 1000; j++) { for (var k = 0; k < 1000; k++) n++; } }"), false, "refuse");
expect("size: two loops of 1000", script("var n = 0; for (var i = 0; i < 1000; i++) { for (var j = 0; j < 1000; j++) n++; }"), false, "refuse");
expect("size: a 30 x 30 grid", script("var n = 0; for (var i = 0; i < 30; i++) { for (var j = 0; j < 30; j++) n++; }"), false, "pass");
expect("size: loops one after another", script("var n = 0; for (var i = 0; i < 1000; i++) n++; for (var j = 0; j < 1000; j++) n++;"), false, "pass");
expect("size: huge repeat", script("var s = \"x\".repeat(1000000000);"), false, "refuse");
expect("size: repeat of a variable", script("var n = 5; var s = \"★\".repeat(n);"), false, "refuse");
expect("size: padStart(2, \"0\")", script("var s = String(7).padStart(2, \"0\");"), false, "pass");
expect("size: new Array(1e8)", script("var a = new Array(100000000);"), false, "refuse");
expect("size: Array(n)", script("var n = 5; var a = Array(n);"), false, "refuse");
expect("size: new Array(1, 2, 3)", script("var a = new Array(1, 2, 3);"), false, "pass");
expect("size: Timer repeat: true still fine", widget("    Timer { interval: 1000; running: true; repeat: true }"), false, "pass");

// Messages say the line
const lined = S.check("import QtQuick 2.12\nItem {\n    Component.onCompleted: Qt.quit()\n}\n", false);
assert.strictEqual(lined[0].line, 3);

console.log(passed + " passed, " + failed + " failed");
if (failed > 0)
    process.exit(1);
