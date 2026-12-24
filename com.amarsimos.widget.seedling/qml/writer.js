.pragma library

// How Seedling has a widget written by a model (section 11 of "Seedling Development Plan.md"): the
// prompt (rules that follow safety.js, Widget Style, a template to look at), the request, the code out
// of the reply (whole or as SEARCH / REPLACE edits) and what to tell the model when it went wrong.
// Pure functions; the flow is Writer.qml, the connection api.js or MHCP-YUI's.
// (Moved from MHCP-YUI's yui.js, where Seedling's writing began.)

// A reply without its thinking (<think>...</think>).
function stripThinking(text) {
    var value = String(text || "");
    var end = value.lastIndexOf("</think>");
    if (end !== -1)
        value = value.slice(end + "</think>".length);

    return value.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();
}

// A prose reply without paragraphs said twice. Code parsers use stripThinking so repeated code stays exact.
function cleanReply(text) {
    var value = stripThinking(text);
    var seen = [];
    return value.split(/\n\s*\n/).filter(function(paragraph) {
        var key = paragraph.trim();
        if (key && seen.indexOf(key) !== -1)
            return false;

        seen.push(key);
        return true;
    }).join("\n\n").trim();
}

// Rule 15, only when MHCP-YUI is there: her data (@yui), from her port's dataKeys().
function yuiRule(keys) {
    return "15. 结衣的数据：挂件要显示结衣这边的数据时，写在根元素最外层的 property 上，上一行写 // @yui 名字，Seedling 会自动填进去（只读）。名字只能是：" + Object.keys(keys).map(function(key) {
        return key + "（" + keys[key].text + "，" + keys[key].type + "）";
    }).join("、") + "。用了 @yui 的挂件不能联网（规则 9）。没有数据时保持属性的默认值，所以默认值要能直接显示。";
}

// How long a widget's code may be (rule 11), and how short when a reply was cut off.
var MAX_LINES = 300;
var CUT_LINES = 200;

// The system prompt of the request that writes the code. allowNetwork: the workbench's Network is on;
// editing: there is code to change, which is changed with SEARCH / REPLACE blocks (as Aider and Cline
// do) instead of being written out again; yuiKeys: MHCP-YUI's data (her port's dataKeys()) or null; whole: editing, but the complete code is asked for (the
// last way out), so the edit format is left out. Rules 1-15 of "Prompt Rules.md" 9.5.
function codePrompt(allowNetwork, editing, yuiKeys, whole) {
    var withYui = !!yuiKeys;
    // What Seedling's safety check refuses (com.amarsimos.widget.seedling/qml/safety.js, S3 of
    // "Seedling Development Plan.md") and what does not work on SAO Utils' Qt (5.13), each with what to
    // write instead, so the code runs the first time. One thing per rule.
    var edits = editing && !whole;
    return [editing ? "你是一个只写 QML 的程序，负责修改一个 SAO Utils 桌面小挂件的代码。" : "你是一个只写 QML 的程序。根据要求写一个 SAO Utils 桌面小挂件，只输出一个 ```qml 代码块，不要任何解释。",
        "代码会先经过安全检查，不符合下面规则的会被拒绝。规则：",
        "1. 模块：只能 import QtQuick 2.12、QtQuick.Controls 2.12、QtQuick.Layouts 1.12、QtQuick.Shapes 1.12、QtQuick.Particles 2.12、QtQuick.Window 2.12、QtGraphicalEffects 1.0。不能 import 文件、文件夹或其他模块（包括 NERvGear）。",
        "2. Qt 函数：颜色、日期、几何、绑定和常量都可以用（Qt.rgba、Qt.formatDateTime、Qt.binding、Qt.callLater、Qt.AlignCenter 等）。不能用 Qt.openUrlExternally、Qt.quit、Qt.exit、Qt.createQmlObject、Qt.createComponent、Qt.include，也不要把 Qt 存进变量。",
        "3. 禁止的写法：eval、Function、constructor、Loader、StackView、WorkerScript、LocalStorage、Window、ApplicationWindow、Overlay、paste()。class 的 constructor 可以写；屏幕大小用 Screen；要动态创建元素就用 Component 的 createObject。",
        "4. 语法：运行环境是 Qt 5.13。JavaScript 可以用 let / const、箭头函数、模板字符串、正则、解构、class、数组展开；不能用 ?.、??、对象展开 {...a}、flat、replaceAll、async / await、setTimeout / setInterval（用 Timer）、Intl 和 toLocaleString 的选项（用 Qt.formatDateTime）。QML 不能写 required property、内联 component、带类型的函数参数。自己的属性不要和 Qt 的重名（left、right、top、bottom、x、y、z、width、height、opacity、visible、focus、data 等；剩余时间写 remaining，数据写 info），毫秒时间戳用 double 不用 int，函数不要叫 xxxChanged，同一个元素里同一个 onXxx 只写一次。",
        "5. parent：parent 和 parent.parent 可以用；不能写 x.parent，也不要再往外爬（parent.parent.parent 只能取尺寸）。要用更外层的元素就给它一个 id。自己的数据里不要用 parent 当字段名。",
        "6. 循环：要有终点，不能写 while (true)、for (;;)。一次跑完的总次数不要超过 100000（例如 300 × 300），否则会卡住 SAO Utils。",
        "7. 尺寸和频率：根元素写明 width 和 height，在 80 到 2000 之间；文字的 font.pixelSize 不小于 11；Timer 的 interval 不小于 16（毫秒），显示时间用 1000，联网刷新不短于 10 分钟（600000），由设置或计算得来时写成 Math.max(1000, …)（负数、NaN 或超过 2147483647 会让 SAO Utils 的定时器都停住）；Repeater、列表的元素和粒子不超过 1000 个。背景可以是透明的。",
        "8. 地址和文字：只能用 http / https 的地址，主机名要写全，例如 \"https://api.example.com/data?q=\" + city（程序会按主机名问用户是否允许）。代码里不能出现 file:、qrc: 这类本地地址；要显示本地图片，就写一个 string 的 @setting（规则 13），默认空字符串，让用户自己填 file:/// 开头的地址。显示网上来的或用户输入的文字时，给 Text 写上 textFormat: Text.PlainText。",
        (allowNetwork ? "9. 联网：可以用 XMLHttpRequest 联网，Image 也可以加载网络图片。" : "9. 联网：一般不要联网；只有挂件本身必须用网上的数据时（天气、汇率、新闻之类）才用 XMLHttpRequest，程序会先问用户是否允许。不要为了装饰去加载网络图片。") + "XMLHttpRequest 的 open 只写两个参数（同步请求会卡死 SAO Utils）。拿不到数据时显示「--」或「offline」。" + (withYui ? "用了 @yui（规则 15）的挂件无论如何都不能联网，这一条优先。" : ""),
        "10. 自己画：只用 QML 和 JavaScript，需要时间就用 Timer 和 new Date()。",
        "11. 格式：第一行 import QtQuick 2.12（其他模块紧接着写），然后一行 // @name 挂件名，再写唯一的根元素，给它 id: root。缩进 4 个空格；属性在前，子元素在后，Timer 放最后。颜色写成 \"#RRGGBB\" 或 \"#AARRGGBB\"；英文和数字用字体 \"SAO UI\"，中文不指定字体。注释只用英文，只在不容易看懂的地方写，越短越好（几个词）。代码控制在 " + MAX_LINES + " 行以内：不堆示例数据、不写用不到的功能，一个挂件做好一件事。" + (edits ? "修改时按下面的「修改方式」只输出改动。" : "输出完整的代码。"),
        "12. 不编数据：不要用编出来的数据冒充网上的实时数据。做不到要求里的某件事时，照样写出能用的部分，并在 import 之后写一行注释说明：// SEEDLING-NOTE: 原因（一句话）。这一行会显示给用户，是给人看的说明，不受第 11 条「注释只用英文」的限制。",
        "13. 设置和记忆：用户可能想调的值（城市、颜色、字号、主题、开关）写成根元素最外层的 property，上一行写 // @setting 标签；数字可加范围 // @setting 字号 | 12 - 48，几个选项 // @setting 主题 | 浅色 / 深色；类型用 string、int、real、bool、color。要在重启后记住的东西（待办、计数、笔记）也写在根元素最外层，上一行写 // @keep，类型用 var、string、int、real、bool。这类属性不要叫 source 或 url，默认值要能直接显示。用户在挂件右键的 Settings... 里调设置，记住的东西由 Seedling 自动保存。",
        "14. 外观：按下面的「外观」写；要求里另外说了风格时，以要求为准。"].concat(withYui ? [yuiRule(yuiKeys)] : []).concat(edits ? EDIT_RULES : []).join("\n");
}

// Widget Style (Seedling Settings) for the code prompt: how the widget looks unless the request says
// otherwise. "" when there is none.
function styleNote(style) {
    style = String(style || "").trim();
    return style ? "\n\n外观（要求里另外说了风格时，以要求为准）：" + style : "";
}

// A template of the same kind (Seedling's templates.js) for the code prompt: a way to write it, not
// something to copy. "" when none fits.
function templateNote(code) {
    code = String(code || "").trim();
    return code ? "\n\n参考：一个同类挂件的写法（只参考结构和 @setting / @keep 的用法，按这次的要求和上面的外观来写，不要照抄内容）：\n```qml\n" + code + "\n```" : "";
}

// How code is changed: SEARCH / REPLACE blocks (the format of Aider and Cline; like Claude Code's
// old_string / new_string, the SEARCH text must be found exactly once).
var EDIT_RULES = ["",
    "修改方式：用 SEARCH/REPLACE 块只输出改动，不要输出完整代码。格式：",
    "<<<<<<< SEARCH",
    "（从现有代码里一字不差复制的几行，包括缩进）",
    "=======",
    "（换成的内容；要删除就留空）",
    ">>>>>>> REPLACE",
    "规则：",
    "- SEARCH 必须和现有代码完全一致（包括空格和缩进），只包含要改的行，加上前后一两行上下文，保证它在代码里只出现一次。",
    "- 要改多处就写多个块，按代码从上到下的顺序。",
    "- 只输出这些块，不要解释，不要输出完整代码。",
    "- 只有改动超过一半时，才改为输出一个完整的 ```qml 代码块。"];

// The user message of that request: what is wanted, the code so far (when changing it) and, when
// asked again, what went wrong. whole: the complete code is asked for (the last way out when the
// edits do not fit); fresh: a new widget asked again, its code is the last try, not one to change.
// The language of the texts in the widget (titles, buttons, hints…) when the UI is not Chinese: the
// rules are Chinese, so without this the model writes Chinese texts. code: "zh", "ja" or "en" (Bench's
// languageCode, from the translation itself).
function languageRule(code) {
    if (code === "ja")
        return "挂件里给人看的文字（标题、按钮、提示、占位文字等）和 SEEDLING-NOTE 的原因一律用日语，不要用中文。";
    if (code && code !== "zh")
        return "挂件里给人看的文字（标题、按钮、提示、占位文字等）和 SEEDLING-NOTE 的原因一律用英语，不要用中文。";
    return "";
}

// language: the UI's language code (languageRule), last in the request so the model keeps it.
function codeRequest(request, currentCode, problem, whole, fresh, language) {
    var parts = [];
    if (currentCode)
        parts.push((fresh ? "上一次写出的代码：" : "现在的代码：") + "\n```qml\n" + currentCode + "\n```");

    parts.push((currentCode && !fresh ? "要修改的地方：" : "要做的挂件：") + request);
    if (problem)
        parts.push(problem);

    if (whole)
        parts.push("这一次请不要用 SEARCH/REPLACE，直接输出改好后的完整代码（一个 ```qml 代码块）。");

    if (languageRule(language))
        parts.push(languageRule(language));

    return parts.join("\n\n");
}

// The QML in a reply of that request: the first ```qml (or ```) block, else the whole text when it
// looks like QML; "" when there is none.
function codeFrom(text) {
    var value = stripThinking(text);
    var block = /```(?:qml|QML|javascript|js)?[ \t]*\n([\s\S]*?)```/.exec(value);
    if (block)
        return block[1].trim() + "\n";

    return /^\s*import\s+Qt/.test(value) ? value.trim() + "\n" : "";
}

// The code of a reply still streaming in: what follows ```qml (up to a closing ```), else "".
function partialCode(text) {
    var value = String(text || "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "");
    var start = /```(?:qml|QML|javascript|js)?[ \t]*\n/.exec(value);
    if (!start)
        return "";

    var rest = value.slice(start.index + start[0].length);
    var end = rest.indexOf("```");
    return end === -1 ? rest : rest.slice(0, end);
}

// The reply of the code request was cut off: a ```qml block opened and never closed.
function codeCut(text) {
    var value = stripThinking(text);
    return /```(?:qml|QML|javascript|js)?[ \t]*\n/.test(value) && !/```(?:qml|QML|javascript|js)?[ \t]*\n[\s\S]*?```/.test(value);
}

// ---- SEARCH / REPLACE edits (Seedling)
// The blocks in a reply: [{search, replace}], in order ([] when there are none).
function edits(text) {
    var value = stripThinking(text).replace(/\r\n/g, "\n");
    var re = /<{5,9} ?SEARCH[^\n]*\n([\s\S]*?)\n?={5,9}[ \t]*\n([\s\S]*?)\n?>{5,9} ?REPLACE/g;
    var blocks = [];
    var m;
    while ((m = re.exec(value)) !== null)
        blocks.push({
        "search": m[1],
        "replace": m[2]
    });
    return blocks;
}

// How many SEARCH blocks a reply still streaming in has begun.
function editCount(text) {
    var found = String(text || "").match(/<{5,9} ?SEARCH/g);
    return found ? found.length : 0;
}

function trimLines(lines) {
    return lines.map(function(line) {
        return line.trim();
    });
}

// Where the search lines are in the code lines (trimmed, so indentation and trailing spaces do not
// count): the start indexes of every match.
function looseMatches(codeLines, searchLines) {
    var want = trimLines(searchLines);
    var have = trimLines(codeLines);
    var starts = [];
    for (var i = 0; i + want.length <= have.length; i++) {
        var same = true;
        for (var j = 0; j < want.length && same; j++)
            same = have[i + j] === want[j];
        if (same)
            starts.push(i);
    }
    return starts;
}

// The lines of the code most like the search (for telling the model what it missed).
function nearest(codeLines, searchLines) {
    var want = trimLines(searchLines);
    var have = trimLines(codeLines);
    var best = -1;
    var bestScore = 0;
    for (var i = 0; i + want.length <= have.length; i++) {
        var score = 0;
        for (var j = 0; j < want.length; j++)
            if (want[j] && have[i + j] === want[j])
                score++;
        if (score > bestScore) {
            bestScore = score;
            best = i;
        }
    }
    return best < 0 ? "" : codeLines.slice(best, best + want.length).join("\n");
}

// Applies the blocks to code, all or nothing (as Aider: exactly first, then ignoring indentation and
// trailing spaces, the replacement indented as the code found; found more than once does not count).
// Returns {ok, code, failed: [{index (1-based), reason "missing" | "many", nearest}], changed:
// [0-based line numbers changed or added in the new code], added, removed}.
function applyEdits(code, blocks) {
    var original = String(code || "").replace(/\r\n/g, "\n");
    var text = original;
    var failed = [];
    for (var b = 0; b < blocks.length; b++) {
        var search = blocks[b].search;
        var replace = blocks[b].replace;
        if (!search.trim()) {
            failed.push({ "index": b + 1, "reason": "missing", "nearest": "" });
            continue;
        }
        var first = text.indexOf(search);
        if (first !== -1 && text.indexOf(search, first + 1) === -1) {
            // An empty replacement takes its line break with it (no blank line left behind).
            var length = search.length + (replace === "" && text.charAt(first + search.length) === "\n" ? 1 : 0);
            text = text.slice(0, first) + replace + text.slice(first + length);
            continue;
        }
        if (first !== -1) {
            failed.push({ "index": b + 1, "reason": "many", "nearest": "" });
            continue;
        }
        var lines = text.split("\n");
        var searchLines = search.split("\n");
        while (searchLines.length > 1 && !searchLines[searchLines.length - 1].trim())
            searchLines.pop();
        var starts = looseMatches(lines, searchLines);
        if (starts.length !== 1) {
            failed.push({ "index": b + 1, "reason": starts.length > 1 ? "many" : "missing", "nearest": starts.length > 1 ? "" : nearest(lines, searchLines) });
            continue;
        }
        // Re-indented by the difference between the code's indentation and the search's.
        var start = starts[0];
        var codeIndent = /^\s*/.exec(lines[start])[0];
        var searchIndent = /^\s*/.exec(searchLines[0])[0];
        var replaceLines = replace === "" ? [] : replace.split("\n").map(function(line) {
            if (!line.trim())
                return line;

            if (line.indexOf(searchIndent) === 0)
                return codeIndent + line.slice(searchIndent.length);

            return codeIndent + line.replace(/^\s*/, "");
        });
        lines.splice.apply(lines, [start, searchLines.length].concat(replaceLines));
        text = lines.join("\n");
    }
    if (failed.length > 0)
        return { "ok": false, "code": original, "failed": failed, "changed": [], "added": 0, "removed": 0 };

    var diff = lineDiff(original.split("\n"), text.split("\n"));
    return { "ok": true, "code": text, "failed": [], "changed": diff.changed, "added": diff.added, "removed": diff.removed };
}

// Lines of after not in the longest common subsequence with before: changed or added (0-based), and
// how many lines were added and removed.
function lineDiff(before, after) {
    var n = before.length;
    var m = after.length;
    var table = [];
    for (var i = 0; i <= n; i++) {
        table.push(new Array(m + 1));
        for (var j = 0; j <= m; j++)
            table[i][j] = 0;
    }
    for (i = n - 1; i >= 0; i--)
        for (j = m - 1; j >= 0; j--)
            table[i][j] = before[i] === after[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    var kept = [];
    i = 0;
    j = 0;
    while (i < n && j < m) {
        if (before[i] === after[j]) {
            kept.push(j);
            i++;
            j++;
        } else if (table[i + 1][j] >= table[i][j + 1]) {
            i++;
        } else {
            j++;
        }
    }
    var changed = [];
    for (j = 0; j < m; j++)
        if (kept.indexOf(j) === -1)
            changed.push(j);
    return { "changed": changed, "added": m - kept.length, "removed": n - kept.length };
}

// What to tell the model when its blocks did not fit (none of them was applied).
function editProblem(failed) {
    var lines = ["上一次的 SEARCH/REPLACE 块没有套用（只要有一个块对不上，全部都不会生效）："];
    failed.forEach(function(item) {
        if (item.reason === "many")
            lines.push("- 第 " + item.index + " 个块的 SEARCH 在代码里出现了不止一处，请多带几行上下文，让它只匹配一处。");
        else
            lines.push("- 第 " + item.index + " 个块的 SEARCH 在代码里没有找到。" + (item.nearest ? "代码里最接近的是：\n```\n" + item.nearest + "\n```" : ""));
    });
    lines.push("请重新输出全部的 SEARCH/REPLACE 块，SEARCH 要从现有代码里一字不差地复制。");
    return lines.join("\n");
}

// What the code writer said it could not do (its "// SEEDLING-NOTE:" line), "" when nothing.
function noteOf(code) {
    var m = /\/\/\s*SEEDLING-NOTE:\s*(.+)/.exec(String(code || ""));
    return m ? m[1].trim() : "";
}

// Whether the code goes online (asks the Internet for something).
function goesOnline(code) {
    var text = String(code || "").replace(/(^|[^:])\/\/.*$/gm, "$1");
    return /\bXMLHttpRequest\b|["'`]https?:\/\//i.test(text);
}

