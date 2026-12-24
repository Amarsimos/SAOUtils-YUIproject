// Ordinary QML and JavaScript an AI writes for a widget. The safety check must let all of it through
// (test_seedling_safety.js), and all of it runs on SAO Utils' Qt (5.13).
// exports: {name: the code of a whole widget}
const wrap = (items, code) => `import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Layouts 1.12
import QtQuick.Shapes 1.12
import QtQuick.Particles 2.12
import QtGraphicalEffects 1.0

// @name Test
Rectangle {
    id: root
    width: 240; height: 160
    color: "#E61F2630"
    property var items: [{ "name": "a", "n": 1, "done": false }]
    property var days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    property int index: 0
    property int count: 0
    property bool on: false
    property string note: ""
    property var now: new Date()
    signal changed()

    function pad(n) {
        return (n < 10 ? "0" : "") + n;
    }

    function go(which) {
${code || "        root.count = 1;"}
    }

    Text {
        id: label
        anchors.centerIn: parent
        text: "x"
    }
    TextField { id: input; width: 80 }
    Rectangle { id: box; width: 10; height: 10 }
    Timer { id: timer; interval: 1000 }
    MouseArea { id: area; anchors.fill: parent; onClicked: root.go(0) }
${items || ""}
}
`;

// what stands in a function
const js = {
    "if without braces": 'if (root.on) label.text = "a";',
    "if, next line": 'if (root.on)\n            label.text = "a";',
    "if / else": 'if (root.on)\n            label.text = "a";\n        else\n            label.text = "b";',
    "else if": 'if (root.on)\n            label.text = "a";\n        else if (root.count > 3)\n            label.text = "b";',
    "for body": 'for (var i = 0; i < 3; i++)\n            label.text = label.text + i;',
    "for in body": 'for (var k in root.items)\n            label.text = k;',
    "no semicolons": 'var h = root.now.getHours()\n        label.text = h + ":"\n        root.count = 1',
    "after an index": 'var first = root.days[0]\n        label.text = first',
    "after a call": 'timer.restart()\n        label.text = "a"',
    "input cleared after if": 'if (input.text !== "")\n            input.text = "";',
    "push and assign": 'var list = root.items.slice();\n        list.push({ "name": input.text, "done": false });\n        root.items = list;',
    "concat": 'root.items = root.items.concat([{ "name": "b", "done": false }]);',
    "filter": 'root.items = root.items.filter(function(t) { return !t.done });',
    "filter with index": 'root.items = root.items.filter(function(t, i) { return i !== which });',
    "toggle by index": 'var list = root.items.slice();\n        list[index] = { "name": list[index].name, "done": !list[index].done };\n        root.items = list;',
    "splice": 'var list = root.items.slice();\n        list.splice(which, 1);\n        root.items = list;',
    "sum loop": 'var total = 0;\n        for (var i = 0; i < root.items.length; i++)\n            total += root.items[i].n;\n        label.text = "" + total;',
    "for in with key": 'var o = { "a": 1 };\n        for (var k in o)\n            root.count += o[k];',
    "Object.keys loop": 'var o = { "a": 1 };\n        var keys = Object.keys(o);\n        for (var i = 0; i < keys.length; i++)\n            root.note += keys[i];',
    "pad": 'var m = root.now.getMinutes();\n        label.text = (m < 10 ? "0" : "") + m;',
    "padStart": 'label.text = String(root.count).padStart(2, "0");',
    "formatTime": 'label.text = Qt.formatTime(new Date(), "hh:mm:ss");',
    "formatDate locale": 'label.text = Qt.formatDate(root.now, "yyyy-MM-dd dddd");',
    "toLocaleString": 'label.text = root.now.toLocaleTimeString(Qt.locale(), "hh:mm");',
    "toFixed": 'label.text = (root.count / 3).toFixed(1) + "%";',
    "random": 'root.count = Math.floor(Math.random() * 6) + 1;',
    "switch": 'switch (root.now.getDay()) {\n        case 0: label.text = "Sun"; break;\n        case 1: label.text = "Mon"; break;\n        default: label.text = "?";\n        }',
    "try catch": 'try {\n            root.count = JSON.parse("1");\n        } catch (e) {\n            label.text = "error";\n        }',
    "xhr": 'var r = new XMLHttpRequest();\n        r.onreadystatechange = function() {\n            if (r.readyState !== XMLHttpRequest.DONE)\n                return;\n            if (r.status === 200) {\n                var d = JSON.parse(r.responseText);\n                label.text = d.current.temperature_2m + "°";\n            } else {\n                label.text = "offline";\n            }\n        };\n        r.open("GET", "https://api.open-meteo.com/v1/forecast?latitude=" + root.count);\n        r.send();',
    "xhr, if without braces": 'var r = new XMLHttpRequest();\n        r.onreadystatechange = function() {\n            if (r.readyState === XMLHttpRequest.DONE && r.status === 200)\n                label.text = r.responseText;\n        };\n        r.open("GET", "https://api.example.com/x", true);\n        r.setRequestHeader("Accept", "application/json");\n        r.send();',
    "xhr onload": 'var r = new XMLHttpRequest();\n        r.onload = function() { label.text = r.responseText };\n        r.open("GET", "https://api.example.com/x");\n        r.send();',
    "stringify": 'root.note = JSON.stringify(root.items);',
    "callLater": 'Qt.callLater(function() { root.count = 2 });',
    "timer calls": 'timer.stop(); timer.start(); timer.running = !timer.running;',
    "map join": 'label.text = root.items.map(function(t) { return t.name }).join(", ");',
    "arrow": 'root.items.forEach(t => { root.count += t.n });',
    "sort": 'root.items = root.items.slice().sort(function(a, b) { return a.n - b.n });',
    "reduce": 'root.count = root.items.reduce(function(sum, t) { return sum + t.n }, 0);',
    "Math.max.apply": 'root.count = Math.max.apply(null, [1, 2, 3]);',
    "date diff": 'var target = new Date("2027-01-01T00:00:00");\n        label.text = Math.ceil((target - new Date()) / 86400000) + " days";',
    "new Date parts": 'var d = new Date(root.now.getFullYear(), root.now.getMonth() + 1, 0);\n        root.count = d.getDate();',
    "Date.now": 'root.count = Date.now() / 1000;',
    "let const": 'const a = 1;\n        let b = a + 1;\n        label.text = "" + b;',
    "split": 'var p = "a b".split(" ");\n        label.text = p[0] + p[1];',
    "substring": 'label.text = root.note.substring(0, 10) + "…";',
    "replace string": 'label.text = root.note.replace("a", "b");',
    "nested if": 'if (root.on) {\n            if (root.count > 1)\n                label.text = "a";\n        }',
    "ternary chain": 'label.color = root.count > 5 ? "#FF0000" : root.count > 2 ? "#FFFF00" : "#00FF00";',
    "regex-free trim": 'if (input.text.trim() === "")\n            return;\n        root.note = input.text.trim();\n        input.text = "";',
    "clear input, focus": 'input.text = "";\n        input.focus = false;\n        input.forceActiveFocus();',
    "console.log": 'console.log("hi", root.count);',
    "emit": 'root.changed();',
    "number parse": 'root.count = parseInt(input.text, 10) || 0;\n        root.count = Number(input.text);',
    "isNaN": 'if (isNaN(root.count)) root.count = 0;',
    "nested loops": 'for (var y = 0; y < 6; y++)\n            for (var x = 0; x < 7; x++)\n                root.count += x * y;',
    "countdown loop": 'for (var i = root.items.length - 1; i >= 0; i--)\n            root.count += root.items[i].n;',
    "loop to a variable": 'var n = Math.min(root.items.length, 5);\n        for (var i = 0; i < n; i++)\n            root.count++;',
    "array building": 'var out = [];\n        for (var i = 0; i < 42; i++)\n            out.push({ "day": i, "today": i === 3 });\n        root.items = out;',
    "computed index": 'var i = root.count % root.days.length;\n        label.text = root.days[i];',
    "random pick": 'label.text = root.days[Math.floor(Math.random() * root.days.length)];',
    "getDay lookup": 'label.text = root.days[root.now.getDay()];',
    "opacity animate": 'box.opacity = 0; box.x += 5; box.rotation = 45; box.visible = false; box.color = "#FF0000";',
    "return object": 'return { "x": 1, "y": 2 };',
    "string compare": 'if (root.note === "text") root.count = 1;',
    "typeof": 'if (typeof root.note === "string") root.count = 1;',
    "encodeURIComponent": 'root.note = encodeURIComponent(input.text);',
    "indexOf": 'if (root.note.indexOf("a") !== -1) root.count = 1;',
    "charAt": 'root.note = "abc".charAt(1).toUpperCase() + "abc".slice(1);',
    "canvas paint": 'root.now = new Date();\n        root.count = (root.now.getHours() % 12) || 12;',
    "comment with a word": '// this is the parent of the window\n        root.count = 1;',
    "object with text key": 'var o = { "text": "a", "title": "b" };\n        root.note = o.text + o.title;',
    "object text written": 'var o = {};\n        o.text = "a";\n        root.note = o.text;',
    "list item text written": 'var list = root.items.slice();\n        list[index].text = "a";\n        root.items = list;',
    "list item done written": 'var list = root.items.slice();\n        list[index].done = true;\n        root.items = list;',
    "fill an array": 'var grid = [];\n        for (var i = 0; i < 9; i++)\n            grid[i] = 0;\n        root.items = grid;',
    "array write after if": 'var grid = [0, 0];\n        for (var i = 0; i < 2; i++) {\n            if (root.on)\n                grid[i] = 1;\n        }',
    "2D array write": 'var g = [[0, 0], [0, 0]];\n        for (var y = 0; y < 2; y++)\n            for (var x = 0; x < 2; x++)\n                g[y][x] = 1;',
    "2D array in braces": 'var g = [[0, 0], [0, 0]];\n        for (var y = 0; y < 2; y++) {\n            for (var x = 0; x < 2; x++) {\n                g[y][x] = root.on ? 1 : 0;\n            }\n        }',
    "2D array read": 'var g = [[0, 0], [0, 0]];\n        for (var y = 0; y < 2; y++)\n            for (var x = 0; x < 2; x++)\n                root.count += g[y][x];',
    "field of an array item": 'var list = root.items.slice();\n        for (var i = 0; i < list.length; i++)\n            list[i].done = true;\n        root.items = list;',
    "count by number": 'var c = [0, 0, 0];\n        c[0] = 1;\n        c[1]++;\n        c[2] += 5;',
    "nested field number": 'var o = { "list": [1, 2] };\n        o.list[0] = 3;',
    "root list number": 'root.items[0] = { "name": "b" };',
    "root list counter": 'for (var i = 0; i < root.items.length; i++)\n            root.items[i] = { "name": "b" };',
    "swap (shuffle)": 'var a = [1, 2, 3];\n        for (var i = a.length - 1; i > 0; i--) {\n            var t = a[i];\n            a[i] = a[0];\n            a[0] = t;\n        }',
    "neighbours": 'var a = [1, 2, 3];\n        for (var i = 1; i < a.length; i++)\n            a[i - 1] = a[i];',
    "string key write": 'var o = {};\n        o["temp"] = 5;\n        root.count = o["temp"];',
    "string key after if": 'var o = {};\n        if (root.on)\n            o["temp"] = 5;',
    "itemAt text": 'root.note = "x";\n        box.color = "red"\n        label.text = "a"',
    // refused until 1.0.2
    "template string": 'label.text = `${root.count} / ${root.items.length}`;',
    "template string with an address": 'var r = new XMLHttpRequest();\n        r.open("GET", `https://example.com/v1?q=${encodeURIComponent(root.note)}&n=${root.count}`);\n        r.send();',
    "template in a template": 'label.text = `a${root.on ? `b${root.count}` : "c"}d`;',
    "regex replace": 'label.text = root.note.replace(/\\s+/g, " ").replace(/["\'{]/g, "");',
    "regex test": 'if (/^[0-9]+$/.test(input.text))\n            root.count = parseInt(input.text, 10);',
    "regex match, slash inside": 'var m = root.note.match(/([a-z]+)[/]([a-z]+)/i);\n        if (m) label.text = m[1];',
    "computed key": 'var o = { "a": 1, "b": 2 };\n        var key = root.on ? "a" : "b";\n        root.count = o[key];',
    "count words": 'var c = {};\n        root.note.split(" ").forEach(function(w) { c[w] = (c[w] || 0) + 1; });',
    "parameter as index": 'var pick = function(list, i) { return list[i]; };\n        label.text = pick(root.days, 1);',
    "rows and columns": 'var g = [[1, 2], [3, 4]];\n        for (var y = 0; y < g.length; y++)\n            for (var x = 0; x < g[y].length; x++)\n                root.count += g[y][x];',
    "while": 'var n = 1234;\n        while (n > 9)\n            n = Math.floor(n / 10);\n        root.count = n;',
    "do while": 'var n = 0;\n        do { n++; } while (n < 5);',
    "for to the root's number": 'for (var i = 0; i < root.count; i++)\n            label.text += "*";',
    "days in milliseconds": 'var n = 0;\n        for (var t = 0; t < 31536000000; t += 86400000)\n            n++;',
    "class": 'class Dot { constructor(x) { this.x = x; } move() { this.x++; } }\n        var d = new Dot(1);\n        d.move();\n        root.count = d.x;',
    "this in an object": 'var o = { "n": 1, "twice": function() { return this.n * 2; } };\n        root.count = o.twice();',
    "Object.values, entries, assign": 'var o = Object.assign({}, { "a": 1 });\n        root.count = Object.values(o)[0] + Object.entries(o).length;',
    "spread": 'root.items = [...root.items, { "name": "b" }];\n        root.count = Math.max(...[1, 5, 2]);',
    "destructuring": 'var { name, n } = root.items[0];\n        var [first] = root.days;\n        label.text = name + n + first;',
    "for of": 'for (var d of root.days)\n            label.text += d;',
    "letters": 'var s = "";\n        for (var i = 0; i < 26; i++)\n            s += String.fromCharCode(65 + i);',
    "decode": 'label.text = decodeURIComponent("%E7%BB%93");',
    "repeat by a number": 'label.text = "★".repeat(root.count);',
    "array of a length": 'root.items = new Array(root.count).fill(0);',
    "address in a variable": 'var url = "https://example.com/v1?q=" + root.note;\n        var r = new XMLHttpRequest();\n        r.open("GET", url);\n        r.send();',
    "arguments": 'var sum = function() { var s = 0; for (var i = 0; i < arguments.length; i++) s += arguments[i]; return s; };\n        root.count = sum(1, 2);',
    "stringify with a filter": 'root.note = JSON.stringify(root.items, ["name"], 2);',
    "text of a found item": 'var t = root.on ? label : input;\n        t.text = "a";',
    "own names like Qt's": 'var quit = false;\n        var exit = 1;\n        root.on = quit;',
    "division, twice": 'var a = 8;\n        var b = a / 2 / 2;\n        root.count = (a + b) / 2;'
};

// what stands in the outermost item
const it = {
    "onClicked if": 'MouseArea { onClicked: if (root.on) label.text = "a" }',
    "onClicked block": 'MouseArea {\n        onClicked: {\n            root.on = !root.on;\n            label.text = root.on ? "on" : "off";\n        }\n    }',
    "mouse button": 'MouseArea { acceptedButtons: Qt.LeftButton | Qt.RightButton; cursorShape: Qt.PointingHandCursor; hoverEnabled: true; onClicked: { if (mouse.button === Qt.RightButton) root.count = 0; else root.count++ } }',
    "hover": 'MouseArea { id: hover; hoverEnabled: true; onEntered: box.color = "red"; onExited: box.color = "blue" }\n    Rectangle { color: hover.containsMouse ? "red" : "blue" }',
    "wheel": 'MouseArea { onWheel: root.count += wheel.angleDelta.y > 0 ? 1 : -1 }',
    "repeater number": `Row { spacing: 4; Repeater { model: 7; Rectangle { width: 10; height: 10; color: index < root.count ? "red" : "gray" } } }`,
    "repeater list": `Column { Repeater { model: root.items; delegate: Text { text: modelData.name + index; color: modelData.done ? "gray" : "white" } } }`,
    "repeater words": `Row { Repeater { model: ["Mo", "Tu"]; Text { text: modelData } } }`,
    "repeater list lookup": `Row { Repeater { model: root.days.length; Text { text: root.days[index] } } }`,
    "listview": `ListView { width: 100; height: 80; clip: true; spacing: 2; model: root.items; delegate: Rectangle { width: parent.width; height: 20; Text { anchors.verticalCenter: parent.verticalCenter; text: modelData.name } } }`,
    "listview + model": `ListModel { id: tasks; ListElement { name: "a"; done: false } }\n    ListView { model: tasks; delegate: Text { text: name } }`,
    "listmodel calls": 'ListModel { id: tasks }\n    MouseArea { onClicked: { tasks.append({ "name": "a" }); tasks.remove(index); tasks.setProperty(0, "done", true); tasks.clear(); root.count = tasks.count } }',
    "listmodel get": 'ListModel { id: tasks }\n    MouseArea { onClicked: root.note = tasks.get(0).name }',
    "scrollbar": 'Flickable { contentHeight: col.height; clip: true; ScrollBar.vertical: ScrollBar { } Column { id: col; width: parent.width } }',
    "anchors group": 'Rectangle { anchors { left: parent.left; right: parent.right; leftMargin: 10; top: label.bottom; topMargin: 6 } height: 2 }',
    "anchors offsets": 'Rectangle { anchors.centerIn: parent; anchors.verticalCenterOffset: -10; width: parent.width - 20; height: parent.height / 2 }',
    "behavior": 'Rectangle { Behavior on width { NumberAnimation { duration: 200; easing.type: Easing.OutCubic } } Behavior on color { ColorAnimation { duration: 200 } } }',
    "animation on": 'Rectangle { SequentialAnimation on opacity { loops: Animation.Infinite; running: root.on; NumberAnimation { to: 0.3; duration: 800 } NumberAnimation { to: 1; duration: 800 } } }',
    "rotation animation": 'Rectangle { RotationAnimation on rotation { from: 0; to: 360; duration: 4000; loops: Animation.Infinite } }',
    "states": 'Rectangle { id: st; states: [ State { name: "a"; when: root.on; PropertyChanges { target: st; color: "red"; width: 50 } } ] transitions: Transition { NumberAnimation { properties: "width"; duration: 200 } } }',
    "states text": 'Item { states: State { name: "a"; when: root.on; PropertyChanges { target: label; text: "on"; color: "red" } } }',
    "gradient": 'Rectangle { gradient: Gradient { orientation: Gradient.Horizontal; GradientStop { position: 0; color: "#FF0000" } GradientStop { position: 1.0; color: Qt.rgba(1, 1, 1, 0.2) } } }',
    "layer effect": 'Rectangle { layer.enabled: true; layer.effect: DropShadow { transparentBorder: true; radius: 8; samples: 17; color: "#80000000" } }',
    "glow of an item": 'Glow { anchors.fill: label; source: label; radius: 6; samples: 13; color: "#FF9900" }',
    "component": 'Component { id: dot; Rectangle { width: 5; height: 5 } }\n    Repeater { model: 3; delegate: dot }',
    "inline component function": 'Item { id: card; property string title: "a"; property real value: 0.5; Rectangle { width: parent.width * card.value; height: 4 } }',
    "canvas": 'Canvas { id: dial; anchors.fill: parent; onPaint: { var ctx = getContext("2d"); ctx.reset(); ctx.clearRect(0, 0, width, height); ctx.beginPath(); ctx.arc(width / 2, height / 2, 40, -Math.PI / 2, Math.PI); ctx.lineWidth = 4; ctx.strokeStyle = "#FF9900"; ctx.stroke(); ctx.fillStyle = Qt.rgba(1, 1, 1, 1); ctx.font = "12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("12", width / 2, 20) } }\n    Connections { target: timer; onTriggered: dial.requestPaint() }',
    "canvas loop": 'Canvas { onPaint: { var ctx = getContext("2d"); for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; ctx.moveTo(50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30); ctx.lineTo(50, 50) } ctx.stroke() } }',
    "canvas save": 'Canvas { onPaint: { var ctx = getContext("2d"); ctx.save(); ctx.translate(width / 2, height / 2); ctx.rotate(0.5); ctx.restore(); var g = ctx.createLinearGradient(0, 0, 0, height); g.addColorStop(0, "red"); ctx.fillStyle = g; ctx.fillRect(0, 0, width, height) } }',
    "hand": 'Rectangle { x: parent.width / 2 - width / 2; y: 20; width: 2; height: 40; transformOrigin: Item.Bottom; rotation: root.now.getSeconds() * 6; antialiasing: true }',
    "transform": 'Rectangle { transform: Rotation { origin.x: 1; origin.y: 40; angle: root.count * 6 } }',
    "transform list": 'Rectangle { transform: [ Scale { xScale: 2 }, Translate { x: 5 } ] }',
    "shape": 'Shape { ShapePath { strokeWidth: 3; strokeColor: "red"; fillColor: "transparent"; startX: 0; startY: 0; PathArc { x: 50; y: 50; radiusX: 25; radiusY: 25; useLargeArc: true } PathLine { x: 0; y: 0 } } }',
    "text field": 'TextField { id: more; anchors.left: parent.left; anchors.right: parent.right; placeholderText: "Add a task..."; selectByMouse: true; font.pixelSize: 13; background: Rectangle { color: "#33FFFFFF"; radius: 4 } onAccepted: { if (more.text.trim() === "") return; root.items = root.items.concat([{ "name": more.text }]); more.text = "" } }',
    "text field short": 'TextField { id: more; onAccepted: { root.note = text; text = "" } }',
    "text input": 'TextInput { id: ti; text: root.note; onTextChanged: root.note = text; color: "white" }',
    "text area": `ScrollView { TextArea { text: root.note; wrapMode: TextArea.Wrap; onTextChanged: root.note = text } }`,
    "password": 'TextField { echoMode: TextInput.Password; validator: IntValidator { bottom: 0; top: 99 } }',
    "button": `Button { text: "Start"; onClicked: root.on = true }`,
    "button styled": `Button { id: go1; text: "Start"; contentItem: Text { text: go1.text; color: "white"; horizontalAlignment: Text.AlignHCenter } background: Rectangle { color: go1.pressed ? "#555555" : "#333333"; radius: 4 } onClicked: root.on = !root.on }`,
    "button text from code": 'Button { id: go2; text: "Start"; onClicked: go2.text = "Stop" }',
    "button toggling text": 'Button { text: root.on ? "Pause" : "Start"; onClicked: root.on = !root.on }',
    "round button": 'RoundButton { text: "+"; onClicked: root.count++ }',
    "tool button": 'ToolButton { text: "x" }',
    "checkbox": 'CheckBox { checked: root.on; onToggled: root.on = checked }',
    "checkbox text": `CheckBox { id: cb; text: "Done"; contentItem: Text { text: cb.text; leftPadding: 30 } }`,
    "switch": 'Switch { checked: root.on; onCheckedChanged: root.on = checked }',
    "slider": 'Slider { from: 0; to: 100; stepSize: 1; value: root.count; onMoved: root.count = value }',
    "progress": 'ProgressBar { from: 0; to: 100; value: root.count }',
    "combo": 'ComboBox { model: ["a", "b"]; currentIndex: 0; onActivated: root.count = index }',
    "combo text": 'ComboBox { id: cx; model: ["a", "b"]; onCurrentIndexChanged: root.note = cx.currentText }',
    "spin": 'SpinBox { from: 1; to: 60; value: 25; onValueModified: root.count = value }',
    "groupbox": 'GroupBox { Column { spacing: 4 } }',
    "layout": 'ColumnLayout { anchors.fill: parent; anchors.margins: 10; spacing: 6; RowLayout { Layout.fillWidth: true; Layout.alignment: Qt.AlignHCenter; Item { Layout.fillWidth: true; Layout.preferredHeight: 10 } } }',
    "font group": `Text { font { family: "SAO UI"; pixelSize: 14; bold: true } text: "a" }`,
    "text look": `Text { text: "a"; wrapMode: Text.WordWrap; elide: Text.ElideRight; horizontalAlignment: Text.AlignHCenter; maximumLineCount: 2; style: Text.Outline; styleColor: "black"; width: parent.width; lineHeight: 1.2 }`,
    "text via function": `Text { text: root.pad(root.count) }`,
    "text multi": `Text {\n        text: {\n            var h = root.now.getHours();\n            if (h < 12)\n                return "Good morning";\n            return "Good evening";\n        }\n    }`,
    "label": `Label { text: "a" }`,
    "textFormat last": `Text { text: "a";  }`,
    "textFormat after id, newline": `Text {\n        id: zz\n        text: "a"\n        font.pixelSize: 12\n        color: "white"\n    }\n    MouseArea { onClicked: zz.text = "b" }`,
    "image": 'Image { source: "https://example.com/a.png"; fillMode: Image.PreserveAspectFit; asynchronous: true }',
    "image + query": 'Image { source: "https://example.com/a.png?x=" + root.count }',
    "image empty": 'Image { source: "" }',
    "image status": 'Image { id: pic; source: "https://example.com/a.png"; visible: status === Image.Ready }',
    "drag": 'Rectangle { id: knob; width: 10; height: 10; MouseArea { anchors.fill: parent; drag.target: knob; drag.axis: Drag.XAxis; drag.minimumX: 0; drag.maximumX: 100 } }',
    "timer": 'Timer { interval: 1000; running: true; repeat: true; triggeredOnStart: true; onTriggered: root.now = new Date() }',
    "timer block": 'Timer { interval: 1000; running: root.on; repeat: true; onTriggered: { if (root.count > 0) root.count--; else root.on = false } }',
    "timer from setting": 'Timer { interval: root.on ? 500 : 1000; running: true; repeat: true }',
    "completed": 'Component.onCompleted: { root.go(0) }',
    "onChanged": 'onCountChanged: label.text = "" + count\n    onNowChanged: { if (root.on) label.text = "a" }',
    "on size": 'onWidthChanged: root.count = width',
    "keys": 'Item { focus: true; Keys.onReturnPressed: root.count++; Keys.onPressed: { if (event.key === Qt.Key_Escape) root.count = 0; event.accepted = true } }',
    "alias": 'property alias shown: label.text',
    "property object": 'property var colors: ({ "sunny": "#FFCC00", "rain": "#3399FF" })\n    Rectangle { color: root.colors.sunny }',
    "property list": 'property var quotes: [\n        "a",\n        "b"\n    ]',
    "computed property": 'property string mood: { if (root.count > 3) return "good"; return "bad" }',
    "readonly": 'readonly property real ratio: root.count / 100',
    "date property": 'property date target: "2027-01-01"',
    "functions": 'function two0(n) { return n < 10 ? "0" + n : "" + n }\n    function two(a, b) { var s = a + b; return s }',
    "particles": 'ParticleSystem { id: ps }\n    ImageParticle { system: ps; color: "white" }\n    Emitter { system: ps; anchors.fill: parent; emitRate: 10; lifeSpan: 2000; size: 6; velocity: AngleDirection { angle: 90; magnitude: 30 } }',
    "path view": 'PathView { model: 5; delegate: Rectangle { width: 5; height: 5 } path: Path { startX: 0; startY: 0; PathQuad { x: 100; y: 0; controlX: 50; controlY: 50 } } }',
    "swipe view": 'SwipeView { currentIndex: 0; Item { } Item { } }',
    "flow": 'Flow { width: parent.width; spacing: 4 }',
    "grid": `Grid { columns: 7; Repeater { model: 42; Rectangle { width: 20; height: 20; Text { anchors.centerIn: parent; text: index - 3 > 0 ? index - 3 : "" } } } }`,
    "opacity mask": 'Rectangle { id: src; visible: false }\n    Rectangle { id: msk; visible: false }\n    OpacityMask { anchors.fill: src; source: src; maskSource: msk }',
    "mouse position": 'MouseArea { id: mp; onPositionChanged: { box.x = mouse.x; box.y = mouseY } }',
    "number animation id": 'NumberAnimation { id: anim; target: box; property: "x"; from: 0; to: 100; duration: 500 }\n    MouseArea { onClicked: anim.start() }',
    "text animation": 'SequentialAnimation { id: seq; NumberAnimation { target: label; property: "opacity"; to: 0; duration: 200 } ScriptAction { script: label.text = "b" } PropertyAction { target: label; property: "text"; value: "c" } }',
    "binding": 'Binding { target: box; property: "width"; value: root.count }',
    "text of button read": 'Button { id: rb; text: "a" }\n    MouseArea { onClicked: root.note = rb.text }',
    "emoji": `Text { text: "🌸 " + root.count + "\\u00B0C" }`,
    "chinese": `Text { text: "今天是星期" + "日一二三四五六".charAt(root.now.getDay()) }`,
    "url text": `Text { text: "https://example.com" }`,
    "angle bracket": `Text { text: "a < b" }`,
    "html like": `Text { text: "<3" }`,
    "time text": `Text { text: "12:30" }`,
    "note: text": `Text { text: "note:" + root.note }`,
    "content word": `Text { text: "content: " + root.note }`,
    "image word": `Text { text: "image: none" }`,
    "data word": 'property var d: ({ "data": 1 })\n    property int e: root.d.data',
    "open word": 'property bool open: false\n    MouseArea { onClicked: root.open = !root.open }',
    "source word": 'property string kind: "source"',
    "target word": 'property real target: 5\n    Rectangle { width: root.target }',
    // refused until 1.0.2
    "parent's own property": 'MouseArea { onClicked: { parent.count++; parent.on = !parent.on; } }',
    "parent.parent": 'Item { width: 50; height: 50; Item { width: parent.parent.width / 2; height: 5; MouseArea { onClicked: parent.parent.visible = true } } }',
    "size of the widget, three up": 'Item { Item { Item { width: parent.parent.parent.width } } }',
    "drag its parent": 'Rectangle { width: 20; height: 20; MouseArea { anchors.fill: parent; drag.target: parent; drag.axis: Drag.XAxis } }',
    "parent given to a function": 'Item { function grow(item) { item.scale = 1.2; } MouseArea { onClicked: root.go(parent) } }',
    "new parent": 'Item { id: shelf }\n    MouseArea { onClicked: box.parent = shelf }',
    "text of its own": 'Text { text: root.note }',
    "bold text": 'Text { textFormat: Text.RichText; text: "<b>" + root.note + "</b>" }',
    "label, check box, group": 'Column { Label { text: root.note } CheckBox { text: root.note } GroupBox { title: root.note } }',
    "placeholder from a property": 'TextField { placeholderText: root.on ? "On" : "Off" }',
    "tool tip": 'MouseArea { id: hover; hoverEnabled: true; ToolTip.visible: containsMouse; ToolTip.text: "a" }',
    "popup": 'Popup { id: pop; width: 50; height: 20; Text { text: "a" } }\n    MouseArea { onClicked: pop.open() }',
    "menu": 'Menu { id: menu; MenuItem { text: "a"; onTriggered: root.count++ } }\n    MouseArea { onClicked: menu.popup() }',
    "shortcut": 'Shortcut { sequence: "Space"; onActivated: root.count++ }',
    "made while it runs": 'Component { id: star; Rectangle { width: 4; height: 4 } }\n    MouseArea { onClicked: star.createObject(root, { "x": mouse.x, "y": mouse.y }) }',
    "timer: computed interval": 'Timer { interval: root.on ? 500 : 1000; repeat: true }',
    "timer: stopwatch": 'Timer { interval: 10; repeat: true; onTriggered: root.count++ }',
    "timer: once, at once": 'Timer { interval: 1; running: true; onTriggered: root.count = 1 }',
    "model of rows times columns": 'property int rows: 3\n    Repeater { model: root.rows * 7; Rectangle { width: 2; height: 2 } }',
    "picture from a setting": 'property string photo: ""\n    Image { source: root.photo; fillMode: Image.PreserveAspectCrop }',
    "picture written in the code": 'Image { source: "data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'8\' height=\'8\'/>" }',
    "open as a property": 'property bool open: false\n    MouseArea { onClicked: root.open = !root.open }',
    "labels with a colon": 'Column { Text { text: "File: " + root.note } Text { text: "Data: 5" } Text { text: "Image:" } Text { text: "C:/" } }',
    "view's own index": 'ListView { id: list; model: 3; delegate: Rectangle { id: line; width: 20; height: 5; opacity: ListView.isCurrentItem ? 1 : 0.5; MouseArea { anchors.fill: parent; onClicked: line.ListView.view.currentIndex = index } } }',
    "drop area": 'Rectangle { id: chip; width: 9; height: 9; Drag.active: grab.drag.active; Drag.source: chip; MouseArea { id: grab; anchors.fill: parent; drag.target: chip } }\n    DropArea { width: 30; height: 30; onDropped: drop.source.color = "red" }',
    "own function called fetch": 'function fetch() { root.count++; }\n    MouseArea { onClicked: fetch() }'
};

const whole = {
    "screen": 'import QtQuick 2.12\nimport QtQuick.Window 2.12\n\nText { text: Screen.width + " x " + Screen.height }\n',
    "one line": 'import QtQuick 2.12; Item { width: 100; height: 100 }',
    "forbidden words in comments and texts": 'import QtQuick 2.12\nItem{width:100;height:100\n// Qt.quit(); eval; file:///C:/x; parent.parent.parent\n/* NVG.SystemCall */Text{text:"Qt.quit() eval( while (true)"}}\n'
};

Object.keys(js).forEach((name) => exports["code: " + name] = wrap("", "        " + js[name]));
Object.keys(it).forEach((name) => exports["item: " + name] = wrap("    " + it[name]));
Object.keys(whole).forEach((name) => exports["widget: " + name] = whole[name]);
