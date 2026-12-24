.pragma library

// Seedling's safety check, run on a widget's code before it is created. It stops the plain ways to do
// harm and lets every ordinary way of writing QML and JavaScript through:
// - imports: only the Qt Quick modules below; no files, folders or other modules;
// - what runs text as code, loads other code, opens programs, quits SAO Utils, uses a database or
//   reads the clipboard (FORBIDDEN_NAMES, FORBIDDEN_QT);
// - local files; and going online while Network is off (network: true, the user is asked);
// - climbing out of the widget, to the workbench and its settings: x.parent, parent.parent.parent;
// - what freezes SAO Utils: loops without an end, millions of items, requests that wait.
// It is no wall: code written to get round it can. The names around the widget are out of its reach in
// any case (sandbox.js). The code is read as tokens (strings decoded, comments dropped), not as text,
// so a word in a comment or in a label does not count.
// check(code, allowNetwork) returns [{line, message, network}] ([] when it may be created).

// QtQuick.Window: for Screen (Window itself is not allowed).
var ALLOWED_MODULES = ["QtQuick", "QtQuick.Controls", "QtQuick.Layouts", "QtQuick.Shapes", "QtQuick.Particles", "QtQuick.Window", "QtGraphicalEffects"];

// Never allowed: as a name, after a dot, or written out between [ ].
var FORBIDDEN_NAMES = {
    "eval": "runs text as code",
    "Function": "runs text as code",
    "constructor": "runs text as code",
    "Loader": "loads other code",
    "StackView": "loads other code",
    "WorkerScript": "loads other code",
    "importScripts": "loads other code",
    "LocalStorage": "uses a database",
    "openDatabaseSync": "uses a database",
    "Window": "reaches the window around the widget",
    "ApplicationWindow": "reaches the window around the widget",
    "Overlay": "reaches the window around the widget",
    "SystemCall": "runs system commands",
    "NVG": "uses SAO Utils' own functions",
    "NERvGear": "uses SAO Utils' own functions"
};

// Qt.<name> not allowed. The rest of Qt is (colors, dates, geometry, constants...).
var FORBIDDEN_QT = {
    "openUrlExternally": "opens links or programs",
    "quit": "quits SAO Utils",
    "exit": "quits SAO Utils",
    "createQmlObject": "loads other code",
    "createComponent": "loads other code",
    "include": "loads other code",
    "openDatabaseSync": "uses a database"
};

// What may be read of an item further out than parent.parent: its size, place, anchor lines and look.
var PLACE_MEMBERS = ["width", "height", "x", "y", "z", "left", "right", "top", "bottom", "horizontalCenter", "verticalCenter", "baseline", "implicitWidth", "implicitHeight", "opacity", "visible", "color", "radius", "scale", "rotation", "enabled", "clip"];

// file:/, qrc:/, nvg:/ anywhere in a text, or just that ("file:" + path; "File:" is a label).
var LOCAL_ADDRESS = /(?:^|[^A-Za-z0-9])(?:[Ff][Ii][Ll][Ee]|[Qq][Rr][Cc]|[Nn][Vv][Gg]):[\/\\]|^(?:file|qrc|nvg):$/;
var WEB_ADDRESS = /https?:\/\//i;
// The name of a format (SVG written in a text), not an address to load.
var FORMAT_NAMES = /https?:\/\/www\.w3\.org\/[^\s"'<>]*/ig;

// Numbers written in the code beyond these are a mistake that freezes SAO Utils.
var MAX_SIZE = 10000;
var MAX_ITEMS = 10000;
var MAX_ROUNDS = 10000000;
var MAX_INTERVAL = 2147483647;

// ---- tokens
// [{type: "string" | "number" | "name" | "regex" | "punct", value, line}]; comments dropped. `a${b}c` is
// read as "a" + (b) + "c". Problems found while reading (escaped names, unclosed strings) go to problems.
function tokenize(code, problems) {
    var text = String(code || "");
    var tokens = [];
    var parens = []; // for each open "(": is it the head of if / for / while?
    var templates = []; // for each open ${ of a template string: the "{" open inside it
    var line = 1;
    var i = 0;
    var n = text.length;
    var punct = ["===", "!==", ">>>=", "...", "<<=", ">>=", "**=", ">>>", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "=>", "<<", ">>", "**"];
    var addToken = function(type, value, at) {
        var token = {
            "type": type,
            "value": value,
            "line": at === undefined ? line : at
        };
        tokens.push(token);
        return token;
    };
    // Reads a string from i on, up to the closing quote (or ${ in a template string); returns what ended
    // it ("" when nothing did).
    var readString = function(quote) {
        var start = line;
        var value = "";
        var end = "";
        while (i < n && end === "") {
            var ch = text.charAt(i);
            if (ch === quote) {
                end = quote;
                i++;
            } else if (quote === "`" && ch === "$" && text.charAt(i + 1) === "{") {
                end = "${";
                i += 2;
            } else if (ch === "\\") {
                var next = text.charAt(i + 1);
                if (next === "x") {
                    value += String.fromCharCode(parseInt(text.substr(i + 2, 2), 16));
                    i += 4;
                } else if (next === "u" && text.charAt(i + 2) === "{") {
                    var brace = text.indexOf("}", i);
                    value += String.fromCharCode(parseInt(text.slice(i + 3, brace), 16));
                    i = brace === -1 ? n : brace + 1;
                } else if (next === "u") {
                    value += String.fromCharCode(parseInt(text.substr(i + 2, 4), 16));
                    i += 6;
                } else {
                    var simple = {
                        "n": "\n",
                        "t": "\t",
                        "r": "\r",
                        "b": "\b",
                        "f": "\f",
                        "v": "\v",
                        "0": "\0"
                    };
                    if (next === "\n")
                        line++;
                    else
                        value += simple[next] !== undefined ? simple[next] : next;
                    i += 2;
                }
            } else {
                if (ch === "\n")
                    line++;
                value += ch;
                i++;
            }
        }
        if (end === "")
            problems.push({
            "line": start,
            "message": "a string is not closed"
        });
        addToken("string", value, start);
        return end;
    };
    // The next part of a template string; its ${ becomes "+ (".
    var readTemplate = function() {
        if (readString("`") !== "${")
            return;
        addToken("punct", "+");
        addToken("punct", "(");
        parens.push(false);
        templates.push(0);
    };
    while (i < n) {
        var c = text.charAt(i);
        if (c === "\n") {
            line++;
            i++;
            continue;
        }
        if (/\s/.test(c)) {
            i++;
            continue;
        }
        if (c === "/" && text.charAt(i + 1) === "/") {
            while (i < n && text.charAt(i) !== "\n")
                i++;
            continue;
        }
        if (c === "/" && text.charAt(i + 1) === "*") {
            var close = text.indexOf("*/", i + 2);
            var end = close === -1 ? n : close + 2;
            line += text.slice(i, end).split("\n").length - 1;
            i = end;
            continue;
        }
        if (c === "\"" || c === "'") {
            i++;
            readString(c);
            continue;
        }
        if (c === "`") {
            i++;
            readTemplate();
            continue;
        }
        if (templates.length > 0 && c === "}" && templates[templates.length - 1] === 0) {
            templates.pop();
            parens.pop();
            addToken("punct", ")");
            addToken("punct", "+");
            i++;
            readTemplate();
            continue;
        }
        if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(text.charAt(i + 1)))) {
            var m = /^(0[xX][0-9a-fA-F]+|[0-9]*\.?[0-9]+([eE][+-]?[0-9]+)?)/.exec(text.slice(i, i + 60));
            addToken("number", Number(m[0]));
            i += m[0].length;
            continue;
        }
        if (/[A-Za-z_$\\]/.test(c) || c.charCodeAt(0) > 127) {
            var word = "";
            while (i < n && (/[A-Za-z0-9_$\\]/.test(text.charAt(i)) || text.charCodeAt(i) > 127)) {
                word += text.charAt(i);
                i++;
            }
            if (word.indexOf("\\") !== -1)
                problems.push({
                "line": line,
                "message": "names written with \\u escapes are not allowed"
            });
            addToken("name", word);
            continue;
        }
        // A "/" where a value is expected starts a regular expression: after a sign, a word like return,
        // a block's end, or the ")" of if / for / while. Otherwise it divides.
        if (c === "/") {
            var prev = tokens[tokens.length - 1];
            var valueExpected = !prev || (prev.type === "punct" && (prev.value === ")" ? prev.statement === true : prev.value !== "]")) || (prev.type === "name" && ["return", "typeof", "case", "in", "of", "else", "do", "void", "delete", "new"].indexOf(prev.value) !== -1);
            var regex = valueExpected ? /^\/(?:[^\/\\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/.exec(text.slice(i, i + 2000)) : null;
            if (regex) {
                addToken("regex", regex[0]);
                i += regex[0].length;
                continue;
            }
        }
        var op = "";
        for (var k = 0; k < punct.length && !op; k++)
            if (text.substr(i, punct[k].length) === punct[k])
                op = punct[k];
        op = op || c;
        var token = addToken("punct", op);
        if (op === "(")
            parens.push(["if", "for", "while"].indexOf((tokens[tokens.length - 2] || {}).value) !== -1);
        else if (op === ")")
            token.statement = parens.pop() === true;
        else if (op === "{" && templates.length > 0)
            templates[templates.length - 1]++;
        else if (op === "}" && templates.length > 0)
            templates[templates.length - 1]--;
        i += op.length;
    }
    return tokens;
}

function isName(t, v) {
    return !!t && t.type === "name" && (v === undefined || t.value === v);
}

function isPunct(t, v) {
    return !!t && t.type === "punct" && (v === undefined || t.value === v);
}

// The string at i with those glued to it ("fi" + "le:///..."): {value, open: is more added to it?}.
function gluedString(tokens, i) {
    var value = tokens[i].value;
    for (var k = i; isPunct(tokens[k + 1], "+") && tokens[k + 2] && tokens[k + 2].type === "string"; k += 2)
        value += tokens[k + 2].value;
    return {
        "value": value,
        "open": isPunct(tokens[k + 1], "+")
    };
}

// ---- going online

// The hosts written out in a text: "https://api.example.com/data" -> ["api.example.com"]. open: more is
// added to the text, so a host at its very end may be only a part of one ("https://api." + region).
function hostsInString(value, open) {
    var text = String(value).replace(FORMAT_NAMES, "");
    var hosts = [];
    var re = /https?:\/\/(\[[^\]]+\]|[^\/?#\s"'<>]+)/ig;
    var match;
    while ((match = re.exec(text)) !== null) {
        var host = match[1].slice(match[1].lastIndexOf("@") + 1).toLowerCase();
        var whole = !(open && re.lastIndex === text.length) || /(\.[a-z]{2,}|\.[0-9]+|^localhost)(:[0-9]+)?$/.test(host);
        host = host.replace(/[),.;]+$/, "");
        if (whole && host && hosts.indexOf(host) === -1)
            hosts.push(host);
    }
    return hosts;
}

// The hosts a widget's code goes to, to ask the user about; "*" (any): it goes online, and a host is
// put together only while it runs.
function networkHosts(code) {
    var tokens = tokenize(code, []);
    var hosts = [];
    var online = false;
    var unknown = false;
    for (var i = 0; i < tokens.length; i++) {
        online = online || isName(tokens[i], "XMLHttpRequest");
        if (tokens[i].type !== "string")
            continue;

        var text = gluedString(tokens, i);
        var found = hostsInString(text.value, text.open);
        unknown = unknown || (found.length === 0 && WEB_ADDRESS.test(text.value.replace(FORMAT_NAMES, "")));
        found.forEach(function(host) {
            if (hosts.indexOf(host) === -1)
                hosts.push(host);
        });
    }
    return unknown || (online && hosts.length === 0) ? hosts.concat(["*"]) : hosts;
}

// ---- the check
function check(code, allowNetwork) {
    var problems = [];
    var add = function(line, message, network) {
        problems.push({
            "line": line,
            "message": message,
            "network": network === true
        });
    };
    var tokens = tokenize(code, problems);
    for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i];
        var before = tokens[i - 1];
        var after = tokens[i + 1];
        if (t.type === "string") {
            checkString(tokens, i, allowNetwork, add);
            continue;
        }
        if (t.type !== "name")
            continue;

        // ---- imports
        if (t.value === "import" && (!before || isPunct(before, ";") || before.line < t.line)) {
            var module = after && after.type === "string" ? "\"" + after.value + "\"" : "";
            for (var k = i + 1; (isName(tokens[k]) || isPunct(tokens[k], ".")) && tokens[k].line === t.line; k++)
                module += tokens[k].value;
            if (ALLOWED_MODULES.indexOf(module) === -1)
                add(t.line, "import " + module + ": not an allowed module");

            i = Math.max(i, k - 1);
            continue;
        }
        // ---- names never allowed ("constructor(" inside a class makes the class's own objects)
        if (FORBIDDEN_NAMES.hasOwnProperty(t.value) && !(t.value === "constructor" && isPunct(after, "(") && !isPunct(before, "."))) {
            add(t.line, t.value + ": " + FORBIDDEN_NAMES[t.value]);
            continue;
        }
        if (t.value === "Qt" && !isPunct(before, ".")) {
            var member = isPunct(after, ".") && isName(tokens[i + 2]) ? tokens[i + 2].value : "";
            if (!member)
                add(t.line, "Qt: only Qt.<name> may be used");
            else if (FORBIDDEN_QT.hasOwnProperty(member))
                add(t.line, "Qt." + member + ": " + FORBIDDEN_QT[member]);
            continue;
        }
        if (t.value === "paste" && isPunct(before, ".") && isPunct(after, "("))
            add(t.line, "paste(): reads the clipboard");

        // ---- out of the widget
        if (t.value === "parent" && isPunct(before, ".") && climbsOut(tokens, i))
            add(t.line, ".parent: a widget may not climb out of itself (give the item an id; call a field of your own something else)");

        // ---- going online
        if (t.value === "XMLHttpRequest" && !allowNetwork)
            add(t.line, "XMLHttpRequest: goes online (Network is off)", true);

        if (t.value === "open" && isPunct(before, ".") && isPunct(after, "(") && waits(tokens, i + 1))
            add(t.line, "open(): a request that waits freezes SAO Utils (leave the third argument out)");

        // ---- what freezes SAO Utils
        if ((t.value === "while" || t.value === "for") && isPunct(after, "(") && !isPunct(before, "."))
            checkLoop(tokens, i, add);

        var number = isPunct(after, ":") && tokens[i + 2] && tokens[i + 2].type === "number" ? tokens[i + 2].value : 0;
        if (["width", "height", "implicitWidth", "implicitHeight"].indexOf(t.value) !== -1 && number > MAX_SIZE)
            add(t.line, t.value + ": " + number + " is larger than " + MAX_SIZE);

        if (["model", "emitRate", "maximumEmitted"].indexOf(t.value) !== -1 && number > MAX_ITEMS)
            add(t.line, t.value + ": " + number + " is more than " + MAX_ITEMS);

        if (t.value === "interval" && isPunct(after, ":") && stopsTimers(tokens, i + 2))
            add(t.line, "interval: below 0 or above " + MAX_INTERVAL + " stops every timer of SAO Utils");
    }
    problems.sort(function(a, b) {
        return a.line - b.line;
    });
    // One line per problem kind and line.
    var seen = {};
    return problems.filter(function(p) {
        var key = p.line + "|" + p.message;
        if (seen.hasOwnProperty(key))
            return false;

        seen[key] = true;
        return true;
    });
}

// A written-out text: an address, or a name between [ ] that is not allowed after a dot either.
function checkString(tokens, i, allowNetwork, add) {
    var t = tokens[i];
    var text = gluedString(tokens, i).value;
    var shown = "\"" + t.value.slice(0, 40) + "\": ";
    if (LOCAL_ADDRESS.test(text))
        add(t.line, shown + "local files are not allowed");
    else if (!allowNetwork && WEB_ADDRESS.test(text.replace(FORMAT_NAMES, "")))
        add(t.line, shown + "goes online (Network is off)", true);

    if (isPunct(tokens[i - 1], "[") && endsValue(tokens[i - 2])) {
        if (FORBIDDEN_NAMES.hasOwnProperty(text))
            add(t.line, "[\"" + text + "\"]: " + FORBIDDEN_NAMES[text]);
        else if (text === "parent")
            add(t.line, "[\"parent\"]: a widget may not climb out of itself");
        else if (text === "XMLHttpRequest" && !allowNetwork)
            add(t.line, "[\"XMLHttpRequest\"]: goes online (Network is off)", true);
    }
}

// x[...] and not a list of its own ([...] after a sign or a word like return).
function endsValue(token) {
    return !!token && (["string", "number", "regex"].indexOf(token.type) !== -1 || isPunct(token, ")") || isPunct(token, "]") || isPunct(token, "}") || (token.type === "name" && ["return", "typeof", "case", "in", "of", "else"].indexOf(token.value) === -1));
}

// The ".parent" at i: parent.parent is at most the empty sandbox the widget is made in and the place
// that holds it. Further out, and for x.parent, only a size or a place may be read (or a new parent given).
function climbsOut(tokens, i) {
    if (isPunct(tokens[i + 1], "=") || (isPunct(tokens[i + 1], ".") && isName(tokens[i + 2]) && PLACE_MEMBERS.concat(["parent"]).indexOf(tokens[i + 2].value) !== -1))
        return false;

    return !(isName(tokens[i - 2], "parent") && !isPunct(tokens[i - 3], "."));
}

// open(method, address, false): the program stands still until the answer is there.
function waits(tokens, open) {
    var depth = 0;
    var commas = 0;
    for (var i = open; i < tokens.length; i++) {
        var t = tokens[i];
        if (isPunct(t, "(") || isPunct(t, "[") || isPunct(t, "{"))
            depth++;
        else if ((isPunct(t, ")") || isPunct(t, "]") || isPunct(t, "}")) && --depth === 0)
            return false;
        else if (isPunct(t, ",") && depth === 1 && ++commas === 2)
            return isName(tokens[i + 1], "false") || (!!tokens[i + 1] && tokens[i + 1].type === "number" && tokens[i + 1].value === 0);
    }
    return false;
}

// while (true), for (;;) and for (var i = 0; ; i++) have no end; i < 1000000000; i++ is as good as none.
function checkLoop(tokens, i, add) {
    var isFor = tokens[i].value === "for";
    var condition = [];
    var step = [];
    var semicolons = 0;
    var depth = 0;
    for (var k = i + 1; k < tokens.length; k++) {
        var t = tokens[k];
        if (isPunct(t, "(") || isPunct(t, "[") || isPunct(t, "{"))
            depth++;
        else if ((isPunct(t, ")") || isPunct(t, "]") || isPunct(t, "}")) && --depth === 0)
            break;
        if (isFor && isPunct(t, ";") && depth === 1)
            semicolons++;
        else if (k > i + 1 && semicolons === (isFor ? 1 : 0))
            condition.push(t);
        else if (semicolons === 2)
            step.push(t);
    }
    if (isFor && semicolons === 0)
        return; // for (x of list), for (x in object)

    var endless = condition.length === 0 || (condition.length === 1 && (isName(condition[0], "true") || (condition[0].type === "number" && condition[0].value !== 0)));
    if (endless)
        add(tokens[i].line, tokens[i].value + ": this loop has no end (it would freeze SAO Utils)");
    else if (condition.some(function(c) { return c.type === "number" && c.value > MAX_ROUNDS; }) && step.some(function(c) { return isPunct(c, "++"); }))
        add(tokens[i].line, tokens[i].value + ": more than " + MAX_ROUNDS + " rounds would freeze SAO Utils");
}

// A Timer's interval written as -5, or as 1000 * 60 * 60 * 24 * 30 (it turns negative): with one such
// Timer Qt 5.13 waits forever for the next one, and all timers in SAO Utils stand still.
function stopsTimers(tokens, i) {
    var product = isPunct(tokens[i], "-") ? -1 : 1;
    for (var k = product < 0 ? i + 1 : i; tokens[k] && tokens[k].type === "number"; k += 2) {
        product *= tokens[k].value;
        var next = tokens[k + 1];
        if (!next || next.line > tokens[k].line || isPunct(next, ";") || isPunct(next, "}"))
            return product < 0 || product > MAX_INTERVAL;
        if (!isPunct(next, "*"))
            return false;
    }
    return false;
}

// Refused only for going online (Network off): the workbench then asks whether to allow it.
function onlyNetwork(problems) {
    return problems.length > 0 && problems.every(function(p) {
        return p.network === true;
    });
}

// "Line 3: import NERvGear: not an allowed module; ..."
function describe(problems) {
    return problems.map(function(p) {
        return "Line " + p.line + ": " + p.message;
    }).join("\n");
}
