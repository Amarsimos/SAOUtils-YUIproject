.pragma library

// Seedling's templates: the workbench's Examples, and what Yui looks at when she writes a widget of
// the same kind (through the Bench). Each passes the safety check (Weather: with Network on) and its
// declarations all take effect (tests/seedling/test_seedling_props.js).

var TEMPLATES = [
    {
        "key": "clock",
        "words": ["时钟", "clock", "表盘", "几点", "watch", "時計", "とけい", "何時"],
        "name": "SAO Clock",
        "about": qsTr("Clock: a ring ticking the seconds; seconds can be hidden, colors changed"),
        "code": "import QtQuick 2.12\n\n// @name SAO Clock\nItem {\n    id: root\n    width: 180; height: 180\n\n    // @setting Show Seconds\n    property bool showSeconds: true\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    property date now: new Date()\n\n    Rectangle {\n        anchors.fill: parent\n        radius: width / 2\n        color: \"#E61F2630\"\n        border.color: \"#80FFFFFF\"\n        border.width: 2\n    }\n\n    // Seconds ring.\n    Canvas {\n        id: ring\n        anchors.fill: parent\n        onPaint: {\n            var ctx = getContext(\"2d\");\n            ctx.reset();\n            var part = root.showSeconds ? root.now.getSeconds() / 60 : root.now.getMinutes() / 60;\n            ctx.lineWidth = 6;\n            ctx.strokeStyle = \"rgba(255,255,255,0.15)\";\n            ctx.beginPath();\n            ctx.arc(width / 2, height / 2, width / 2 - 12, 0, Math.PI * 2);\n            ctx.stroke();\n            ctx.strokeStyle = String(root.accent);\n            ctx.beginPath();\n            ctx.arc(width / 2, height / 2, width / 2 - 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);\n            ctx.stroke();\n        }\n    }\n\n    Column {\n        anchors.centerIn: parent\n        spacing: 2\n\n        Text {\n            anchors.horizontalCenter: parent.horizontalCenter\n            textFormat: Text.PlainText; text: Qt.formatTime(root.now, root.showSeconds ? \"hh:mm:ss\" : \"hh:mm\")\n            color: \"white\"\n            font.family: \"SAO UI\"\n            font.pixelSize: root.showSeconds ? 30 : 38\n        }\n\n        Text {\n            anchors.horizontalCenter: parent.horizontalCenter\n            textFormat: Text.PlainText; text: Qt.formatDate(root.now, \"yyyy.MM.dd ddd\")\n            color: root.accent\n            font.family: \"SAO UI\"\n            font.pixelSize: 14\n        }\n    }\n\n    Timer {\n        interval: 1000; running: true; repeat: true\n        onTriggered: {\n            root.now = new Date();\n            ring.requestPaint();\n        }\n    }\n}\n"
    },
    {
        "key": "countdown",
        "words": ["倒计时", "倒数", "距离", "还有几天", "countdown", "纪念日", "days until", "days left", "anniversary", "カウントダウン", "あと何日", "記念日"],
        "name": "Countdown",
        "about": qsTr("Countdown: the title and date are changed in Settings"),
        "code": "import QtQuick 2.12\n\n// @name Countdown\nRectangle {\n    id: root\n    width: 240; height: 110; radius: 10\n    color: \"#E6F4F4F4\"\n    border.color: \"#D4D4D4\"\n\n    // @setting Title\n    property string heading: \"考试\"\n    // @setting Date (yyyy-MM-dd)\n    property string target: \"2026-12-31\"\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    property date today: new Date()\n\n    readonly property int days: {\n        var parts = root.target.split(\"-\");\n        var end = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));\n        var start = new Date(root.today.getFullYear(), root.today.getMonth(), root.today.getDate());\n        return Math.round((end - start) / 86400000);\n    }\n\n    Rectangle {\n        width: 6; height: parent.height - 20\n        anchors.left: parent.left; anchors.leftMargin: 10\n        anchors.verticalCenter: parent.verticalCenter\n        radius: 3\n        color: root.accent\n    }\n\n    Column {\n        anchors.left: parent.left; anchors.leftMargin: 28\n        anchors.verticalCenter: parent.verticalCenter\n        spacing: 2\n\n        Text {\n            textFormat: Text.PlainText; text: root.days >= 0 ? \"距离 \" + root.heading : root.heading + \" 已过去\"\n            color: \"#666666\"\n            font.pixelSize: 14\n        }\n\n        Row {\n            spacing: 6\n\n            Text {\n                id: number\n                textFormat: Text.PlainText; text: isNaN(root.days) ? \"--\" : String(Math.abs(root.days))\n                color: root.accent\n                font.family: \"SAO UI\"\n                font.pixelSize: 48\n            }\n\n            Text {\n                anchors.baseline: number.baseline\n                textFormat: Text.PlainText; text: \"DAYS\"\n                color: \"#888888\"\n                font.family: \"SAO UI\"\n                font.pixelSize: 16\n            }\n        }\n\n        Text {\n            textFormat: Text.PlainText; text: root.target\n            color: \"#999999\"\n            font.family: \"SAO UI\"\n            font.pixelSize: 12\n        }\n    }\n\n    Timer {\n        interval: 60000; running: true; repeat: true\n        onTriggered: root.today = new Date()\n    }\n}\n"
    },
    {
        "key": "todo",
        "words": ["待办", "todo", "清单", "任务", "to-do", "to do", "task", "checklist", "タスク", "やること", "リスト"],
        "name": "Todo",
        "about": qsTr("To-do: remembers its items; theme, font size and showing done ones can be chosen"),
        "code": "import QtQuick 2.12\nimport QtQuick.Controls 2.12\n\n// @name Todo\nRectangle {\n    id: root\n    width: 240; height: 220; radius: 8\n    color: root.dark ? \"#E61F2630\" : \"#E6F4F4F4\"\n\n    // @setting Title\n    property string heading: \"TODO\"\n    // @setting Theme | Light / Dark\n    property string theme: \"Light\"\n    // @setting Font Size | 12 - 24\n    property int fontSize: 15\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    // @setting Show Done\n    property bool showDone: true\n    // @keep\n    property var todos: []\n\n    readonly property bool dark: root.theme === \"Dark\"\n\n    Column {\n        anchors.fill: parent\n        anchors.margins: 10\n        spacing: 6\n\n        Text {\n            textFormat: Text.PlainText; text: root.heading + \" · \" + root.todos.filter(function(t) { return !t.done; }).length\n            color: root.accent\n            font.pixelSize: root.fontSize + 3\n            font.bold: true\n        }\n\n        TextField {\n            id: input\n            width: parent.width\n            placeholderText: \"+\"\n            background: Rectangle {\n                radius: 4\n                color: root.dark ? \"#33FFFFFF\" : \"white\"\n                border.color: input.activeFocus ? root.accent : \"#CCCCCC\"\n            }\n            onAccepted: {\n                if (input.text.trim() === \"\")\n                    return;\n                root.todos = root.todos.concat([{\"text\": input.text, \"done\": false}]);\n                input.text = \"\";\n            }\n        }\n\n        Repeater {\n            model: root.todos\n            Text {\n                visible: root.showDone || !modelData.done\n                width: parent.width\n                elide: Text.ElideRight\n                textFormat: Text.PlainText; text: (modelData.done ? \"✓ \" : \"○ \") + modelData.text\n                color: modelData.done ? \"#888888\" : (root.dark ? \"white\" : \"#333333\")\n                font.pixelSize: root.fontSize\n                font.strikeout: modelData.done\n                MouseArea {\n                    anchors.fill: parent\n                    onClicked: {\n                        var list = root.todos.slice();\n                        list[index] = {\"text\": modelData.text, \"done\": !modelData.done};\n                        root.todos = list;\n                    }\n                }\n            }\n        }\n    }\n}\n"
    },
    {
        "key": "habit",
        "words": ["打卡", "习惯", "habit", "连续", "streak", "習慣", "連続", "毎日"],
        "name": "Habit",
        "about": qsTr("Habit tracker: tap once a day, shows the streak"),
        "code": "import QtQuick 2.12\n\n// @name Habit\nRectangle {\n    id: root\n    width: 220; height: 120; radius: 10\n    color: \"#E61F2630\"\n\n    // @setting Habit\n    property string habit: \"喝水\"\n    // @setting Accent\n    property color accent: \"#2CE67C\"\n    // @keep\n    property var days: []\n    property date now: new Date()\n\n    readonly property string todayKey: Qt.formatDate(root.now, \"yyyy-MM-dd\")\n    readonly property bool doneToday: root.days.indexOf(root.todayKey) !== -1\n    // Streak up to today.\n    readonly property int streak: {\n        var count = 0;\n        for (var i = 0; i < 366; i++) {\n            var d = new Date(root.now.getFullYear(), root.now.getMonth(), root.now.getDate() - i - (root.doneToday ? 0 : 1));\n            if (root.days.indexOf(Qt.formatDate(d, \"yyyy-MM-dd\")) === -1)\n                break;\n            count++;\n        }\n        return count;\n    }\n\n    Column {\n        anchors.left: parent.left; anchors.leftMargin: 14\n        anchors.verticalCenter: parent.verticalCenter\n        spacing: 4\n\n        Text {\n            textFormat: Text.PlainText; text: root.habit\n            color: \"white\"\n            font.pixelSize: 16\n        }\n\n        Row {\n            spacing: 6\n\n            Text {\n                id: count\n                textFormat: Text.PlainText; text: String(root.streak)\n                color: root.accent\n                font.family: \"SAO UI\"\n                font.pixelSize: 40\n            }\n\n            Text {\n                anchors.baseline: count.baseline\n                textFormat: Text.PlainText; text: \"DAYS\"\n                color: \"#AAAAAA\"\n                font.family: \"SAO UI\"\n                font.pixelSize: 14\n            }\n        }\n    }\n\n    // Click: toggle today.\n    Rectangle {\n        anchors.right: parent.right; anchors.rightMargin: 16\n        anchors.verticalCenter: parent.verticalCenter\n        width: 54; height: 54; radius: 27\n        color: root.doneToday ? root.accent : \"transparent\"\n        border.color: root.accent\n        border.width: 3\n\n        Text {\n            anchors.centerIn: parent\n            textFormat: Text.PlainText; text: root.doneToday ? \"✓\" : \"+\"\n            color: root.doneToday ? \"white\" : root.accent\n            font.pixelSize: 26\n        }\n\n        MouseArea {\n            anchors.fill: parent\n            onClicked: {\n                if (root.doneToday)\n                    root.days = root.days.filter(function(d) { return d !== root.todayKey; });\n                else\n                    root.days = root.days.concat([root.todayKey]).slice(-400);\n            }\n        }\n    }\n\n    Timer {\n        interval: 60000; running: true; repeat: true\n        onTriggered: root.now = new Date()\n    }\n}\n"
    },
    {
        "key": "pomodoro",
        "words": ["番茄", "pomodoro", "专注", "focus", "ポモドーロ", "集中"],
        "name": "Pomodoro",
        "about": qsTr("Pomodoro: work / break lengths adjustable, counts how many are done today"),
        "code": "import QtQuick 2.12\n\n// @name Pomodoro\nRectangle {\n    id: root\n    width: 220; height: 130; radius: 10\n    color: \"#E61F2630\"\n\n    // @setting Work (minutes) | 5 - 90\n    property int workMinutes: 25\n    // @setting Rest (minutes) | 1 - 30\n    property int restMinutes: 5\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    // @keep\n    property var record: ({\"date\": \"\", \"count\": 0})\n\n    property bool resting: false\n    property bool running: false\n    property int remaining: root.workMinutes * 60\n\n    readonly property string todayKey: Qt.formatDate(new Date(), \"yyyy-MM-dd\")\n    readonly property int todayCount: root.record.date === root.todayKey ? root.record.count : 0\n\n    Column {\n        anchors.centerIn: parent\n        spacing: 4\n\n        Text {\n            anchors.horizontalCenter: parent.horizontalCenter\n            textFormat: Text.PlainText; text: root.resting ? \"REST\" : \"FOCUS\"\n            color: root.resting ? \"#4BB4EC\" : root.accent\n            font.family: \"SAO UI\"\n            font.pixelSize: 16\n        }\n\n        Text {\n            anchors.horizontalCenter: parent.horizontalCenter\n            textFormat: Text.PlainText; text: Math.floor(root.remaining / 60) + \":\" + (root.remaining % 60 < 10 ? \"0\" : \"\") + root.remaining % 60\n            color: \"white\"\n            font.family: \"SAO UI\"\n            font.pixelSize: 42\n        }\n\n        Text {\n            anchors.horizontalCenter: parent.horizontalCenter\n            textFormat: Text.PlainText; text: (root.running ? \"点击暂停\" : \"点击开始\") + \" · 今天 \" + root.todayCount\n            color: \"#AAAAAA\"\n            font.pixelSize: 12\n        }\n    }\n\n    MouseArea {\n        anchors.fill: parent\n        onClicked: root.running = !root.running\n    }\n\n    Timer {\n        interval: 1000; running: root.running; repeat: true\n        onTriggered: {\n            if (root.remaining > 1) {\n                root.remaining = root.remaining - 1;\n                return;\n            }\n            if (!root.resting)\n                root.record = {\"date\": root.todayKey, \"count\": root.todayCount + 1};\n            root.resting = !root.resting;\n            root.remaining = (root.resting ? root.restMinutes : root.workMinutes) * 60;\n        }\n    }\n}\n"
    },
    {
        "key": "progress",
        "words": ["进度", "progress", "过去了", "elapsed", "進捗", "経過"],
        "name": "Year Progress",
        "about": qsTr("Year / month / day progress bars"),
        "code": "import QtQuick 2.12\n\n// @name Year Progress\nRectangle {\n    id: root\n    width: 240; height: 120; radius: 10\n    color: \"#E6F4F4F4\"\n    border.color: \"#D4D4D4\"\n\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    property date now: new Date()\n\n    // Progress, 0-1.\n    function part(kind) {\n        var n = root.now;\n        var start, end;\n        if (kind === \"year\") {\n            start = new Date(n.getFullYear(), 0, 1);\n            end = new Date(n.getFullYear() + 1, 0, 1);\n        } else if (kind === \"month\") {\n            start = new Date(n.getFullYear(), n.getMonth(), 1);\n            end = new Date(n.getFullYear(), n.getMonth() + 1, 1);\n        } else {\n            start = new Date(n.getFullYear(), n.getMonth(), n.getDate());\n            end = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);\n        }\n        return (n - start) / (end - start);\n    }\n\n    Column {\n        anchors.fill: parent\n        anchors.margins: 14\n        spacing: 10\n\n        Repeater {\n            model: [[\"YEAR\", \"year\"], [\"MONTH\", \"month\"], [\"DAY\", \"day\"]]\n\n            Item {\n                id: line\n                width: parent.width; height: 22\n                readonly property real value: root.part(modelData[1])\n\n                Text {\n                    width: 56\n                    textFormat: Text.PlainText; text: modelData[0]\n                    color: \"#666666\"\n                    font.family: \"SAO UI\"\n                    font.pixelSize: 14\n                }\n\n                Rectangle {\n                    x: 58\n                    width: line.width - 58 - 44; height: 8; radius: 4\n                    anchors.verticalCenter: parent.verticalCenter\n                    color: \"#DDDDDD\"\n\n                    Rectangle {\n                        width: parent.width * line.value; height: parent.height; radius: 4\n                        color: root.accent\n                    }\n                }\n\n                Text {\n                    anchors.right: parent.right\n                    textFormat: Text.PlainText; text: Math.floor(line.value * 100) + \"%\"\n                    color: \"#666666\"\n                    font.family: \"SAO UI\"\n                    font.pixelSize: 14\n                }\n            }\n        }\n    }\n\n    Timer {\n        interval: 60000; running: true; repeat: true\n        onTriggered: root.now = new Date()\n    }\n}\n"
    },
    {
        "key": "weather",
        "words": ["天气", "weather", "气温", "temperature", "forecast", "天気", "気温"],
        "name": "Weather",
        "about": qsTr("Weather (online): the city and coordinates are changed in Settings"),
        "code": "import QtQuick 2.12\n\n// @name Weather\nRectangle {\n    id: root\n    width: 220; height: 100; radius: 10\n    color: \"#E61F2630\"\n\n    // @setting City\n    property string city: \"Tokyo\"\n    // @setting Latitude | -90 - 90\n    property real latitude: 35.68\n    // @setting Longitude | -180 - 180\n    property real longitude: 139.69\n    property string temp: \"--\"\n    property string sky: \"...\"\n\n    function describe(code) {\n        if (code === 0) return \"晴\";\n        if (code < 4) return \"多云\";\n        if (code < 50) return \"雾\";\n        if (code < 70) return \"雨\";\n        if (code < 80) return \"雪\";\n        return \"雷雨\";\n    }\n\n    function refresh() {\n        var request = new XMLHttpRequest();\n        request.onreadystatechange = function() {\n            if (request.readyState !== XMLHttpRequest.DONE)\n                return;\n            if (request.status !== 200) {\n                root.sky = \"offline\";\n                return;\n            }\n            var data = JSON.parse(request.responseText);\n            root.temp = Math.round(data[\"current_weather\"][\"temperature\"]) + \"°\";\n            root.sky = root.describe(data[\"current_weather\"][\"weathercode\"]);\n        };\n        request.open(\"GET\", \"https://api.open-meteo.com/v1/forecast?latitude=\" + root.latitude + \"&longitude=\" + root.longitude + \"&current_weather=true\");\n        request.send();\n    }\n\n    Column {\n        anchors.left: parent.left; anchors.leftMargin: 16\n        anchors.verticalCenter: parent.verticalCenter\n\n        Text {\n            textFormat: Text.PlainText; text: root.city\n            color: \"#F1AA03\"\n            font.pixelSize: 16\n        }\n\n        Text {\n            textFormat: Text.PlainText; text: root.sky\n            color: \"#CCCCCC\"\n            font.pixelSize: 14\n        }\n    }\n\n    Text {\n        anchors.right: parent.right; anchors.rightMargin: 16\n        anchors.verticalCenter: parent.verticalCenter\n        textFormat: Text.PlainText; text: root.temp\n        color: \"white\"\n        font.family: \"SAO UI\"\n        font.pixelSize: 44\n    }\n\n    // Refetch on change.\n    onLatitudeChanged: again.restart()\n    onLongitudeChanged: again.restart()\n\n    Timer {\n        id: again\n        interval: 800\n        onTriggered: root.refresh()\n    }\n\n    Timer {\n        interval: 1800000; running: true; repeat: true; triggeredOnStart: true\n        onTriggered: root.refresh()\n    }\n}\n"
    },
    {
        "key": "moods",
        "words": ["心情", "mood", "feeling", "気分", "気持ち"],
        "name": "Mood Calendar",
        "about": qsTr("Mood calendar (reads Yui's data, offline): moods of the last 30 days and days together"),
        "code": "import QtQuick 2.12\n\n// @name Mood Calendar\nRectangle {\n    id: root\n    width: 250; height: 150; radius: 10\n    color: \"#E6F4F4F4\"\n    border.color: \"#D4D4D4\"\n\n    // @yui mood_history\n    property var moods: []\n    // @yui companion_days\n    property int days: 0\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n\n    // Last 30 days, oldest first (0: none).\n    readonly property var cells: {\n        var out = [];\n        var now = new Date();\n        for (var i = 0; i < 30; i++) {\n            var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29 + i);\n            var key = Qt.formatDate(d, \"yyyy-MM-dd\");\n            var score = 0;\n            for (var j = 0; j < root.moods.length; j++)\n                if (root.moods[j].day === key)\n                    score = root.moods[j].score;\n            out.push(score);\n        }\n        return out;\n    }\n\n    function shade(score) {\n        if (score === 0)\n            return \"#E2E2E2\";\n        return Qt.rgba(0.95, 0.67, 0.01, 0.25 + score * 0.15);\n    }\n\n    Text {\n        x: 12; y: 8\n        textFormat: Text.PlainText; text: \"MOOD · 30 DAYS\"\n        color: root.accent\n        font.family: \"SAO UI\"\n        font.pixelSize: 15\n    }\n\n    Text {\n        anchors.right: parent.right; anchors.rightMargin: 12\n        y: 8\n        textFormat: Text.PlainText; text: \"DAY \" + root.days\n        color: \"#888888\"\n        font.family: \"SAO UI\"\n        font.pixelSize: 15\n    }\n\n    Grid {\n        x: 12; y: 34\n        columns: 10\n        spacing: 4\n\n        Repeater {\n            model: root.cells\n\n            Rectangle {\n                width: 19; height: 19; radius: 4\n                color: root.shade(modelData)\n                border.color: index === 29 ? root.accent : \"transparent\"\n                border.width: 2\n            }\n        }\n    }\n\n    Text {\n        x: 12\n        anchors.bottom: parent.bottom; anchors.bottomMargin: 8\n        textFormat: Text.PlainText; text: \"颜色越深，那天心情越好\"\n        color: \"#999999\"\n        font.pixelSize: 11\n    }\n}\n"
    }
];

// Widget Style's default (Seedling Settings): what Yui's widgets look like unless the user says
// otherwise.
// Shown and edited in Seedling Settings (Widget Style), so in the UI's language.
// The texts the templates' widgets show, in the UI's language: [as written in the code, its text], %1
// standing for the code (an expression) put there. The Chinese gives back the code as written.
function quoted(text, expression) {
    return JSON.stringify(text).split("%1").join(expression ? "\" + " + expression + " + \"" : "");
}

var TEMPLATE_TEXTS = [
    ["\"考试\"", quoted(qsTr("Exam"))],
    ["\"距离 \" + root.heading", quoted(qsTr("Until %1"), "root.heading")],
    ["root.heading + \" 已过去\"", quoted(qsTr("%1 has passed"), "root.heading")],
    ["\"喝水\"", quoted(qsTr("Drink water"))],
    ["\"点击暂停\"", quoted(qsTr("Tap to pause"))],
    ["\"点击开始\"", quoted(qsTr("Tap to start"))],
    ["\" · 今天 \" + root.todayCount", quoted(qsTr(" · today %1"), "root.todayCount")],
    ["\"晴\"", quoted(qsTr("Clear"))],
    ["\"多云\"", quoted(qsTr("Cloudy"))],
    ["\"雾\"", quoted(qsTr("Fog"))],
    ["\"雨\"", quoted(qsTr("Rain"))],
    ["\"雪\"", quoted(qsTr("Snow"))],
    ["\"雷雨\"", quoted(qsTr("Thunderstorm"))],
    ["\"颜色越深，那天心情越好\"", quoted(qsTr("The darker the color, the better the mood that day"))]
];

TEMPLATES.forEach(function(template) {
    TEMPLATE_TEXTS.forEach(function(pair) {
        template.code = template.code.split(pair[0]).join(pair[1]);
    });
});

var DEFAULT_STYLE = qsTr("The style of the SAO (Sword Art Online) game UI: the main color is SAO orange #F1AA03; panels use a white to light grey gradient (#FAFAFA → #E9E9E9) with a thin grey border, or dark translucent #E61F2630; English and numbers in the font \"SAO UI\", other text in the default font; corner radius 6 to 10, room around everything, clear text with enough contrast; few, well-chosen decorations and soft animations.");

// The template that fits request best (by its words), or null.
function match(request) {
    var text = String(request || "").toLowerCase();
    var best = null;
    var bestCount = 0;
    for (var i = 0; i < TEMPLATES.length; i++) {
        var count = 0;
        for (var j = 0; j < TEMPLATES[i].words.length; j++)
            if (text.indexOf(TEMPLATES[i].words[j]) !== -1)
                count++;

        if (count > bestCount) {
            best = TEMPLATES[i];
            bestCount = count;
        }
    }
    return best;
}

// The template of key, or null.
function find(key) {
    for (var i = 0; i < TEMPLATES.length; i++)
        if (TEMPLATES[i].key === key)
            return TEMPLATES[i];

    return null;
}
