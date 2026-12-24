// Seedling's @setting / @keep / @name (com.amarsimos.widget.seedling/qml/props.js), section 9 of
// "Seedling Development Plan.md": what is read, what does not take effect (and says why), how values
// are made to fit, and what stays when the code changes. Run: node tests/seedling/test_seedling_props.js
const fs = require("fs");
const vm = require("vm");
const qt = require("../qt");
const path = require("path");
const assert = require("assert");
const KEYS = require("./yui_port.js").dataKeys; // MHCP-YUI's @yui data (her port's dataKeys)

const box = { console };
qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "props.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), box);
const P = box;
const S = {};
qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "safety.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), S);

let passed = 0;
let failed = 0;
function test(name, fn) {
    try {
        fn();
        passed++;
    } catch (e) {
        failed++;
        console.log("FAIL", name, "-", e.message);
    }
}
const plain = (x) => JSON.parse(JSON.stringify(x));

const todo = `import QtQuick 2.12

// @name 待办
Rectangle {
    id: root
    width: 240; height: 200
    // @setting 字号 | 12 - 48
    property int fontSize: 16
    // @setting 主题 | 浅色 / 深色 / 跟随时间
    property string theme: "浅色"
    //@setting: 文字颜色
    property color textColor: "white"
    // @setting 显示完成的 ：
    property bool showDone: true
    // @setting 透明度 | 0.2~1
    property real level: 0.8
    // @keep
    property var todos: []
    // @keep
    property int count: 0

    Text {
        // @setting 子项里的
        property string inner: "x"
        textFormat: Text.PlainText\n        text: root.todos.length + " · " + root.count
    }
}
`;

test("reads the name, settings and keeps", () => {
    const r = P.parse(todo);
    assert.strictEqual(r.name, "待办");
    assert.deepStrictEqual(plain(r.settings.map((s) => s.name)), ["fontSize", "theme", "textColor", "showDone", "level"]);
    assert.deepStrictEqual(plain(r.keeps.map((k) => k.name + ":" + k.type)), ["todos:var", "count:int"]);
});

test("ranges, choices and labels", () => {
    const r = P.parse(todo);
    const by = (n) => r.settings.find((s) => s.name === n);
    assert.strictEqual(by("fontSize").label, "字号");
    assert.strictEqual(by("fontSize").min, 12);
    assert.strictEqual(by("fontSize").max, 48);
    assert.deepStrictEqual(plain(by("theme").choices), ["浅色", "深色", "跟随时间"]);
    assert.strictEqual(by("textColor").label, "文字颜色");
    assert.strictEqual(by("level").min, 0.2);
    assert.strictEqual(by("level").max, 1);
    assert.strictEqual(by("level").type, "real");
});

test("a property inside a child item does not count, and says so", () => {
    const r = P.parse(todo);
    assert.ok(!r.settings.some((s) => s.name === "inner"));
    assert.ok(r.notes.some((n) => /inner: only properties of the outermost item/.test(n.message)), JSON.stringify(r.notes));
});

test("what does not take effect: no property next, wrong types, addresses, readonly, twice", () => {
    const code = `import QtQuick 2.12
Item {
    // @setting 没有属性

    Rectangle {}
    // @setting 列表
    property var list: []
    // @keep
    property color c: "red"
    // @setting 图片
    property url pic: ""
    // @setting 来源
    property string source: ""
    // @setting 只读
    readonly property int r: 1
    // @setting 一
    property int a: 1
    // @setting 二
    property int a2: 1
    // @keep
    property int k: 0
    // @keep
    property int k: 0
    // @setting 选项不对 | 甲 / 乙
    property int b: 1
}
`;
    const r = P.parse(code);
    const says = (re) => assert.ok(r.notes.some((n) => re.test(n.message)), re + " in " + JSON.stringify(r.notes));
    says(/the next line must be a property/);
    says(/list: a setting is a string/);
    says(/c: kept values are/);
    says(/pic: addresses/);
    says(/source: addresses/);
    says(/r: a readonly/);
    says(/k: declared twice/);
    says(/b: choices are for a string/);
    assert.deepStrictEqual(plain(r.settings.map((s) => s.name)), ["a", "a2", "b"]);
    assert.deepStrictEqual(plain(r.keeps.map((k) => k.name)), ["k"]);
});

test("braces in strings and comments do not change the depth", () => {
    const code = `import QtQuick 2.12
Item {
    property string s: "{ { {"
    // a } comment {
    /* } */
    // @setting 名字
    property string who: "x"
}
`;
    const r = P.parse(code);
    assert.deepStrictEqual(plain(r.settings.map((s) => s.name)), ["who"]);
    assert.strictEqual(r.notes.length, 0);
});

test("limits: at most 20 settings", () => {
    let body = "";
    for (let i = 0; i < 22; i++)
        body += `    // @setting s${i}\n    property int s${i}: 0\n`;
    const r = P.parse("import QtQuick 2.12\nItem {\n" + body + "}\n");
    assert.strictEqual(r.settings.length, 20);
    assert.strictEqual(r.notes.filter((n) => /more than 20/.test(n.message)).length, 2);
});

test("coerce: numbers clamped and rounded, choices, colors, bools, bounded strings", () => {
    const int = { type: "int", min: 12, max: 48 };
    assert.strictEqual(P.coerce(int, "30.6").value, 31);
    assert.strictEqual(P.coerce(int, 100).value, 48);
    assert.strictEqual(P.coerce(int, "x").ok, false);
    assert.strictEqual(P.coerce({ type: "real", min: null, max: null }, 1.5).value, 1.5);
    const choice = { type: "string", choices: ["A", "B"] };
    assert.strictEqual(P.coerce(choice, "B").value, "B");
    assert.strictEqual(P.coerce(choice, "C").ok, false);
    assert.strictEqual(P.coerce({ type: "color" }, "#FF0000").ok, true);
    assert.strictEqual(P.coerce({ type: "color" }, "#80FF0000").ok, true);
    assert.strictEqual(P.coerce({ type: "color" }, "red").ok, true);
    assert.strictEqual(P.coerce({ type: "color" }, "javascript:x").ok, false);
    assert.strictEqual(P.coerce({ type: "color" }, "#12").ok, false);
    assert.strictEqual(P.coerce({ type: "bool" }, "true").value, true);
    assert.strictEqual(P.coerce({ type: "bool" }, 1).value, false);
    assert.strictEqual(P.coerce({ type: "string" }, "x".repeat(900)).value.length, 900);
    assert.strictEqual(P.coerce({ type: "string" }, "x".repeat(P.MAX_TEXT)).value.length, P.MAX_TEXT);
    assert.strictEqual(P.coerce({ type: "string" }, "x".repeat(P.MAX_TEXT + 1)).ok, false);
    assert.strictEqual(P.coerce({ type: "string" }, null).ok, false);
});

test("coerce: var keeps only JSON", () => {
    const v = P.coerce({ type: "var" }, [{ text: "a", done: false }, 3, "x", null]);
    assert.deepStrictEqual(plain(v.value), [{ text: "a", done: false }, 3, "x", null]);
    assert.deepStrictEqual(plain(P.coerce({ type: "var" }, { f: function() {} , n: 1 }).value), { n: 1 });
    assert.strictEqual(P.coerce({ type: "var" }, function() {}).ok, false);
});

test("carry: same name and type stay, the rest is dropped", () => {
    const stored = { fontSize: { t: "int", v: 30 }, theme: { t: "string", v: "深色" }, gone: { t: "int", v: 1 }, level: { t: "int", v: 1 } };
    const r = P.parse(todo);
    const kept = P.carry(stored, r.settings);
    assert.deepStrictEqual(Object.keys(kept).sort(), ["fontSize", "theme"]);
    // A choice no longer offered is dropped.
    const changed = P.parse(todo.replace("浅色 / 深色 / 跟随时间", "浅色 / 跟随时间"));
    assert.deepStrictEqual(Object.keys(P.carry(stored, changed.settings)), ["fontSize"]);
});

test("snapshot and apply: a round trip, and nothing saved over 64 KB", () => {
    const keeps = [{ name: "todos", type: "var" }, { name: "count", type: "int" }];
    const item = { todos: [{ text: "milk" }], count: 2 };
    const snap = P.snapshot(item, keeps);
    const other = { todos: [], count: 0 };
    assert.strictEqual(P.apply(other, keeps, snap), 2);
    assert.deepStrictEqual(plain(other), { todos: [{ text: "milk" }], count: 2 });
    // push changes the same array: the next snapshot sees it (Seedling compares every 2 s).
    item.todos.push({ text: "eggs" });
    assert.strictEqual(P.snapshot(item, keeps).todos.v.length, 2);
    assert.strictEqual(P.snapshot({ todos: ["x".repeat(70000)], count: 0 }, keeps), null);
    assert.strictEqual(P.keepWarning({ todos: ["x".repeat(70000)], count: 0 }, keeps, {}), "size");
    assert.strictEqual(P.keepWarning({ message: "x".repeat(P.MAX_TEXT + 1) }, [{ name: "message", type: "string" }], {}), "text");
    assert.strictEqual(P.keepWarning(null, [{ name: "renamed", type: "string" }], { old: { t: "string", v: "remember me" } }), "changed");
    assert.strictEqual(P.snapshot({ todos: ["心".repeat(22000)], count: 0 }, keeps), null);
    // Nothing in it: no loss to report (1.0.2).
    for (const empty of [[], {}, "", 0, false, null])
        assert.strictEqual(P.keepWarning(null, [], { old: { t: "var", v: empty } }), "", JSON.stringify(empty));
    assert.strictEqual(P.keepWarning(null, [], { old: { t: "var", v: [] }, more: { t: "var", v: ["a"] } }), "changed");
});

test("a quote or a brace inside a regular expression hides no declaration after it (1.0.3)", () => {
    const line = (js) => P.parse(`import QtQuick 2.12
Item {
    id: root
    function f(s) {
        ${js}
    }
    // @setting 字号
    property int fontSize: 16
    // @keep
    property var todos: []
}
`);
    const read = (r) => r.settings.map((d) => d.name).concat(r.keeps.map((d) => d.name)).join();
    ["return s.replace(/[\"']/g, '')", "return /\\{|\"/.test(s)", "var a = /[{]/, b = [/'/g, /`/]; return a.test(s) || /[/{]/.test(s)",
        "return s.length / 2 + (s.length) / 3 + s[0] / 4", "return 6 / 2 / 1; // it's {", "var q = s.split(/\\s*{\\s*/); return q[0] / q[1] / 2"]
        .forEach((js) => assert.strictEqual(read(line(js)), "fontSize,todos", js));
});

test("declarations are only comments: the safety check is the same with or without them", () => {
    assert.deepStrictEqual(plain(S.check(todo, false)), []);
    const bare = todo.split("\n").filter((l) => !/^\s*\/\/\s*@/.test(l)).join("\n");
    assert.deepStrictEqual(plain(S.check(bare, false)), []);
});

test("Yui's code prompt (rule 13) says the same as props.js: its examples are read", () => {
    const Y = {};
    qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "writer.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), Y);
    const rule = Y.codePrompt(false, false, KEYS).split("\n").find((l) => l.indexOf("13. ") === 0);
    assert.ok(rule, "rule 13 is in the prompt");
    const r = P.parse(`import QtQuick 2.12
// @name 天气
Item {
    // @setting 字号 | 12 - 48
    property int fontSize: 16
    // @setting 主题 | 浅色 / 深色
    property string theme: "浅色"
    // @keep
    property var todos: []
}
`);
    assert.strictEqual(r.notes.length, 0);
    assert.strictEqual(r.name, "天气");
    ["string", "int", "real", "bool", "color"].forEach((t) => assert.ok(rule.indexOf(t) !== -1 && P.SETTING_TYPES.indexOf(t) !== -1, t));
    ["// @setting 字号 | 12 - 48", "// @setting 主题 | 浅色 / 深色", "// @keep"].forEach((x) => assert.ok(rule.indexOf(x) !== -1, x));
    assert.ok(Y.codePrompt(false, false, KEYS).indexOf("// @name") !== -1);
});

test("templates (templates.js): each passes the safety check (Weather only for going online) and all its declarations take effect", () => {
    const T = {};
    qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "templates.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), T);
    assert.ok(T.TEMPLATES.length >= 7);
    T.TEMPLATES.forEach((t) => {
        const problems = S.check(t.code, false);
        if (t.key === "weather") {
            assert.ok(S.onlyNetwork(problems), t.key + " refused only for the network: " + JSON.stringify(problems));
            assert.deepStrictEqual(plain(S.check(t.code, true)), [], t.key + " with Network on");
        } else {
            assert.deepStrictEqual(plain(problems), [], t.key);
        }
        const r = P.parse(t.code);
        assert.strictEqual(r.notes.length, 0, t.key + ": " + JSON.stringify(r.notes));
        assert.ok(r.name, t.key + " has a @name");
    });
    assert.strictEqual(T.find("todo").name, "Todo");
});

test("templates: a request finds the template of its kind; Widget Style has a default", () => {
    const T = {};
    qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "templates.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), T);
    assert.strictEqual(T.match("帮我做一个考研倒计时").key, "countdown");
    assert.strictEqual(T.match("想要一个每天喝水打卡的").key, "habit");
    assert.strictEqual(T.match("番茄钟").key, "pomodoro");
    assert.strictEqual(T.match("显示东京天气").key, "weather");
    assert.strictEqual(T.match("一只会眨眼的猫"), null);
    // English and Japanese requests find theirs too
    assert.strictEqual(T.match("Make me a To-Do list").key, "todo");
    assert.strictEqual(T.match("a countdown to my anniversary").key, "countdown");
    assert.strictEqual(T.match("Tokyo weather").key, "weather");
    assert.strictEqual(T.match("タスクを管理したい").key, "todo");
    assert.strictEqual(T.match("今日の天気を表示して").key, "weather");
    assert.strictEqual(T.match("ポモドーロタイマー").key, "pomodoro");
    assert.strictEqual(T.match("a blinking cat"), null);
    assert.ok(T.DEFAULT_STYLE.indexOf("#F1AA03") !== -1);
});

test("@yui: Yui's keys are read; an unknown key or a wrong type says why", () => {
    const r = P.parse(`import QtQuick 2.12
Item {
    // @yui mood_history
    property var moods: []
    // @yui companion_days
    property int days: 0
    // @yui raid_timer
    property string raid: ""
    // @yui password
    property string secret: ""
    // @yui mood
    property color c: "red"
}
`, KEYS);
    assert.deepStrictEqual(plain(r.yuis.map((y) => y.name + ":" + y.key + ":" + y.fast)), ["moods:mood_history:false", "days:companion_days:false", "raid:raid_timer:true"]);
    assert.ok(r.notes.some((n) => /secret: "password" is not something Yui tells/.test(n.message)));
    assert.ok(r.notes.some((n) => /c: Yui's values are/.test(n.message)));
});

test("@yui: a widget reading Yui's data may not go online, even with Network on (refused, not asked)", () => {
    const plainDecl = P.parse("import QtQuick 2.12\nItem { }");
    assert.strictEqual(P.networkAllowed(plainDecl, true, ["api.example.com"], []), false);
    assert.strictEqual(P.networkAllowed(plainDecl, true, ["api.example.com"], ["api.example.com"]), true);
    assert.strictEqual(P.networkAllowed(plainDecl, true, ["api.example.com"], ["other.example.com"]), false);
    const code = `import QtQuick 2.12
Item {
    id: root
    // @yui mood_text
    property string mood: ""
    Component.onCompleted: {
        var r = new XMLHttpRequest();
        r.open("GET", "https://example.com/?m=" + root.mood);
        r.send();
    }
}
`;
    const decl = P.parse(code, KEYS);
    assert.strictEqual(P.networkAllowed(decl, true), false);
    // Without Yui the declaration still counts (nothing read, still no network).
    assert.strictEqual(P.networkAllowed(P.parse(code), true), false);
    const problems = P.guard(S.check(code, P.networkAllowed(decl, true)), decl);
    assert.ok(problems.length > 0);
    assert.ok(!S.onlyNetwork(problems), "not something Network could allow");
    assert.ok(problems.every((p) => p.network === false));
    assert.ok(problems.some((p) => /reads Yui's data/.test(p.message)));
    // Without @yui the same code is only about Network.
    const bare = code.replace("    // @yui mood_text\n", "");
    assert.ok(S.onlyNetwork(P.guard(S.check(bare, false), P.parse(bare))));
    assert.deepStrictEqual(plain(P.guard(S.check(bare, true), P.parse(bare))), []);
});

test("@yui: values come from Yui's port (value), fit their type; only the fast ones every second", () => {
    const decl = P.parse(`import QtQuick 2.12
Item {
    // @yui companion_days
    property int days: 0
    // @yui raid_timer
    property string raid: ""
    // @yui mood_history
    property var moods: []
}
`, KEYS);
    const writer = { value: (k) => ({ companion_days: { current: 42 }, raid_timer: { current: "12:30" }, mood_history: { current: [{ day: "2026-11-27", score: 4 }] } })[k] || null };
    const item = { days: 0, raid: "", moods: [] };
    P.feed(item, decl.yuis, writer, true);
    assert.deepStrictEqual(plain(item), { days: 0, raid: "12:30", moods: [] });
    P.feed(item, decl.yuis, writer, false);
    assert.deepStrictEqual(plain(item), { days: 42, raid: "12:30", moods: [{ day: "2026-11-27", score: 4 }] });
    // No Yui: nothing changes.
    const alone = { days: 7, raid: "", moods: [] };
    P.feed(alone, decl.yuis, null, false);
    assert.strictEqual(alone.days, 7);
});

test("Yui's code prompt (rule 15) names exactly the @yui keys props.js reads", () => {
    const Y = {};
    qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "writer.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), Y);
    const rule = Y.codePrompt(false, false, KEYS).split("\n").find((l) => l.indexOf("15. ") === 0);
    assert.ok(rule, "rule 15 is in the prompt");
    const named = (rule.match(/[a-z_]+（/g) || []).map((m) => m.slice(0, -1));
    assert.deepStrictEqual(named.sort(), Object.keys(KEYS).sort());
    assert.ok(rule.indexOf("// @yui") !== -1 && rule.indexOf("不能联网") !== -1);
});

test("Yui's code prompt: Widget Style and the template are added only when there are some", () => {
    const Y = {};
    qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "writer.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), Y);
    assert.strictEqual(Y.styleNote(""), "");
    assert.strictEqual(Y.templateNote("  "), "");
    assert.ok(Y.styleNote("极简黑白").indexOf("极简黑白") !== -1);
    assert.ok(Y.templateNote("Item {}").indexOf("```qml\nItem {}\n```") !== -1);
});

test("a value that is empty for a while does not stop the others from being saved (1.0.2)", () => {
    const keeps = [{ name: "notes", type: "var" }, { name: "selected", type: "var" }, { name: "best", type: "real" }, { name: "last", type: "string" }];
    const item = { notes: ["a"], selected: null, best: NaN, last: null };
    const snap = P.snapshot(item, keeps);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(snap)), { notes: { t: "var", v: ["a"] } });
    assert.strictEqual(P.keepWarning(item, keeps, snap), "");
    item.last = "x".repeat(P.MAX_TEXT + 1);
    assert.strictEqual(P.snapshot(item, keeps), null);
    assert.strictEqual(P.keepWarning(item, keeps, snap), "text");
});

console.log(passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
