.pragma library

// Seedling's safety check (S3 of "Seedling Development Plan.md"), run on the code before it is
// created in the sandbox. Second line of defence: the sandbox (sandbox.js) keeps the names around the
// widget out of reach; this keeps the widget to what a widget needs. It reads the code as tokens
// (strings decoded, comments dropped), not as text, and lets through only what is allowed:
// - imports: the Qt Quick modules below;
// - Qt.*: the functions below (colors, dates, geometry, bindings) and Qt's constants;
// - no eval, Function, constructor, prototype, this, arguments, template strings, regular
//   expressions, while / do, Loader, createObject, LocalStorage...;
// - [ ]: a number, a plain string that is not a dangerous name, or a loop counter (for (var i = 0; ...))
//   or index, with + - * / % between them;
// - parent: only parent.width / .height / the anchor lines..., or as the value of an anchor;
//   never .parent (climbing out of the widget);
// - addresses (strings with "scheme:"): only http(s), with Network on, written out at least up to the
//   host ("https://host/" + ...); file:, qrc:, nvg:... never. XMLHttpRequest only with Network on, and
//   its open() takes such an address;
// - limits: width / height up to 2000, Timer intervals from 16 ms, for loops with an end (a number up
//   to 1000 or a .length) whose counter starts at a number or a .length, steps toward the end and is
//   not changed inside (nor the measured list grown), particles bounded; sizes that freeze SAO Utils
//   all together (a model of millions, loops inside loops, huge .repeat / Array) refused (checkSizes);
// - x["open"] / x["source"] and .open kept aside are refused, so the address checks see every use.
// check(code, allowNetwork) returns [{line, message, network}] ([] when it may be created);
// network: refused only because Network is off.

var ALLOWED_MODULES = ["QtQuick", "QtQuick.Controls", "QtQuick.Layouts", "QtQuick.Shapes", "QtQuick.Particles", "QtGraphicalEffects"];

// Types a widget may create. Types that load code, attach to the window overlay, or register global
// handlers are deliberately absent. Keep this list narrow: an imported module does not make every
// type in it safe.
var ALLOWED_TYPES = [
    // QtQuick: visual items, input, timers, animation, state and data.
    "Item", "Rectangle", "Text", "Image", "AnimatedImage", "BorderImage", "MouseArea", "Timer", "Row", "Column", "Grid", "Flow", "Repeater", "ListView", "GridView", "PathView", "Flickable", "Canvas", "TextInput", "TextEdit", "FontLoader", "MultiPointTouchArea", "PinchArea", "AnimatedSprite", "SpriteSequence", "Sprite",
    "NumberAnimation", "ColorAnimation", "PropertyAnimation", "SequentialAnimation", "ParallelAnimation", "PauseAnimation", "RotationAnimation", "SpringAnimation", "SmoothedAnimation", "Behavior", "State", "PropertyChanges", "Transition", "Rotation", "Scale", "Translate", "Gradient", "GradientStop", "ListModel", "ListElement", "Component", "Connections", "Binding", "QtObject", "ShaderEffectSource", "DropArea",
    // QtQuick.Controls: ordinary controls and their non-window-overlay containers.
    "Label", "Button", "CheckBox", "Switch", "Slider", "ProgressBar", "TextField", "TextArea", "ComboBox", "SpinBox", "ScrollView", "ScrollBar", "Dial", "RadioButton", "BusyIndicator", "ToolButton", "RoundButton", "GroupBox", "Frame", "Page", "TabBar", "TabButton", "PageIndicator", "RangeSlider", "Tumbler",
    // QtQuick.Layouts.
    "RowLayout", "ColumnLayout", "GridLayout", "StackLayout",
    // QtQuick.Shapes.
    "Shape", "ShapePath", "PathLine", "PathArc", "PathCubic", "PathQuad", "PathSvg", "PathPolyline", "PathMultiline", "PathRectangle",
    // QtQuick.Particles.
    "ParticleSystem", "Emitter", "ImageParticle", "ItemParticle", "TrailEmitter", "SpriteGoal", "Attractor", "Gravity", "Turbulence", "Age", "Wander", "Friction", "PointDirection", "AngleDirection", "CumulativeDirection", "TargetDirection", "LineDirection", "EllipseShape", "MaskShape", "TargetShape", "RectangleShape", "ParticleGroup",
    // QtGraphicalEffects (no effects that load shader source files).
    "Blend", "BrightnessContrast", "ColorOverlay", "Colorize", "ConicalGradient", "Desaturate", "DirectionalBlur", "Displace", "DropShadow", "FastBlur", "FastGlow", "FastInnerShadow", "GammaAdjust", "GaussianBlur", "Glow", "HueSaturation", "InnerShadow", "LevelAdjust", "LinearGradient", "MaskedBlur", "OpacityMask", "RadialBlur", "RadialGradient", "RectangularGlow", "RecursiveBlur", "ThresholdMask", "ZoomBlur"
];

// Qt.<name> allowed (besides constants, which start with a capital: Qt.AlignCenter, Qt.LeftButton...).
var QT_ALLOWED = ["rgba", "rgb", "hsla", "hsva", "tint", "lighter", "darker", "colorEqual", "formatDate", "formatTime", "formatDateTime", "point", "size", "rect", "vector2d", "vector3d", "vector4d", "quaternion", "matrix4x4", "font", "binding", "callLater", "md5", "btoa"];

// Names never allowed anywhere (as a name, after a dot, or as a plain string key in [ ]).
var FORBIDDEN_NAMES = {
    "eval": "runs text as code",
    "Function": "runs text as code",
    "constructor": "reaches the function maker (runs text as code)",
    "prototype": "changes how objects behave",
    "__proto__": "changes how objects behave",
    "__defineGetter__": "changes how objects behave",
    "__defineSetter__": "changes how objects behave",
    "getPrototypeOf": "reaches the function maker",
    "setPrototypeOf": "changes how objects behave",
    "globalThis": "reaches everything",
    "this": "reaches the object around the code",
    "arguments": "reaches the caller",
    "caller": "reaches the caller",
    "callee": "reaches the caller",
    "with": "opens unrestricted access to an object's members",
    "fromCharCode": "can build rich text and addresses at runtime",
    "fromCodePoint": "can build rich text and addresses at runtime",
    "decodeURI": "can build rich text and addresses at runtime",
    "decodeURIComponent": "can build rich text and addresses at runtime",
    "unescape": "can build rich text and addresses at runtime",
    "parentChanged": "receives the parent object when it changes",
    "onParentChanged": "receives the parent object when it changes",
    "nextItemInFocusChain": "walks to other items outside the widget",
    "paste": "can read clipboard contents",
    "Popup": "attaches content to the window overlay",
    "Dialog": "attaches content to the window overlay",
    "Menu": "attaches content to the window overlay",
    "Drawer": "attaches content to the window overlay",
    "ToolTip": "attaches content to the window overlay",
    "Shortcut": "registers global keyboard shortcuts",
    "LocalStorage": "uses a database",
    "openDatabaseSync": "uses a database",
    "Loader": "loads other code",
    "createObject": "creates objects from code",
    "incubateObject": "creates objects from code",
    "createQmlObject": "loads other code",
    "createComponent": "loads other code",
    "include": "loads other code",
    "importScripts": "loads other code",
    "openUrlExternally": "opens links or programs",
    "quit": "quits SAO Utils",
    "exit": "quits SAO Utils",
    "gc": "is not for widgets",
    "while": "can loop forever (use a for loop with an end)",
    "do": "can loop forever (use a for loop with an end)",
    "WorkerScript": "runs code elsewhere",
    "Window": "reaches the window around the widget",
    "ApplicationWindow": "reaches the window around the widget",
    "SystemCall": "runs system commands",
    "NVG": "uses SAO Utils' own functions",
    "NERvGear": "uses SAO Utils' own functions",
    "WebSocket": "goes online in a way that is not allowed",
    "fetch": "goes online in a way that is not allowed",
    "Proxy": "changes how objects behave",
    "Reflect": "changes how objects behave"
};

// What may follow "parent.": its size, place, anchor lines and look.
var PARENT_MEMBERS = ["width", "height", "x", "y", "z", "left", "right", "top", "bottom", "horizontalCenter", "verticalCenter", "baseline", "implicitWidth", "implicitHeight", "opacity", "visible", "color", "radius", "scale", "rotation", "enabled", "clip"];

// These anchors members are scalar measurements; fill / centerIn and anchor lines refer to Items.
var ANCHOR_VALUE_MEMBERS = ["leftMargin", "rightMargin", "topMargin", "bottomMargin", "margins", "horizontalCenterOffset", "verticalCenterOffset", "baselineOffset"];
var OBJECT_BLOCKED_METHODS = ["values", "entries", "assign", "getOwnPropertyDescriptor", "getOwnPropertyDescriptors", "getOwnPropertyNames", "defineProperty", "defineProperties", "create"];
var ATTACHED_TYPE_NAMES = ["ListView", "GridView", "PathView", "TableView", "SwipeView", "SplitView", "StackView", "TabBar", "Tumbler", "ToolTip", "Overlay", "ScrollBar", "Layout", "Component", "Keys", "Drag", "DropArea"];
var ATTACHED_OBJECT_MEMBERS = ["view", "tabBar", "tumbler", "toolTip", "overlay", "window", "contentItem", "source", "target", "vertical", "horizontal", "layout", "group"];

// QML properties that take an address.
var URL_PROPERTIES = ["source", "url", "baseUrl", "fontSource"];

// Names to be written with a dot, never as a string in [ ] (the address checks look for them so).
var DOTTED_ONLY = ["open"].concat(URL_PROPERTIES);

// Schemes refused even when not followed by "/".
var OTHER_SCHEMES = ["file", "qrc", "nvg", "data", "javascript", "about", "blob", "image", "ftp", "ws", "wss", "mailto", "jar", "assets", "content"];

var MAX_SIZE = 2000;
var MIN_INTERVAL = 16;
var MAX_LOOP = 1000;
var MAX_PARTICLES = 1000;
// Items a model may make, and rounds of loops inside loops all together (checkSizes).
var MAX_MODEL = 1000;
var MAX_ROUNDS = 100000;

// ---- tokens
// [{type: "string" | "number" | "name" | "punct", value, line}]; comments dropped. Problems found while
// reading (template strings, regular expressions, escaped names, unclosed strings) go to problems.
function tokenize(code, problems) {
    var text = String(code || "");
    var tokens = [];
    var parens = [];
    var line = 1;
    var i = 0;
    var n = text.length;
    var punct = ["===", "!==", ">>>=", "...", "<<=", ">>=", ">>>", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "=>", "<<", ">>", "**"];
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
        if (c === "`") {
            problems.push({
                "line": line,
                "message": "template strings (`...`) are not allowed"
            });
            i++;
            continue;
        }
        if (c === "\"" || c === "'") {
            var start = line;
            var value = "";
            i++;
            var closed = false;
            while (i < n) {
                var ch = text.charAt(i);
                if (ch === c) {
                    closed = true;
                    i++;
                    break;
                }
                if (ch === "\n") {
                    line++;
                    value += ch;
                    i++;
                    continue;
                }
                if (ch === "\\") {
                    var next = text.charAt(i + 1);
                    if (next === "x") {
                        value += String.fromCharCode(parseInt(text.substr(i + 2, 2), 16));
                        i += 4;
                    } else if (next === "u") {
                        if (text.charAt(i + 2) === "{") {
                            var brace = text.indexOf("}", i);
                            value += String.fromCharCode(parseInt(text.slice(i + 3, brace), 16));
                            i = brace + 1;
                        } else {
                            value += String.fromCharCode(parseInt(text.substr(i + 2, 4), 16));
                            i += 6;
                        }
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
                        value += simple[next] !== undefined ? simple[next] : next;
                        if (next === "\n")
                            line++;

                        i += 2;
                    }
                    continue;
                }
                value += ch;
                i++;
            }
            if (!closed)
                problems.push({
                "line": start,
                "message": "a string is not closed"
            });

            tokens.push({
                "type": "string",
                "value": value,
                "line": start
            });
            continue;
        }
        if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(text.charAt(i + 1)))) {
            var m = /^(0[xX][0-9a-fA-F]+|[0-9]*\.?[0-9]+([eE][+-]?[0-9]+)?)/.exec(text.slice(i));
            tokens.push({
                "type": "number",
                "value": Number(m[0]),
                "line": line
            });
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

            tokens.push({
                "type": "name",
                "value": word,
                "line": line
            });
            continue;
        }
        // A "/" where a value is expected starts a regular expression: also after "}" (a block's end)
        // and after the ")" of if / for / while (a statement starts there). A "/" followed by a quote
        // is never a division worth having: refused as well (else a regex could hide code between
        // what looks like two strings).
        if (c === "/") {
            var prev = tokens.length ? tokens[tokens.length - 1] : null;
            var valueExpected = !prev || (prev.type === "punct" && [")", "]"].indexOf(prev.value) === -1) || (prev.type === "punct" && prev.value === ")" && prev.statement === true) || (prev.type === "name" && ["return", "typeof", "case", "in", "of", "new", "delete", "void", "else", "do"].indexOf(prev.value) !== -1) || /^\/\s*["'\/]/.test(text.substr(i, 8));
            if (valueExpected) {
                problems.push({
                    "line": line,
                    "message": "regular expressions are not allowed"
                });
                // Skip it, to keep reading what follows.
                i++;
                while (i < n && text.charAt(i) !== "/" && text.charAt(i) !== "\n") {
                    if (text.charAt(i) === "\\")
                        i++;

                    i++;
                }
                i++;
                continue;
            }
        }
        var op = null;
        for (var k = 0; k < punct.length && !op; k++)
            if (text.substr(i, punct[k].length) === punct[k])
                op = punct[k];
        op = op || c;
        var token = {
            "type": "punct",
            "value": op,
            "line": line
        };
        // "(" remembers whether if / for / while is before it; its ")" then ends that statement's head.
        if (op === "(") {
            var head = tokens.length ? tokens[tokens.length - 1] : null;
            parens.push(!!head && head.type === "name" && ["if", "for", "while", "with"].indexOf(head.value) !== -1);
        } else if (op === ")") {
            token.statement = parens.length ? parens.pop() : false;
        }
        tokens.push(token);
        i += op.length;
    }
    return tokens;
}

function isName(t, v) {
    return t && t.type === "name" && (v === undefined || t.value === v);
}

function isPunct(t, v) {
    return t && t.type === "punct" && (v === undefined || t.value === v);
}

// The top-level arguments of a call; nesting in calls, arrays, and objects does not split an argument.
function callArguments(tokens, open) {
    var args = [];
    var start = open + 1;
    var nesting = [];
    var close = -1;
    for (var i = open + 1; tokens[i]; i++) {
        var t = tokens[i];
        if (isPunct(t, ")") && nesting.length === 0) {
            close = i;
            if (i > start)
                args.push(tokens.slice(start, i));
            break;
        }
        if (isPunct(t, ",") && nesting.length === 0) {
            args.push(tokens.slice(start, i));
            start = i + 1;
            continue;
        }
        if (isPunct(t, "(") || isPunct(t, "[") || isPunct(t, "{"))
            nesting.push(t.value);
        else if (isPunct(t, ")") || isPunct(t, "]") || isPunct(t, "}"))
            nesting.pop();
    }
    return { "args": args, "close": close };
}

// An address: http(s) written out up to the host and a "/", or anything with a scheme.
function addressKind(value) {
    var s = String(value).trim();
    // A scheme: "xxx:/..." (file:///, C:/...), or a known one without slashes (data:, javascript:).
    // "hh:mm", "Temp: 20" are not addresses.
    var scheme = /^([a-z][a-z0-9+.\-]*):/i.exec(s);
    if (scheme) {
        if (scheme[1].toLowerCase() === "http" || scheme[1].toLowerCase() === "https")
            return "web";
        if (s.charAt(scheme[0].length) === "/" || s.charAt(scheme[0].length) === "\\" || OTHER_SCHEMES.indexOf(scheme[1].toLowerCase()) !== -1)
            return "other";
    }

    if (/\/\/[^\s\/\\"'<>]+/i.test(s))
        return "web";

    return "";
}

function hostsInString(value) {
    var hosts = [];
    var re = /https?:\/\/(\[[^\]]+\]|[^\/?#\s"'<>]+)/ig;
    var match;
    while ((match = re.exec(String(value))) !== null) {
        var host = match[1].replace(/[),.;]+$/, "").toLowerCase();
        var at = host.lastIndexOf("@");
        if (at !== -1)
            host = host.slice(at + 1);
        if (host && hosts.indexOf(host) === -1)
            hosts.push(host);
    }
    return hosts;
}

// The hosts a code version explicitly names in http(s) string literals.
function networkHosts(code) {
    var tokens = tokenize(code, []);
    var hosts = [];
    for (var i = 0; i < tokens.length; i++) {
        if (tokens[i].type !== "string")
            continue;
        var run = joinedStringLiterals(tokens, i);
        hostsInString(run.value).forEach(function(host) {
            if (hosts.indexOf(host) === -1)
                hosts.push(host);
        });
    }
    return hosts;
}

var RICH_EXTERNAL_CONTENT = /<\s*(?:img|link)\b|@import\b|\burl\s*\(/i;

// Qt 5.15.2 runtime probe: default Text/Label/control text, Tumbler's default delegate, and
// TextField/TextArea placeholders can load <img> URLs. Require a plain renderer or fixed literal
// before allowing those values into a widget.
var PLAIN_FORMAT_TYPES = ["Text", "Label", "TextEdit", "TextArea"];
var PLAIN_CONTENT_TYPES = ["CheckBox", "RadioButton", "Switch"];
var PLAIN_VALUE_TYPES = ["TextInput", "TextField", "Button", "ToolButton", "TabButton", "ComboBox"];

function objectEnd(tokens, open) {
    var depth = 0;
    for (var i = open; i < tokens.length; i++) {
        if (isPunct(tokens[i], "{"))
            depth++;
        else if (isPunct(tokens[i], "}") && --depth === 0)
            return i;
    }
    return -1;
}

function directProperty(tokens, open, close, name) {
    var depth = 0;
    for (var i = open + 1; i < close; i++) {
        if (depth === 0 && isName(tokens[i], name) && isPunct(tokens[i + 1], ":"))
            return i;
        if (isPunct(tokens[i], "{"))
            depth++;
        else if (isPunct(tokens[i], "}"))
            depth--;
    }
    return -1;
}

function plainFormatValue(tokens, format) {
    if (format < 0)
        return false;
    var type = tokens[format + 2];
    return (isName(type, "Text") || isName(type, "TextEdit")) && isPunct(tokens[format + 3], ".") && isName(tokens[format + 4], "PlainText");
}

function hasPlainTextFormat(tokens, open, close) {
    return plainFormatValue(tokens, directProperty(tokens, open, close, "textFormat"));
}

function hasPlainTextChild(tokens, open, close, property) {
    var child = directProperty(tokens, open, close, property);
    if (child < 0 || !isName(tokens[child + 2], "Text") || !isPunct(tokens[child + 3], "{"))
        return false;
    var childClose = objectEnd(tokens, child + 3);
    return childClose > child + 3 && childClose < close && hasPlainTextFormat(tokens, child + 3, childClose);
}

function propertyValueEnd(tokens, property, close) {
    var braces = 0;
    var brackets = 0;
    var parens = 0;
    for (var i = property + 2; i < close; i++) {
        var propertyPath = isName(tokens[i]) && (isPunct(tokens[i + 1], ":") || (isPunct(tokens[i + 1], ".") && isName(tokens[i + 2]) && isPunct(tokens[i + 3], ":")));
        if (braces === 0 && brackets === 0 && parens === 0 &&
                (isPunct(tokens[i], ";") || isPunct(tokens[i], "}") || (i > property + 2 && (propertyPath || (isName(tokens[i]) && isPunct(tokens[i + 1], "{"))))))
            return i;
        if (isPunct(tokens[i], "{")) braces++;
        else if (isPunct(tokens[i], "}")) braces--;
        else if (isPunct(tokens[i], "[")) brackets++;
        else if (isPunct(tokens[i], "]")) brackets--;
        else if (isPunct(tokens[i], "(")) parens++;
        else if (isPunct(tokens[i], ")")) parens--;
    }
    return close;
}

function qmlObjects(tokens) {
    var objects = [];
    for (var i = 0; i + 1 < tokens.length; i++) {
        if (tokens[i].type !== "name" || !isPunct(tokens[i + 1], "{"))
            continue;
        var close = objectEnd(tokens, i + 1);
        if (close < 0)
            continue;
        var idProperty = directProperty(tokens, i + 1, close, "id");
        var text = directProperty(tokens, i + 1, close, "text");
        var placeholder = directProperty(tokens, i + 1, close, "placeholderText");
        objects.push({
            "type": tokens[i].value,
            "id": idProperty >= 0 && isName(tokens[idProperty + 2]) ? tokens[idProperty + 2].value : "",
            "open": i + 1,
            "close": close,
            "format": directProperty(tokens, i + 1, close, "textFormat"),
            "plainFormat": hasPlainTextFormat(tokens, i + 1, close),
            "plainContent": hasPlainTextChild(tokens, i + 1, close, "contentItem"),
            "plainLabel": hasPlainTextChild(tokens, i + 1, close, "label"),
            "text": text,
            "textEnd": text >= 0 ? propertyValueEnd(tokens, text, close) : -1,
            "placeholderText": placeholder,
            "placeholderTextEnd": placeholder >= 0 ? propertyValueEnd(tokens, placeholder, close) : -1,
            "delegate": directProperty(tokens, i + 1, close, "delegate"),
            "title": directProperty(tokens, i + 1, close, "title")
        });
    }
    return objects;
}

function textTargetIsPlain(item, property) {
    if (!item || property === "textFormat")
        return false;
    if (property === "text") {
        if (PLAIN_FORMAT_TYPES.indexOf(item.type) !== -1)
            return item.plainFormat;
        if (PLAIN_VALUE_TYPES.indexOf(item.type) !== -1)
            return true;
        if (PLAIN_CONTENT_TYPES.indexOf(item.type) !== -1)
            return item.plainContent;
    }
    return property === "title" && item.type === "GroupBox" && item.plainLabel;
}

function plainTextRenderer(item) {
    if (!item)
        return false;
    if (PLAIN_FORMAT_TYPES.indexOf(item.type) !== -1)
        return item.plainFormat;
    if (PLAIN_VALUE_TYPES.indexOf(item.type) !== -1)
        return true;
    return PLAIN_CONTENT_TYPES.indexOf(item.type) !== -1 && item.plainContent;
}

function tumblerDelegateIsPlain(tokens, tumbler, objects, byId) {
    if (tumbler.delegate < 0)
        return false;
    var value = tokens[tumbler.delegate + 2];
    if (!isName(value))
        return false;
    var direct = null;
    if (isPunct(tokens[tumbler.delegate + 3], "{")) {
        for (var i = 0; i < objects.length; i++)
            if (objects[i].open === tumbler.delegate + 3) {
                direct = objects[i];
                break;
            }
    } else {
        direct = byId["id:" + value.value] || null;
    }
    if (!direct)
        return false;
    if (plainTextRenderer(direct))
        return true;
    if (direct.type !== "Component")
        return false;
    for (i = 0; i < objects.length; i++)
        if (objects[i].open > direct.open && objects[i].close < direct.close && plainTextRenderer(objects[i]))
            return true;
    return false;
}

function assignmentOperator(token) {
    return token && token.type === "punct" && ["=", "+=", "-=", "*=", "/=", "%=", "++", "--"].indexOf(token.value) !== -1;
}

function bindingTargetId(tokens, property, byId) {
    if (property < 0 || !isName(tokens[property + 2]))
        return null;
    var next = tokens[property + 3];
    var endOfId = isPunct(next, ";") || isPunct(next, "}") ||
        (next && next.line > tokens[property].line && isName(next) && isPunct(tokens[property + 4], ":"));
    return endOfId ? byId["id:" + tokens[property + 2].value] || null : null;
}

function checkTextTargets(tokens, add, objects) {
    objects = objects || qmlObjects(tokens);
    var byId = {};
    objects.forEach(function(item) {
        if (item.id)
            byId["id:" + item.id] = item;
    });
    var aliases = {};

    objects.forEach(function(item) {
        if (PLAIN_FORMAT_TYPES.indexOf(item.type) !== -1 && !item.plainFormat)
            add(tokens[item.open].line, qsTr("PlainText must be declared directly on %1.").arg(item.id || item.type));
        else if (item.format >= 0 && (PLAIN_FORMAT_TYPES.indexOf(item.type) === -1 || !item.plainFormat))
            add(tokens[item.format].line, qsTr("textFormat may only be declared directly as PlainText."));
        if (PLAIN_CONTENT_TYPES.indexOf(item.type) !== -1 && item.text >= 0 && !item.plainContent)
            add(tokens[item.text].line, qsTr("A PlainText contentItem is required for %1.").arg(item.id || item.type));
        if (item.type === "GroupBox" && item.title >= 0 && !item.plainLabel)
            add(tokens[item.title].line, qsTr("A PlainText label is required for %1.").arg(item.id || item.type));
        if (item.type === "Tumbler" && !tumblerDelegateIsPlain(tokens, item, objects, byId))
            add(tokens[item.open].line, qsTr("Tumbler must declare a delegate with a PlainText renderer."));
        if ((item.type === "TextField" || item.type === "TextArea") && item.placeholderText >= 0) {
            var placeholderValue = tokens[item.placeholderText + 2];
            if (!placeholderValue || placeholderValue.type !== "string" || item.placeholderTextEnd !== item.placeholderText + 3)
                add(tokens[item.placeholderText].line, qsTr("placeholderText must be a single string literal on %1.").arg(item.id || item.type));
        }
    });

    // A text alias is safe only when it points directly to a known item with a plain renderer.
    objects.forEach(function(item) {
        var depth = 0;
        for (var i = item.open + 1; i + 3 < item.close; i++) {
            if (depth === 0 && isName(tokens[i], "property") && isName(tokens[i + 1], "alias") && isName(tokens[i + 2]) && isPunct(tokens[i + 3], ":")) {
                var aliasName = tokens[i + 2].value;
                var end = i + 4;
                while (end < item.close && tokens[end].line === tokens[i].line && !isPunct(tokens[end], ";") && !isPunct(tokens[end], "}"))
                    end++;
                var targetProperty = "";
                var targetPropertyIndex = -1;
                for (var k = i + 4; k < end; k++)
                    if (isPunct(tokens[k - 1], ".") && isName(tokens[k]) && ["text", "title", "textFormat", "delegate", "placeholderText"].indexOf(tokens[k].value) !== -1) {
                        targetProperty = tokens[k].value;
                        targetPropertyIndex = k;
                    }
                if (targetProperty) {
                    var directTarget = targetPropertyIndex === i + 6 && isName(tokens[i + 4]) && isPunct(tokens[i + 5], ".") && (targetPropertyIndex + 1 === end || isPunct(tokens[targetPropertyIndex + 1], ";"));
                    var target = directTarget ? byId["id:" + tokens[i + 4].value] : null;
                    if (targetProperty === "textFormat" || targetProperty === "delegate" || targetProperty === "placeholderText") {
                        add(tokens[i].line, qsTr("An alias cannot expose textFormat, delegate, or placeholderText."));
                    } else if (!item.id || !textTargetIsPlain(target, targetProperty)) {
                        add(tokens[i].line, qsTr("A text alias must point to a known PlainText item."));
                    } else {
                        aliases["alias:" + item.id + "." + aliasName] = true;
                    }
                }
            }
            if (isPunct(tokens[i], "{"))
                depth++;
            else if (isPunct(tokens[i], "}"))
                depth--;
        }
    });

    var targetFromBinding = function(binding, property) {
        var targetProperty = directProperty(tokens, binding.open, binding.close, "target");
        var target = bindingTargetId(tokens, targetProperty, byId);
        var safe = textTargetIsPlain(target, property) || (target && aliases["alias:" + target.id + "." + property] === true);
        if (!safe)
            add(tokens[binding.open].line, qsTr("Text or title writes must target an item with a known PlainText renderer."));
    };

    objects.forEach(function(item) {
        if (item.type === "Binding") {
            var property = directProperty(tokens, item.open, item.close, "property");
            if (property >= 0) {
                var value = tokens[property + 2];
                var propertyEnd = propertyValueEnd(tokens, property, item.close);
                if (!value || value.type !== "string" || propertyEnd !== property + 3) {
                    add(tokens[property].line, qsTr("A Binding property must be literal so text safety can be checked."));
                } else if (value.value === "textFormat" || value.value === "delegate" || value.value === "placeholderText") {
                    add(tokens[property].line, qsTr("Binding cannot change textFormat, delegate, or placeholderText."));
                } else if (value.value === "text" || value.value === "title" || aliases["alias:" + ((directProperty(tokens, item.open, item.close, "target") >= 0 && isName(tokens[directProperty(tokens, item.open, item.close, "target") + 2])) ? tokens[directProperty(tokens, item.open, item.close, "target") + 2].value : "") + "." + value.value]) {
                    targetFromBinding(item, value.value);
                }
            }
        } else if (item.type === "PropertyChanges") {
            var targetProperty = directProperty(tokens, item.open, item.close, "target");
            var target = bindingTargetId(tokens, targetProperty, byId);
            var namedProperty = directProperty(tokens, item.open, item.close, "property");
            if (namedProperty >= 0) {
                var namedValue = tokens[namedProperty + 2];
                var namedEnd = propertyValueEnd(tokens, namedProperty, item.close);
                if (!namedValue || namedValue.type !== "string" || namedEnd !== namedProperty + 3)
                    add(tokens[namedProperty].line, qsTr("PropertyChanges property must be a single string literal."));
                else if (["textFormat", "delegate", "placeholderText"].indexOf(namedValue.value) !== -1)
                    add(tokens[namedProperty].line, qsTr("PropertyChanges cannot change textFormat, delegate, or placeholderText."));
            }
            var changeDepth = 0;
            for (var p = item.open + 1; p < item.close; p++) {
                if (changeDepth > 0) {
                    if (isPunct(tokens[p], "{")) changeDepth++;
                    else if (isPunct(tokens[p], "}")) changeDepth--;
                    continue;
                }
                if (!isName(tokens[p]) || !isPunct(tokens[p + 1], ":"))
                    continue;
                var propertyName = tokens[p].value;
                if (propertyName === "textFormat" || propertyName === "delegate" || propertyName === "placeholderText")
                    add(tokens[p].line, qsTr("PropertyChanges cannot change textFormat, delegate, or placeholderText."));
                else if (propertyName === "text" || propertyName === "title") {
                    if (!textTargetIsPlain(target, propertyName))
                        add(tokens[p].line, qsTr("Text or title writes must target an item with a known PlainText renderer."));
                }
                if (isPunct(tokens[p + 2], "{")) changeDepth = 1;
            }
        }
    });

    for (var j = 0; j < tokens.length; j++) {
        var token = tokens[j];
        if (isName(token, "textFormat") && isPunct(tokens[j - 1], "."))
            add(token.line, qsTr("textFormat may only be declared directly as PlainText."));
        var writesMember = assignmentOperator(tokens[j + 1]) || isPunct(tokens[j - 2], "++") || isPunct(tokens[j - 2], "--");
        if (isName(token) && (token.value === "delegate" || token.value === "placeholderText") && isPunct(tokens[j - 1], ".") && writesMember)
            add(token.line, qsTr("This text-rendering property cannot be changed from code."));
        if (token.type === "string" && (token.value === "textFormat" || token.value === "text" || token.value === "title") && isPunct(tokens[j - 1], "[") && isPunct(tokens[j + 1], "]")) {
            if (token.value === "textFormat" || assignmentOperator(tokens[j + 2]))
                add(token.line, token.value === "textFormat" ? qsTr("textFormat may only be declared directly as PlainText.") : qsTr("Text or title writes must target an item with a known PlainText renderer."));
        }
        if (isPunct(token, "[")) {
            var closeBracket = j + 1;
            var key = "";
            var keyOk = true;
            var wantString = true;
            while (closeBracket < tokens.length && !isPunct(tokens[closeBracket], "]")) {
                if (wantString && tokens[closeBracket].type === "string") {
                    key += tokens[closeBracket].value;
                    wantString = false;
                } else if (!wantString && isPunct(tokens[closeBracket], "+")) {
                    wantString = true;
                } else {
                    keyOk = false;
                }
                closeBracket++;
            }
            if (wantString || !isPunct(tokens[closeBracket], "]"))
                keyOk = false;
            var receiver = isName(tokens[j - 1]) ? byId["id:" + tokens[j - 1].value] : null;
            var simpleReceiver = isName(tokens[j - 1]) && !isPunct(tokens[j - 2], ".") && !isPunct(tokens[j - 2], "]") && !isPunct(tokens[j - 2], ")");
            var writesKey = assignmentOperator(tokens[closeBracket + 1]) || isPunct(tokens[j - 2], "++") || isPunct(tokens[j - 2], "--");
            if (keyOk && key === "textFormat")
                add(token.line, qsTr("textFormat may only be declared directly as PlainText."));
            else if (keyOk && (key === "delegate" || key === "placeholderText") && writesKey)
                add(token.line, qsTr("This text-rendering property cannot be changed from code."));
            else if (!keyOk && writesKey && (!simpleReceiver || (receiver && (PLAIN_FORMAT_TYPES.indexOf(receiver.type) !== -1 || receiver.type === "Tumbler" || receiver.type === "TextField" || receiver.type === "TextArea"))))
                add(token.line, qsTr("A computed key cannot write text-rendering properties."));
        }
        if (!isName(token) || !isPunct(tokens[j - 1], ".") || !writesMember)
            continue;
        var property = token.value;
        if (property !== "text" && property !== "title")
            continue;
        var ownerToken = tokens[j - 2];
        var simpleIdReceiver = isName(ownerToken) && !isPunct(tokens[j - 3], ".") && !isPunct(tokens[j - 3], "]") && !isPunct(tokens[j - 3], ")");
        var owner = simpleIdReceiver ? byId["id:" + ownerToken.value] : null;
        var safe = textTargetIsPlain(owner, property) || (owner && aliases["alias:" + owner.id + "." + property] === true);
        if (!safe)
            add(token.line, qsTr("Text or title writes must target an item with a known PlainText renderer."));
    }
}

function isPlainTextValueToken(tokens, tokenIndex, objects) {
    for (var n = 0; n < objects.length; n++) {
        var item = objects[n];
        if (item.plainFormat && item.text >= 0 && tokenIndex > item.text + 1 && tokenIndex < item.textEnd)
            return true;
    }
    return false;
}

// Join consecutive string literals so a markup token split with `+` is still visible to the check.
function joinedStringLiterals(tokens, start) {
    var value = tokens[start].value;
    var end = start;
    while (isPunct(tokens[end + 1], "+") && tokens[end + 2] && tokens[end + 2].type === "string") {
        value += tokens[end + 2].value;
        end += 2;
    }
    return { "value": value, "end": end };
}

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
    var T = function(j) {
        return tokens[j];
    };
    var textObjects = qmlObjects(tokens);
    checkTextTargets(tokens, add, textObjects);
    // Loop counters: for (var|let NAME = ... (checkFor keeps the start to a number or a .length, so
    // the counter holds a number)
    var counters = {
        "index": -1
    };
    // The ids the code gives its own items: an effect's "source: someId" points at one of them.
    var ids = {};
    for (var d = 0; d + 2 < tokens.length; d++)
        if (isName(T(d), "id") && isPunct(T(d + 1), ":") && isName(T(d + 2)))
            ids[T(d + 2).value] = true;
    for (var j = 0; j + 4 < tokens.length; j++)
        if (isName(T(j), "for") && isPunct(T(j + 1), "(") && (isName(T(j + 2), "var") || isName(T(j + 2), "let")) && isName(T(j + 3)) && isPunct(T(j + 4), "="))
            counters[T(j + 3).value] = j + 3;

    // A counter (or index) given another value anywhere else is not a counter: "k = 'constructor'"
    // after its loop would open [k].
    for (j = 0; j < tokens.length; j++)
        if (isName(T(j)) && counters.hasOwnProperty(T(j).value) && counters[T(j).value] !== j && (isPunct(T(j + 1), "=") || isPunct(T(j + 1), "+=") || isPunct(T(j + 1), "-=") || isName(T(j - 1), "var") || isName(T(j - 1), "let") || isName(T(j - 1), "const")) && !isPunct(T(j - 1), "."))
            counters[T(j).value] = false;

    // Nor is a name that is also a parameter (function (o, k), k => ..., catch (k)): it holds whatever
    // the caller gives.
    for (j = 0; j < tokens.length; j++) {
        var params = [];
        if ((isName(T(j), "function") || isName(T(j), "catch")) && (isPunct(T(j + 1), "(") || (isName(T(j + 1)) && isPunct(T(j + 2), "(")))) {
            var p0 = isPunct(T(j + 1), "(") ? j + 2 : j + 3;
            for (var p1 = p0; T(p1) && !isPunct(T(p1), ")"); p1++)
                if (isName(T(p1)))
                    params.push(T(p1).value);

        }
        if (isPunct(T(j), "=>")) {
            if (isName(T(j - 1)))
                params.push(T(j - 1).value);
            else if (isPunct(T(j - 1), ")"))
                for (var p2 = j - 2; T(p2) && !isPunct(T(p2), "("); p2--)
                    if (isName(T(p2)))
                        params.push(T(p2).value);

        }
        params.forEach(function(name) {
            if (counters.hasOwnProperty(name))
                counters[name] = false;

        });
    }

    for (j = 0; j < tokens.length; j++) {
        var t = T(j);
        var before = T(j - 1);
        var after = T(j + 1);
        // ---- imports
        if (isName(t, "import") && (!before || isPunct(before, ";") || before.line < t.line)) {
            var target = after;
            if (target && target.type === "string") {
                add(t.line, "import \"" + target.value + "\": imports of files or folders are not allowed");
                continue;
            }
            var module = "";
            var k2 = j + 1;
            while (T(k2) && (isName(T(k2)) || isPunct(T(k2), ".")) && T(k2).line === t.line) {
                module += T(k2).value;
                k2++;
            }
            if (ALLOWED_MODULES.indexOf(module) === -1)
                add(t.line, "import " + module + ": not an allowed module");

            continue;
        }
        if (t.type === "name") {
            var memberOf = isPunct(before, ".") ? T(j - 2) : null;
            if (/^[A-Z]/.test(t.value) && isPunct(after, "{") && ALLOWED_TYPES.indexOf(t.value) === -1) {
                add(t.line, t.value + ": this type cannot be used in a widget");
                continue;
            }
            // ---- names never allowed (a property named like one, e.g. "exit:", is fine in QML only
            // when it is not reached: so they are refused everywhere)
            if (FORBIDDEN_NAMES.hasOwnProperty(t.value)) {
                // "do" / "while" only as statements; QML has no property called so.
                add(t.line, t.value + ": " + FORBIDDEN_NAMES[t.value]);
                continue;
            }
            // ---- Qt.<member>
            if (t.value === "Qt" && !memberOf) {
                if (!isPunct(after, ".") || !isName(T(j + 2))) {
                    add(t.line, "Qt: only Qt.<function> may be used");
                    continue;
                }
                var member = T(j + 2).value;
                if (!/^[A-Z]/.test(member) && QT_ALLOWED.indexOf(member) === -1)
                    add(t.line, "Qt." + member + ": not allowed in a widget");

                continue;
            }
            // Object.keys returns names only. Other Object members can return/copy object references,
            // and Object itself may not be aliased to get around this check.
            if (t.value === "Object" && !memberOf) {
                var objectMethod = isPunct(after, ".") ? T(j + 2) : null;
                if (!objectMethod || objectMethod.type !== "name" || OBJECT_BLOCKED_METHODS.indexOf(objectMethod.value) !== -1 || objectMethod.value !== "keys")
                    add(t.line, "Object: only Object.keys is allowed");

                continue;
            }
            // JSON.parse creates a new data-only tree. JSON.stringify with a replacer can instead walk
            // every reachable property, so only a no-replacer call (and literal indentation) is safe.
            if (t.value === "JSON" && !memberOf) {
                var jsonMethod = isPunct(after, ".") ? T(j + 2) : null;
                if (!jsonMethod || jsonMethod.type !== "name" || !isPunct(T(j + 3), "(")) {
                    add(t.line, "JSON: only direct JSON.parse(...) or checked JSON.stringify(...) calls are allowed");
                    continue;
                }
                if (jsonMethod.value === "stringify") {
                    var stringifyArgs = callArguments(tokens, j + 3);
                    var args = stringifyArgs.args;
                    var oneArg = args.length === 1;
                    var safeIndent = args.length === 3 && args[1].length === 1 && isName(args[1][0], "null") && args[2].length === 1 && (args[2][0].type === "number" || args[2][0].type === "string");
                    if (!(oneArg || safeIndent) || stringifyArgs.close < 0)
                        add(t.line, "JSON.stringify(): only one argument, or null plus a literal indentation, is allowed");
                } else if (jsonMethod.value !== "parse") {
                    add(t.line, "JSON: only parse and checked stringify calls are allowed");
                }
                continue;
            }
            // Attached types often expose their owner (or a window-wide object). Permit type syntax and
            // scalar/event attached members, but refuse the attached type as a value and object members.
            var attachedType = ATTACHED_TYPE_NAMES.indexOf(t.value) !== -1;
            var attachedMemberAccess = !!memberOf && /^[A-Z]/.test(t.value) && isPunct(after, ".");
            if (attachedType || attachedMemberAccess) {
                if (isPunct(after, "{"))
                    continue;
                if (isPunct(after, ".") && isName(T(j + 2))) {
                    var attachedMember = T(j + 2);
                    var attachedTail = T(j + 3);
                    var attachedWrite = isPunct(attachedTail, ":") || isPunct(attachedTail, "=") || isPunct(attachedTail, "+=") || isPunct(attachedTail, "-=") || isPunct(attachedTail, "*=") || isPunct(attachedTail, "/=") || isPunct(attachedTail, "%=");
                    if (ATTACHED_OBJECT_MEMBERS.indexOf(attachedMember.value) !== -1 && !attachedWrite)
                        add(t.line, t.value + "." + attachedMember.value + ": may expose an object outside the widget");
                    continue;
                }
                add(t.line, t.value + ": an attached type may not be used as a value");
                continue;
            }
            // The anchors object is never a value: only bindings/groups, assignment targets, and scalar
            // margin/offset reads are needed by a widget.
            if (t.value === "anchors") {
                if (isPunct(after, "{"))
                    continue;
                if (isPunct(after, ".")) {
                    var anchorMember = T(j + 2);
                    var anchorTail = T(j + 3);
                    var isAnchorName = anchorMember && anchorMember.type === "name";
                    var isAssignment = isPunct(anchorTail, "=") || isPunct(anchorTail, "+=") || isPunct(anchorTail, "-=") || isPunct(anchorTail, "*=") || isPunct(anchorTail, "/=") || isPunct(anchorTail, "%=");
                    if (isAnchorName && (isPunct(anchorTail, ":") || isAssignment || ANCHOR_VALUE_MEMBERS.indexOf(anchorMember.value) !== -1))
                        continue;
                }
                add(t.line, "anchors: may only be a binding/group, an assignment target, or a margin/offset value");
                continue;
            }
            // Keep DropArea's event and drag objects inline; aliases could hide a later .source read.
            if ((t.value === "drop" || t.value === "drag") && !memberOf) {
                if (!isPunct(after, "."))
                    add(t.line, t.value + ": may only be used inline with safe drag properties");
                continue;
            }
            // ---- parent: never climbed
            if (t.value === "parent") {
                if (isPunct(before, ".")) {
                    add(t.line, ".parent: a widget may not climb out of itself");
                    continue;
                }
                if (isPunct(after, "[")) {
                    add(t.line, "parent: a widget may not access a member through parent");
                    continue;
                }
                if (isPunct(after, ".")) {
                    var pm = T(j + 2);
                    if (!pm || pm.type !== "name" || PARENT_MEMBERS.indexOf(pm.value) === -1)
                        add(t.line, "parent." + (pm ? pm.value : "") + ": only parent's size, place and anchor lines may be used");

                    continue;
                }
                // As a value: "anchors.fill: parent", "anchors.centerIn: parent", "anchors.left: parent.left"
                var bindingOf = isPunct(before, ":") ? T(j - 2) : null;
                var isAnchor = bindingOf && bindingOf.type === "name" && ["fill", "centerIn"].indexOf(bindingOf.value) !== -1 && ((isPunct(T(j - 3), ".") && isName(T(j - 4), "anchors")) || (isPunct(T(j - 3), "{") && isName(T(j - 4), "anchors")));
                var endsHere = !after || isPunct(after, ";") || isPunct(after, "}") || after.line > t.line;
                if (!(isAnchor && endsHere))
                    add(t.line, "parent: may only be used as parent.<size or anchor> or as an anchor");

                continue;
            }
            // ---- going online
            if (t.value === "XMLHttpRequest") {
                if (!allowNetwork)
                    add(t.line, "XMLHttpRequest: goes online (Network is off)", true);

                continue;
            }
            if ((t.value === "source" || t.value === "target") && isPunct(before, ".") && (isName(memberOf, "drop") || isName(memberOf, "drag"))) {
                var dragWrite = isPunct(after, ":") || isPunct(after, "=") || isPunct(after, "+=") || isPunct(after, "-=") || isPunct(after, "*=") || isPunct(after, "/=") || isPunct(after, "%=");
                if (!dragWrite)
                    add(t.line, memberOf.value + "." + t.value + ": reading drag object references is not allowed");
                continue;
            }
            if (t.value === "drag" && isPunct(before, ".")) {
                var dragMember = T(j + 2);
                var dragTail = T(j + 3);
                if (!(isName(dragMember, "target") && (isPunct(dragTail, ":") || isPunct(dragTail, "=") || isPunct(dragTail, "+=") || isPunct(dragTail, "-=") || isPunct(dragTail, "*=") || isPunct(dragTail, "/=") || isPunct(dragTail, "%="))))
                    add(t.line, ".drag: may only be used directly as a target binding");
                continue;
            }
            // ---- QML properties that take an address: the value must be a string, written out
            if (URL_PROPERTIES.indexOf(t.value) !== -1 && isPunct(after, ":") && !memberOf) {
                var v = T(j + 2);
                var w = T(j + 3);
                var ownItem = isName(v) && ids[v.value] === true && (!w || isPunct(w, ";") || isPunct(w, "}") || w.line > v.line);
                if (!ownItem && !startsWithAddress(v, true))
                    add(t.line, t.value + ": an address must start written out (\"https://host/...\"), not computed");

                continue;
            }
            // ---- the same properties given a value in JavaScript (img.source = ..., source = ...)
            if (URL_PROPERTIES.indexOf(t.value) !== -1 && (isPunct(after, "=") || isPunct(after, "+="))) {
                if (isPunct(after, "+=") || !startsWithAddress(T(j + 2), true))
                    add(t.line, t.value + " = : an address must start written out (\"https://host/...\"), not computed");

                continue;
            }
            // ---- .open only called at once (var o = r.open; o(..., address) would skip the check)
            if (t.value === "open" && isPunct(before, ".") && !isPunct(after, "(")) {
                add(t.line, ".open: may only be called directly (r.open(\"GET\", \"https://host/...\"))");
                continue;
            }
            // ---- XMLHttpRequest's open(method, address): the address starts written out
            if (t.value === "open" && isPunct(before, ".") && isPunct(after, "(") && !isPunct(T(j + 2), ")")) {
                var commas = [];
                var nesting = [];
                var close = j + 2;
                for (; T(close); close++) {
                    if (isPunct(T(close), ")") && nesting.length === 0)
                        break;
                    if (isPunct(T(close), ",") && nesting.length === 0)
                        commas.push(close);
                    if (isPunct(T(close), "(") || isPunct(T(close), "[") || isPunct(T(close), "{"))
                        nesting.push(T(close).value);
                    else if (isPunct(T(close), ")") || isPunct(T(close), "]") || isPunct(T(close), "}"))
                        nesting.pop();
                }
                if (commas.length && !startsWithAddress(T(commas[0] + 1), false))
                    add(t.line, "open(): the address must start written out (\"https://host/...\"), not computed");
                if (commas.length > 1) {
                    var asyncArg = commas[1] + 1;
                    if (!(isName(T(asyncArg), "true") && asyncArg + 1 === close))
                        add(t.line, "open(): synchronous or computed async mode is not allowed");
                }

                continue;
            }
            // ---- limits
            if ((t.value === "width" || t.value === "height" || t.value === "implicitWidth" || t.value === "implicitHeight") && isPunct(after, ":") && T(j + 2) && T(j + 2).type === "number" && T(j + 2).value > MAX_SIZE) {
                add(t.line, t.value + ": " + T(j + 2).value + " is larger than " + MAX_SIZE);
                continue;
            }
            if (t.value === "interval" && isPunct(after, ":") && T(j + 2) && T(j + 2).type === "number" && T(j + 2).value < MIN_INTERVAL) {
                add(t.line, "interval: " + T(j + 2).value + " ms is shorter than " + MIN_INTERVAL + " ms");
                continue;
            }
            if (t.value === "interval" && isPunct(after, ":") && (!T(j + 2) || T(j + 2).type !== "number" || (T(j + 3) && T(j + 3).line === t.line && !isPunct(T(j + 3), ";") && !isPunct(T(j + 3), "}")))) {
                add(t.line, "interval: use a literal number of at least " + MIN_INTERVAL + " ms");
                continue;
            }
            if ((t.value === "emitRate" || t.value === "maximumEmitted" || t.value === "count") && isPunct(after, ":") && T(j + 2) && T(j + 2).type === "number" && T(j + 2).value > MAX_PARTICLES) {
                add(t.line, t.value + ": " + T(j + 2).value + " is more than " + MAX_PARTICLES);
                continue;
            }
            // ---- for loops: an end that is a number up to MAX_LOOP or a .length / .count
            if (t.value === "for" && isPunct(after, "(")) {
                checkFor(tokens, j, add);
                continue;
            }
            if ((t.value === "fill" || t.value === "centerIn") && isPunct(before, ".") && isName(T(j - 2), "anchors") && !(isPunct(after, ":") || isPunct(after, "=") || isPunct(after, "+=")))
                add(t.line, "anchors." + t.value + ": may only be used as a binding or assignment target");
        }
        if (t.type === "string") {
            var literalRun = joinedStringLiterals(tokens, j);
            var kind = addressKind(literalRun.value);
            var plainTextValue = isPlainTextValueToken(tokens, j, textObjects);
            if (!plainTextValue && kind === "web" && hostsInString(literalRun.value).length === 0)
                add(t.line, "http(s): the host must be written out so Network access can be limited to it");
            if (!plainTextValue && kind === "other")
                add(t.line, "\"" + t.value.slice(0, 40) + "\": only http(s) addresses are allowed");
            else if (!plainTextValue && kind === "web" && !allowNetwork)
                add(t.line, "\"" + t.value.slice(0, 40) + "\": loads from the Internet (Network is off)", true);
            var richExternal = RICH_EXTERNAL_CONTENT.test(t.value) || RICH_EXTERNAL_CONTENT.test(literalRun.value);
            if (richExternal && !plainTextValue)
                add(t.line, "rich text may not load images, links, imports, or external URLs");
            // A string with a scheme glued from pieces ("fi" + "le:") is caught by its pieces:
            // "le:..." has a scheme too. A bare "file" next to "+" and a string with ":" is refused:
            if (/^[a-z]+$/i.test(t.value) && isPunct(after, "+") && T(j + 2) && T(j + 2).type === "string" && /^[a-z0-9+.\-]*:/i.test(T(j + 2).value))
                add(t.line, "\"" + t.value + "\" + \"" + T(j + 2).value.slice(0, 20) + "\": an address glued from pieces");

            if ((FORBIDDEN_NAMES.hasOwnProperty(t.value) || t.value === "parent") && isPunct(before, "["))
                add(t.line, "[\"" + t.value + "\"]: " + (FORBIDDEN_NAMES[t.value] || "climbs out of the widget"));
            if (t.value === "anchors" && isPunct(before, "["))
                add(t.line, "[\"anchors\"]: the anchors object may not be accessed by key");
            if (ATTACHED_TYPE_NAMES.indexOf(t.value) !== -1 && isPunct(before, "["))
                add(t.line, "[\"" + t.value + "\"]: attached types may not be accessed by key");
            if (t.value === "stringify" && isPunct(before, "[") && isName(T(j - 2), "JSON"))
                add(t.line, "JSON[\"stringify\"]: call JSON.stringify directly with safe arguments");
            if ((t.value === "source" || t.value === "target") && isPunct(before, "[") && (isName(T(j - 2), "drop") || isName(T(j - 2), "drag")))
                add(t.line, "[\"" + t.value + "\"]: drag object references may not be read");
            if (OBJECT_BLOCKED_METHODS.indexOf(t.value) !== -1 && isPunct(before, "[") && isName(T(j - 2), "Object"))
                add(t.line, "Object[\"" + t.value + "\"]: only Object.keys is allowed");
            // x["open"], x["source"]: the address checks look for .open( and source: / .source =
            if (DOTTED_ONLY.indexOf(t.value) !== -1 && isPunct(before, "["))
                add(t.line, "[\"" + t.value + "\"]: write ." + t.value + " instead");

            // Bracketed anchors objects can expose Item references just like dotted access.
            if (t.value === "anchors" && isPunct(before, "[") && isPunct(T(j + 1), "]") && (isPunct(T(j + 2), ".") || isPunct(T(j + 2), "["))) {
                var nextMember = T(j + 3);
                var afterMember = isPunct(T(j + 2), ".") ? T(j + 4) : T(j + 5);
                if (nextMember && (nextMember.type === "string" || nextMember.type === "name") && (nextMember.value === "fill" || nextMember.value === "centerIn") && !(isPunct(afterMember, ":") || isPunct(afterMember, "=") || isPunct(afterMember, "+=")))
                    add(t.line, "anchors." + nextMember.value + ": may only be used as a binding or assignment target");
            }

            continue;
        }
        if (isPunct(t, "..."))
            add(t.line, "...: object and array spread are not allowed");
        // ---- [ ] after a value: what is inside must be a number, a plain string or a counter. After
        // anything that can end a value (a name, a string, a number, ")", "]", "}") it is a member, not
        // a list: function() {}[...] and 0[...] too.
        if (isPunct(t, "[") && before && (before.type === "name" && ["return", "typeof", "case", "in", "of", "new", "delete", "void", "var", "let", "const", "else", "do"].indexOf(before.value) === -1 || isPunct(before, ")") || isPunct(before, "]") || isPunct(before, "}") || before.type === "string" || before.type === "number")) {
            var depth = 0;
            var ok = true;
            for (var q = j + 1; q < tokens.length; q++) {
                var u = T(q);
                if (isPunct(u, "["))
                    depth++;

                if (isPunct(u, "]")) {
                    if (depth === 0)
                        break;

                    depth--;
                }
                var fine = u.type === "number" || (u.type === "string" && !FORBIDDEN_NAMES.hasOwnProperty(u.value) && q === j + 1 && isPunct(T(q + 1), "]")) || (u.type === "name" && counters.hasOwnProperty(u.value) && counters[u.value] !== false) || (isPunct(u) && ["+", "-", "*", "/", "%", "(", ")"].indexOf(u.value) !== -1);
                if (!fine) {
                    ok = false;
                    break;
                }
            }
            if (!ok)
                add(t.line, "[ ]: only a number, a written-out name or a loop counter may go between [ ]");

        }
    }
    checkSizes(tokens, add);
    problems.sort(function(a, b) {
        return a.line - b.line;
    });
    // One line per problem kind and line.
    var seen = {};
    return problems.filter(function(p) {
        var key = p.line + "|" + p.message;
        if (seen[key])
            return false;

        seen[key] = true;
        return true;
    });
}

// ---- sizes: what could freeze SAO Utils while each part is within its own limit (all of it runs on
// SAO Utils' one thread): a model of millions of items, loops inside loops (each up to MAX_LOOP, so
// a billion rounds), huge strings or lists made at once.
// - model: (Repeater, ListView, GridView, PathView...) any number written there up to MAX_MODEL;
// - for loops inside for loops: the ends multiplied up to MAX_ROUNDS (a .length end counts as MAX_LOOP);
// - .repeat( / .padStart( / .padEnd( and Array( / new Array(: a written number up to MAX_MODEL.
function checkSizes(tokens, add) {
    var T = function(j) {
        return tokens[j];
    };
    for (var j = 0; j < tokens.length; j++) {
        var t = T(j);
        if (isName(t, "model") && isPunct(T(j + 1), ":") && !isPunct(T(j - 1), ".")) {
            // the value: up to the end of its line
            var modelTokens = [];
            var modelDepth = 0;
            for (var q = j + 2; q < tokens.length && T(q).line === t.line; q++) {
                if (modelDepth === 0 && (isPunct(T(q), ";") || isPunct(T(q), "}")))
                    break;
                modelTokens.push(T(q));
                if (isPunct(T(q), "(") || isPunct(T(q), "[") || isPunct(T(q), "{"))
                    modelDepth++;
                else if (isPunct(T(q), ")") || isPunct(T(q), "]") || isPunct(T(q), "}"))
                    modelDepth--;
                if (T(q).type === "number" && T(q).value > MAX_MODEL) {
                    add(t.line, "model: " + T(q).value + " items are more than " + MAX_MODEL);
                    break;
                }
            }
            if (modelTokens.some(function(u) { return isPunct(u, "*"); })) {
                var factors = modelTokens.filter(function(u) { return u.type === "number"; });
                var hasName = modelTokens.some(function(u) { return u.type === "name"; });
                var product = factors.reduce(function(total, u) { return total * u.value; }, 1);
                if (hasName || product > MAX_MODEL)
                    add(t.line, "model: products must be statically bounded to " + MAX_MODEL + " items");
            }
        }
        var sized = (isName(t, "repeat") || isName(t, "padStart") || isName(t, "padEnd")) && isPunct(T(j - 1), ".") || isName(t, "Array") && !isPunct(T(j - 1), ".");
        if (sized && isPunct(T(j + 1), "(")) {
            var arg = T(j + 2);
            // Array() / Array(a, b, ...) list what they hold; a single number is a size
            var single = arg && isPunct(T(j + 3), ")");
            if (isName(t, "Array") ? single && arg.type !== "string" && !(arg.type === "number" && arg.value <= MAX_MODEL) : !(arg && arg.type === "number" && arg.value <= MAX_MODEL))
                add(t.line, t.value + "(...): only a written number up to " + MAX_MODEL);
        }
    }
    // Loops inside loops: [{end: index of the body's last token, rounds}] of the loops around.
    var around = [];
    for (j = 0; j < tokens.length; j++) {
        while (around.length > 0 && j > around[around.length - 1].end)
            around.pop();
        if (!(isName(T(j), "for") && isPunct(T(j + 1), "(")))
            continue;

        // the head: ( ... ) and its end condition (between the two ;)
        var depth = 0;
        var semis = 0;
        var rounds = 0;
        var close = -1;
        for (var k = j + 1; k < tokens.length; k++) {
            if (isPunct(T(k), "("))
                depth++;

            if (isPunct(T(k), ")") && --depth === 0) {
                close = k;
                break;
            }
            if (depth === 1 && isPunct(T(k), ";"))
                semis++;
            else if (semis === 1 && T(k).type === "number")
                rounds = Math.max(rounds, T(k).value);
            else if (semis === 1 && (isName(T(k), "length") || isName(T(k), "count")))
                rounds = Math.max(rounds, MAX_LOOP);
        }
        if (close === -1)
            break;

        // the body: { ... } or one statement up to ;
        var end = close + 1;
        if (isPunct(T(end), "{")) {
            for (var b = 0; end < tokens.length; end++) {
                if (isPunct(T(end), "{"))
                    b++;

                if (isPunct(T(end), "}") && --b === 0)
                    break;

            }
        } else {
            while (end < tokens.length && !isPunct(T(end), ";"))
                end++;
        }
        rounds = Math.max(1, semis === 2 ? rounds : MAX_LOOP);
        var total = around.reduce(function(product, loop) {
            return product * loop.rounds;
        }, rounds);
        if (around.length > 0 && total > MAX_ROUNDS)
            add(T(j).line, "for inside for: about " + total + " rounds in all, more than " + MAX_ROUNDS);

        around.push({
            "end": end,
            "rounds": rounds
        });
    }
}

// A value starting with a written-out web address string ("https://host/..." + ...); orEmpty: "" too.
// (Whether the Network allows it is checked on the string itself.)
function startsWithAddress(token, orEmpty) {
    if (!token || token.type !== "string")
        return false;

    return addressKind(token.value) === "web" || (orEmpty && token.value === "");
}

// for ( ... ; <end> ; ... ): the end compares with a number up to MAX_LOOP, or with x.length / x.count.
// for (x in y) and for (x of y) go over what is there.
function checkFor(tokens, j, add) {
    var depth = 0;
    var parts = [[]];
    for (var q = j + 1; q < tokens.length; q++) {
        var u = tokens[q];
        if (u.type === "punct" && u.value === "(") {
            depth++;
            if (depth === 1)
                continue;

        }
        if (u.type === "punct" && u.value === ")") {
            depth--;
            if (depth === 0)
                break;

        }
        if (depth === 1 && u.type === "punct" && u.value === ";") {
            parts.push([]);
            continue;
        }
        parts[parts.length - 1].push(u);
    }
    if ((parts[0] || []).some(function(token) {
        return token.type === "name" && token.value === "of";
    })) {
        add(tokens[j].line, "for...of: iterating object values is not allowed");
        return ;
    }
    if (parts.length === 1)
        return ;

    // for (x in / of y)
    var cond = parts[1] || [];
    var numbers = cond.filter(function(u) {
        return u.type === "number";
    });
    var bounded = cond.some(function(u, k) {
        return u.type === "name" && (u.value === "length" || u.value === "count") && k > 0 && cond[k - 1].type === "punct" && cond[k - 1].value === ".";
    }) || (numbers.length > 0 && numbers.every(function(u) {
        return u.value <= MAX_LOOP;
    }));
    if (cond.length === 0 || !bounded) {
        add(tokens[j].line, "for: a loop needs an end (a number up to " + MAX_LOOP + " or a .length)");
        return ;
    }
    // The counter must walk toward the end: i < / <= end with i++, ++i or i += <number>; i > / >= end
    // with i--, --i or i -= <number>; not given another value inside the loop; and a .length end's
    // list not grown inside it.
    var init = parts[0] || [];
    var update = parts[2] || [];
    var start = (init[0] && init[0].type === "name" && ["var", "let"].indexOf(init[0].value) !== -1) ? 1 : 0;
    var counter = init[start] && init[start].type === "name" && init[start + 1] && init[start + 1].value === "=" ? init[start].value : "";
    var bad = function(why) {
        add(tokens[j].line, "for: " + why);
    };
    if (!counter)
        return bad("the loop needs a counter set at its start (for (var i = 0; ...))");

    // The comparison with the counter: "i < end" (or "end > i", turned round).
    var dir = "";
    for (var c = 0; c < cond.length && !dir; c++) {
        var cmp = cond[c];
        if (cmp.type !== "punct" || ["<", "<=", ">", ">="].indexOf(cmp.value) === -1)
            continue;

        var left = cond[c - 1];
        var right = cond[c + 1];
        var up = cmp.value.charAt(0) === "<";
        if (left && left.type === "name" && left.value === counter)
            dir = up ? "up" : "down";
        else if (right && right.type === "name" && right.value === counter)
            dir = up ? "down" : "up";
    }
    if (!dir)
        return bad("the end must compare the counter " + counter + " (" + counter + " < end)");

    var step = update.map(function(u) {
        return u.type === "number" ? "N" : u.value;
    }).join(" ");
    var forward = dir === "up" ? [counter + " ++", "++ " + counter, counter + " += N"] : [counter + " --", "-- " + counter, counter + " -= N"];
    var stepNumber = update.length === 3 && update[2].type === "number" ? update[2].value : 1;
    if (forward.indexOf(step) === -1 || stepNumber <= 0)
        return bad("the counter must step toward the end (" + (dir === "up" ? counter + "++" : counter + "--") + ")");

    // Where the counter starts: a number, or something with .length / .count (count down from it).
    var from = init.slice(start + 2);
    var fromOk = from.length > 0 && from.every(function(u, k) {
        return u.type === "number" || (u.type === "punct" && ["+", "-", "."].indexOf(u.value) !== -1) || (u.type === "name" && (from[k + 1] && from[k + 1].value === "." || u.value === "length" || u.value === "count"));
    });
    if (!fromOk)
        return bad("the counter must start at a number or a .length");

    if (from.length === 1 && from[0].type === "number" && numbers.length === 1 && Math.abs(numbers[0].value - from[0].value) > MAX_LOOP)
        return bad("more than " + MAX_LOOP + " rounds");

    if (from.length === 2 && from[0].value === "-" && from[1].type === "number" && from[1].value > MAX_LOOP)
        return bad("more than " + MAX_LOOP + " rounds");

    // The body: { ... } or one statement.
    var b0 = q + 1;
    var b1 = b0;
    if (tokens[b0] && tokens[b0].type === "punct" && tokens[b0].value === "{") {
        var level = 0;
        for (b1 = b0; b1 < tokens.length; b1++) {
            if (tokens[b1].type === "punct" && tokens[b1].value === "{")
                level++;

            if (tokens[b1].type === "punct" && tokens[b1].value === "}" && --level === 0)
                break;

        }
    } else {
        while (b1 < tokens.length && !(tokens[b1].type === "punct" && tokens[b1].value === ";"))
            b1++;
    }
    // The lists the end measures: "list" of list.length.
    var measured = [];
    cond.forEach(function(u, k) {
        if (u.type === "name" && (u.value === "length" || u.value === "count") && k > 1 && cond[k - 1].value === "." && cond[k - 2].type === "name")
            measured.push(cond[k - 2].value);

    });
    for (var s = b0; s < b1; s++) {
        var u2 = tokens[s];
        var prev = tokens[s - 1];
        var next = tokens[s + 1];
        if (u2.type === "name" && u2.value === counter && !(prev && prev.value === ".") && ((next && ["=", "+=", "-=", "*=", "/=", "%=", "++", "--"].indexOf(next.value) !== -1) || (prev && ["++", "--"].indexOf(prev.value) !== -1)))
            return bad("the counter " + counter + " may not be changed inside the loop");

        if (u2.type === "name" && measured.indexOf(u2.value) !== -1 && next && ((["=", "+=", "++", "--"].indexOf(next.value) !== -1) || (next.value === "." && tokens[s + 2] && ["push", "unshift", "splice", "append", "insert"].indexOf(tokens[s + 2].value) !== -1)))
            return bad(u2.value + " may not change inside a loop that runs to its length");

    }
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
