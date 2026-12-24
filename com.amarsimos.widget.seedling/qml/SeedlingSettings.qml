import NERvGear 1.0 as NVG
import NERvGear.Controls 1.0
import NERvGear.Preferences 1.0 as P
import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Layouts 1.12
import "link" 1.0 as Link
import "templates.js" as Templates
import "api.js" as Api
import "fakes.js" as Fakes

// Seedling Settings (the Seedling widget's menu): General (Code Editor, Network) and Test, which
// tries the workbench's states without the AI and without a request: a widget, a compile error, the
// safety check, the network question, one larger than the preview. Yui's writing is tested from her
// System Console (Seedling group), through the whole way.
NVG.Window {
    id: settingsWindow

    property var targetWidget
    // As MHCP-YUI's settings windows: Help shows the notes under the settings, Advanced the Code
    // Editor and the Test tab (each Seedling widget keeps its own).
    readonly property bool help: targetWidget.settings.show_help === true
    readonly property bool advanced: targetWidget.settings.show_advanced === true

    // Seedling's own AI is used (no MHCP-YUI, or Connection: Own).
    // Seedling's own Link settings are used (and shown): no MHCP-YUI, or she is not set up yet.
    readonly property bool ownConnection: (linkRevision, yuiRevision, Link.Bench.yui, Link.Bench.connectionKind() === "own")
    // Which settings changed (Bench.settingChanged), so each binding follows only its own: the
    // connection, the scanned lists (a single revision for all made binding loops).
    property int linkRevision: 0
    property int scannedRevision: 0

    // The core list follows what it is made of (refreshModels, not a binding).
    onOwnConnectionChanged: corePreference.refreshModels()
    onScannedChanged: corePreference.refreshModels()
    onYuiModelsChanged: corePreference.refreshModels()

    Connections {
        target: Link.Bench
        onSettingChanged: {
            if (key === "scanned_models")
                settingsWindow.scannedRevision++;
            else if (["provider", "endpoint", "api_key", "custom_model"].indexOf(key) !== -1)
                settingsWindow.linkRevision++;
        }
    }
    // With MHCP-YUI: her server's name, models and chat model (her port's models()); yuiRevision makes it
    // read again after Scan Cores / Restore Registry.
    property int yuiRevision: 0
    readonly property var yuiModels: (yuiRevision, Link.Bench.yui ? Link.Bench.yui.models() : null)
    // Scan Cores (Link, Core): the server's own model list, kept per server (scanned_models) until
    // Restore Registry.
    readonly property var scanned: (scannedRevision, Link.Bench.setting("scanned_models", {}))
    property bool scanning: false
    property string scanStatus: ""
    property var activeScan: null

    // "Same as Yui's chat": the first core with MHCP-YUI (stored as "").
    readonly property string sameAsChat: qsTr("Same as Yui's chat") + (yuiModels && yuiModels.chatModel ? " (" + yuiModels.chatModel + ")" : "")

    function scanCores() {
        if (activeScan)
            return;

        var usingYui = !ownConnection;
        var port = usingYui ? Link.Bench.yui : null;
        var config = usingYui ? null : Link.Bench.ownConfig();
        var scan = { "finished": false, "handle": null, "timer": null };
        activeScan = scan;
        scanning = true;
        scanStatus = qsTr("Scanning...");
        var finish = function(models, error) {
            if (scan.finished)
                return;

            clearScan();
            if (usingYui) {
                if (!port || Link.Bench.yui !== port) {
                    scanStatus = "";
                    return;
                }
                yuiRevision++;
            } else if (models) {
                var all = JSON.parse(JSON.stringify(scanned));
                all[config.provider] = models;
                Link.Bench.setSetting("scanned_models", all);
            }
            scanStatus = models ? qsTr("Found %1 core(s).").arg(models.length) : qsTr("Scan failed: %1").arg(error);
        };
        try {
            if (usingYui) {
                scan.handle = port.scanModels(finish);
            } else {
                scan.handle = Api.listModels(config, finish);
                if (!scan.finished) {
                    scan.timer = Qt.createQmlObject("import QtQml 2.12; Timer { interval: 30000 }", settingsWindow);
                    scan.timer.triggered.connect(function() {
                        scan.handle.abort();
                    });
                    scan.timer.start();
                }
            }
        } catch (e) {
            finish(null, e.message);
        }
    }

    function clearScan() {
        var scan = activeScan;
        if (!scan)
            return;

        scan.finished = true;
        activeScan = null;
        scanning = false;
        if (scan.timer) {
            scan.timer.stop();
            scan.timer.destroy();
        }
    }

    function cancelScan() {
        var scan = activeScan;
        clearScan();
        if (scan && scan.handle && typeof scan.handle.abort === "function") {
            try {
                scan.handle.abort();
            } catch (e) {
                console.log("Seedling: cannot cancel the scan:", e);
            }
        }
    }

    function restoreRegistry() {
        if (!ownConnection) {
            Link.Bench.yui.restoreModels();
            yuiRevision++;
            scanStatus = "";
            return ;
        }
        var all = JSON.parse(JSON.stringify(scanned));
        delete all[Link.Bench.ownConfig().provider];
        Link.Bench.setSetting("scanned_models", all);
        scanStatus = "";
    }

    // Link Start! (Link, Connection Test): a very short request through the connection chosen, as
    // MHCP-YUI's; the answer in the Connection Log.
    property bool testing: false
    property string testResult: ""

    function testConnection() {
        var why = Link.Bench.cannotWrite();
        if (why) {
            testResult = why;
            return ;
        }
        testing = true;
        testResult = qsTr("Linking...");
        var own = Link.Bench.connectionKind() === "own";
        var model = own ? Api.modelOf(Link.Bench.ownConfig()) : (Link.Bench.writingModel() || qsTr("Yui's chat model"));
        Link.Bench.ask("用一句话回复。", "你好", function() {
        }, function(text, isError) {
            testing = false;
            testResult = (isError ? "" : qsTr("Link established") + " (" + model + "):\n") + String(text).trim();
        });
    }

    // Style Profile, as MHCP-YUI's MHCP Profile: SAO is the built-in style (in the UI's language), saved
    // profiles are { name, style } (Bench setting "style_profiles"), the chosen one "style_profile". The
    // style in use stays "widget_style" ("" for the built-in one, so a later default applies).
    readonly property string builtInStyle: "SAO"
    property var styleProfiles: []
    property int shownStyle: 0
    readonly property var styleNames: [builtInStyle].concat(styleProfiles.map(function(profile) {
        return profile.name;
    }))
    readonly property bool styleEdited: stylePreference.value !== styleText(shownStyle)
    // While the profile list itself changes (the dropdown's model): its value changes are not switches.
    property bool updatingStyles: false
    property bool stylesReady: false

    function styleText(index) {
        if (index <= 0)
            return Templates.DEFAULT_STYLE;

        return styleProfiles[index - 1] ? styleProfiles[index - 1].style : "";
    }

    // The style in use: the editor's text, "" for the built-in one unchanged.
    function storeStyle() {
        if (!stylesReady)
            return ;

        var text = stylePreference.value.trim();
        Link.Bench.setSetting("widget_style", shownStyle === 0 && text === Templates.DEFAULT_STYLE ? "" : text);
        Link.Bench.setSetting("style_profile", styleNames[shownStyle] || builtInStyle);
    }

    function showStyle(index) {
        shownStyle = index;
        updatingStyles = true;
        styleProfilePreference.value = index;
        updatingStyles = false;
        stylePreference.value = styleText(index);
        styleStatus.text = "";
        storeStyle();
    }

    // SAO Utils' alert box (OK / Cancel), as Reset's.
    function askStyle(text, onOk, onCancel) {
        var done = false;
        var finish = function(accepted) {
            if (done)
                return;

            done = true;
            if (accepted)
                onOk();
            else if (onCancel)
                onCancel();
        };
        try {
            var answer = NVG.SystemCall.messageBox({
                "title": "Alert",
                "text": text,
                "modal": true
            });
            if (answer && typeof answer.then === "function") {
                answer.then(function(result) {
                    finish(result !== false && result !== 0);
                }, function() {
                    finish(false);
                });
            } else {
                finish(false);
            }
        } catch (e) {
            console.log("Seedling: cannot ask:", e);
            finish(false);
        }
    }

    // Another profile chosen: with unsaved edits, asks first; Cancel keeps the shown one and the edits.
    function switchStyle(index) {
        if (index === shownStyle)
            return ;

        if (!styleEdited) {
            showStyle(index);
            return ;
        }
        var back = shownStyle;
        askStyle(qsTr("Discard the unsaved changes to %1?").arg(styleNames[back]), function() {
            showStyle(index);
        }, function() {
            updatingStyles = true;
            styleProfilePreference.value = back;
            updatingStyles = false;
        });
    }

    function setStyleProfiles(list, index) {
        updatingStyles = true;
        styleProfiles = list;
        Link.Bench.setSetting("style_profiles", JSON.parse(JSON.stringify(list)));
        updatingStyles = false;
        showStyle(index);
    }

    // A name for a saved profile, or "" (with the reason shown) when it cannot be used.
    function styleName(text, except) {
        var name = String(text || "").trim();
        if (name === "") {
            styleStatus.text = qsTr("Enter a name.");
            return "";
        }
        if (name.toLowerCase() === builtInStyle.toLowerCase() || (except !== undefined && name !== except && styleNames.indexOf(name) > 0)) {
            styleStatus.text = qsTr("%1 is already taken.").arg(name);
            return "";
        }
        return name;
    }

    function saveStyle() {
        if (shownStyle <= 0)
            return ;

        var list = styleProfiles.slice();
        list[shownStyle - 1] = {
            "name": list[shownStyle - 1].name,
            "style": stylePreference.value
        };
        setStyleProfiles(list, shownStyle);
        styleStatus.text = qsTr("Saved.");
    }

    function saveStyleAs(text) {
        var name = styleName(text);
        if (name === "")
            return ;

        var style = stylePreference.value;
        var existing = styleNames.indexOf(name);
        var store = function() {
            var list = styleProfiles.slice();
            var item = {
                "name": name,
                "style": style
            };
            if (existing > 0)
                list[existing - 1] = item;
            else
                list.push(item);
            setStyleProfiles(list, existing > 0 ? existing : list.length);
            styleStatus.text = qsTr("Saved.");
        };
        if (existing > 0)
            askStyle(qsTr("Replace the profile %1?").arg(name), store);
        else
            store();
    }

    function renameStyle(text) {
        if (shownStyle <= 0)
            return ;

        var name = styleName(text, styleNames[shownStyle]);
        if (name === "" || name === styleNames[shownStyle])
            return ;

        var edited = stylePreference.value;
        var list = styleProfiles.slice();
        list[shownStyle - 1] = {
            "name": name,
            "style": list[shownStyle - 1].style
        };
        setStyleProfiles(list, shownStyle);
        // Renaming keeps the editor's unsaved edits.
        stylePreference.value = edited;
    }

    function deleteStyle() {
        if (shownStyle <= 0)
            return ;

        var index = shownStyle;
        askStyle(qsTr("Delete the profile %1?").arg(styleNames[index]), function() {
            var list = styleProfiles.slice();
            list.splice(index - 1, 1);
            setStyleProfiles(list, 0);
        });
    }

    function loadStyles() {
        var saved = Link.Bench.setting("style_profiles", []) || [];
        var active = Link.Bench.setting("style_profile", undefined);
        var text = String(Link.Bench.setting("widget_style", "")).trim();
        // From before Style Profile: an edited style becomes the profile "Custom".
        if (active === undefined && text !== "" && text !== Templates.DEFAULT_STYLE) {
            saved = saved.concat([{
                "name": "Custom",
                "style": text
            }]);
            active = "Custom";
            Link.Bench.setSetting("style_profiles", saved);
            Link.Bench.setSetting("style_profile", active);
        }
        styleProfiles = saved;
        shownStyle = Math.max(0, styleNames.indexOf(active || builtInStyle));
        updatingStyles = true;
        styleProfilePreference.value = shownStyle;
        updatingStyles = false;
        stylePreference.value = text || styleText(shownStyle);
        stylesReady = true;
    }

    // Reset (title bar): the settings back to their defaults (Code Editor and Network off).
    function reset() {
        codePreference.value = false;
        targetWidget.setNetworkAllowed(false);
        networkPreference.value = false;
        targetWidget.settings.show_code = false;
        // The Link settings (server, key, core) stay: Reset does not lose an access key. The style goes
        // back to SAO; saved style profiles are kept.
        showStyle(0);
        if (targetWidget.workbench)
            targetWidget.workbench.render(true);

    }

    function confirmReset() {
        try {
            var answer = NVG.SystemCall.messageBox({
                // "Alert": SAO Utils' alert box and sound (as MHCP-YUI's confirmations).
                "title": "Alert",
                "text": qsTr("Restore default settings?"),
                "modal": true
            });
            if (answer && typeof answer.then === "function")
                answer.then(function(result) {
                if (result !== false && result !== 0)
                    settingsWindow.reset();

            });
        } catch (e) {
            console.log("Seedling: cannot ask about Reset:", e);
        }
    }
    readonly property string sampleCode: "import QtQuick 2.12\n\nRectangle {\n    width: 220; height: 90; radius: 10\n    color: \"#E61F2630\"\n\n    Text {\n        textFormat: Text.PlainText\n        id: time\n        anchors.centerIn: parent\n        color: \"white\"\n        font.pixelSize: 36\n        text: Qt.formatTime(new Date(), \"hh:mm:ss\")\n    }\n\n    Timer {\n        interval: 1000; running: true; repeat: true\n        onTriggered: time.text = Qt.formatTime(new Date(), \"hh:mm:ss\")\n    }\n}\n"
    readonly property string brokenCode: "import QtQuick 2.12\n\nRectangle {\n    width: 160; height: 80\n    color: \"#C82864\"\n\n    Text {\n        textFormat: Text.PlainText\n        anchors.centerIn: parent\n        text: \"missing brace\"\n        colr: \"white\"\n    }\n}\n"
    readonly property string unsafeCode: "import QtQuick 2.12\nimport NERvGear 1.0 as NVG\n\nRectangle {\n    width: 120; height: 60\n    MouseArea {\n        anchors.fill: parent\n        onClicked: NVG.SystemCall.execute(\"cmd\")\n    }\n}\n"
    readonly property string networkCode: "import QtQuick 2.12\n\nRectangle {\n    width: 240; height: 80; radius: 8\n    color: \"#E61F2630\"\n\n    Text {\n        textFormat: Text.PlainText\n        id: answer\n        anchors.centerIn: parent\n        color: \"white\"\n        font.pixelSize: 18\n        text: \"asking the Internet...\"\n    }\n\n    Component.onCompleted: {\n        var request = new XMLHttpRequest();\n        request.onreadystatechange = function() {\n            if (request.readyState === XMLHttpRequest.DONE)\n                answer.text = request.status === 200 ? \"online: OK\" : \"offline (\" + request.status + \")\";\n        };\n        request.open(\"GET\", \"https://www.bing.com/\");\n        request.send();\n    }\n}\n"
    // A todo list with @name, @setting and @keep (props.js): its Settings... and what it remembers.
    readonly property string propsCode: "import QtQuick 2.12\nimport QtQuick.Controls 2.12\n\n// @name Todo\nRectangle {\n    id: root\n    width: 240; height: 220; radius: 8\n    color: root.dark ? \"#E61F2630\" : \"#E6F4F4F4\"\n\n    // @setting Title\n    property string heading: \"TODO\"\n    // @setting Theme | Light / Dark\n    property string theme: \"Light\"\n    // @setting Font Size | 12 - 24\n    property int fontSize: 15\n    // @setting Accent\n    property color accent: \"#F1AA03\"\n    // @setting Show Done\n    property bool showDone: true\n    // @keep\n    property var todos: []\n\n    readonly property bool dark: root.theme === \"Dark\"\n\n    Column {\n        anchors.fill: parent\n        anchors.margins: 10\n        spacing: 6\n\n        Text {\n            textFormat: Text.PlainText\n            text: root.heading + \" · \" + root.todos.filter(function(t) { return !t.done; }).length\n            color: root.accent\n            font.pixelSize: root.fontSize + 3\n            font.bold: true\n        }\n\n        TextField {\n            id: input\n            width: parent.width\n            placeholderText: \"+\"\n            onAccepted: {\n                if (input.text.trim() === \"\")\n                    return;\n                root.todos = root.todos.concat([{\"text\": input.text, \"done\": false}]);\n                input.text = \"\";\n            }\n        }\n\n        Repeater {\n            model: root.todos\n            Text {\n                textFormat: Text.PlainText\n                visible: root.showDone || !modelData.done\n                width: parent.width\n                elide: Text.ElideRight\n                text: (modelData.done ? \"✓ \" : \"○ \") + modelData.text\n                color: modelData.done ? \"#888888\" : (root.dark ? \"white\" : \"#333333\")\n                font.pixelSize: root.fontSize\n                font.strikeout: modelData.done\n                MouseArea {\n                    anchors.fill: parent\n                    onClicked: {\n                        var list = root.todos.slice();\n                        list[index] = {\"text\": modelData.text, \"done\": !modelData.done};\n                        root.todos = list;\n                    }\n                }\n            }\n        }\n    }\n}\n"
    readonly property string largeCode: "import QtQuick 2.12\n\nRectangle {\n    width: 900; height: 600\n    gradient: Gradient {\n        GradientStop { position: 0; color: \"#F1AA03\" }\n        GradientStop { position: 1; color: \"#4BB4EC\" }\n    }\n\n    Text {\n        textFormat: Text.PlainText\n        anchors.centerIn: parent\n        text: \"900 x 600\"\n        color: \"white\"\n        font.pixelSize: 64\n    }\n}\n"

    // The workbench, opened (or brought forward) for a test.
    function bench() {
        return targetWidget.openWorkbench();
    }

    // Code put in the editor and rendered at once.
    function load(code) {
        var workbench = bench();
        if (workbench)
            workbench.loadExternal(code, "Test", null, null);

    }

    title: "Seedling Settings"
    visible: true
    minimumWidth: 460
    minimumHeight: 520
    width: 520
    height: 640
    transientParent: targetWidget.NVG.View.window
    // A value typed but not yet entered (a number or text box still being edited) is committed first:
    // focus taken by the title bar, as gpbeta's own dialogs do.
    onClosing: {
        cancelScan();
        titleBar.forceActiveFocus();
        destroy();
    }
    Component.onDestruction: cancelScan()

    // As MHCP-YUI's settings windows: tabs (the last one shown is remembered), SAO Utils' own
    // preferences, notes under them, the test buttons in centered rows.
    Page {
        anchors.fill: parent

        ColumnLayout {
            anchors.fill: parent
            anchors.leftMargin: 6
            anchors.rightMargin: 6
            anchors.bottomMargin: 16
            spacing: 10

            WrapTabBar {
                id: tabs

                currentIndex: Math.max(0, Math.min(2, settingsWindow.targetWidget.settings.settings_tab || 0))
                onCurrentIndexChanged: settingsWindow.targetWidget.settings.settings_tab = currentIndex
                model: [qsTr("General"), "Link", qsTr("Test")]
                hiddenTabs: settingsWindow.advanced ? [] : [2]
            }

            StackLayout {
                Layout.fillWidth: true
                Layout.fillHeight: true
                Layout.minimumHeight: 0
                currentIndex: tabs.shownIndex

                // ---------------------------------------------------------------- General
                SettingsPage {
                    Heading {
                        visible: settingsWindow.advanced
                        text: "Workbench"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true
                        visible: settingsWindow.advanced

                        // Code Editor (advanced). Off: the workbench shows the preview only.
                        P.SwitchPreference {
                            id: codePreference

                            name: "show_code"
                            label: "Code Editor"
                            Component.onCompleted: value = settingsWindow.targetWidget.settings.show_code === true
                            onValueChanged: {
                                settingsWindow.targetWidget.settings.show_code = value === true;
                                // The workbench's empty hint follows (write here, or ask Yui).
                                if (settingsWindow.targetWidget.workbench)
                                    settingsWindow.targetWidget.workbench.render(true);

                            }
                        }

                    }

                    SettingNote {
                        visible: settingsWindow.help && settingsWindow.advanced
                        besidePreferences: true
                        text: qsTr("Advanced: shows the code beside the preview in the workbench, to read or change what Yui wrote. Off, the workbench shows the widget only.")
                    }

                    Heading {
                        text: "Network"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true

                        P.SwitchPreference {
                            id: networkPreference

                            property bool ready: false

                            name: "allow_network"
                            label: "Network"
                            Component.onCompleted: {
                                value = settingsWindow.targetWidget.settings.allow_network === true;
                                ready = true;
                            }
                            onValueChanged: {
                                if (!ready || settingsWindow.targetWidget.settings.allow_network === (value === true))
                                    return ;

                                settingsWindow.targetWidget.setNetworkAllowed(value === true, value ? settingsWindow.targetWidget.networkHosts(settingsWindow.targetWidget.code) : []);
                                var workbench = settingsWindow.targetWidget.workbench;
                                if (workbench)
                                    workbench.render(true);

                            }

                            // Turned on by the workbench's question too.
                            Connections {
                                target: settingsWindow.targetWidget.workbench || null
                                ignoreUnknownSignals: true
                                onStatusChanged: networkPreference.value = settingsWindow.targetWidget.settings.allow_network === true
                            }

                        }

                    }

                    SettingNote {
                        visible: settingsWindow.help
                        besidePreferences: true
                        text: qsTr("Lets this widget go online (weather, exchange rates, pictures from the Internet). Off by default: the safety check refuses code that goes online, and Yui writes widgets that do not. When a widget is refused only for going online, the workbench asks whether to allow it.")
                    }

                    // How the widgets look, for all Seedling widgets (Seedling's own settings).
                    Heading {
                        text: "Style"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true
                        spacing: 10

                        P.SelectPreference {
                            id: styleProfilePreference

                            defaultValue: 0
                            label: "Style Profile"
                            model: settingsWindow.styleNames
                            warning: settingsWindow.styleEdited ? qsTr("Unsaved changes") : ""
                            onValueChanged: {
                                if (settingsWindow.stylesReady && !settingsWindow.updatingStyles && value >= 0)
                                    settingsWindow.switchStyle(value);

                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help
                            besidePreferences: true
                            text: qsTr("How the widgets look. SAO is the built-in style; edit the style below and keep it with Save As…, then switch between your profiles here.")
                        }

                        P.TextAreaPreference {
                            id: stylePreference

                            wrapMode: Text.Wrap
                            label: "Widget Style"
                            Component.onCompleted: settingsWindow.loadStyles()
                            onValueChanged: settingsWindow.storeStyle()
                        }

                        SettingNote {
                            visible: settingsWindow.help
                            besidePreferences: true
                            text: qsTr("What the widgets the AI writes look like (colors, fonts, mood), sent with every widget, for all Seedling widgets; what is asked for comes first. Reset brings back the SAO style.")
                        }

                        // The four buttons share the settings' width, as MHCP Profile's.
                        RowLayout {
                            Layout.fillWidth: true
                            Layout.leftMargin: 16
                            Layout.rightMargin: 16
                            spacing: 8

                            Button {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 0
                                text: qsTr("Save")
                                enabled: settingsWindow.shownStyle > 0 && settingsWindow.styleEdited
                                onClicked: settingsWindow.saveStyle()
                            }

                            Button {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 0
                                text: qsTr("Save As…")
                                onClicked: styleNameDialog.ask("saveAs")
                            }

                            Button {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 0
                                text: qsTr("Rename…")
                                enabled: settingsWindow.shownStyle > 0
                                onClicked: styleNameDialog.ask("rename")
                            }

                            Button {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 0
                                text: qsTr("Delete")
                                enabled: settingsWindow.shownStyle > 0
                                onClicked: settingsWindow.deleteStyle()
                            }

                        }

                        Label {
                            id: styleStatus

                            Layout.alignment: Qt.AlignHCenter
                            visible: text !== ""
                        }

                    }

                    // The name for Save As… and Rename… of a Style Profile.
                    Dialog {
                        id: styleNameDialog

                        property string mode: "saveAs"

                        function ask(newMode) {
                            mode = newMode;
                            open();
                        }

                        parent: Overlay.overlay
                        x: (parent.width - width) / 2
                        y: (parent.height - height) / 3
                        modal: true
                        title: mode === "rename" ? qsTr("Rename Profile") : qsTr("Save Profile As")
                        standardButtons: Dialog.Ok | Dialog.Cancel
                        onAboutToShow: {
                            styleNameField.text = mode === "rename" ? settingsWindow.styleNames[settingsWindow.shownStyle] : "";
                            styleNameField.forceActiveFocus();
                            styleNameField.selectAll();
                        }
                        onAccepted: {
                            if (mode === "rename")
                                settingsWindow.renameStyle(styleNameField.text);
                            else
                                settingsWindow.saveStyleAs(styleNameField.text);
                        }

                        TextField {
                            id: styleNameField

                            implicitWidth: 280
                            placeholderText: qsTr("Profile name")
                            onAccepted: styleNameDialog.accept()
                        }

                    }

                }

                // ---------------------------------------------------------------- Link
                // As MHCP-YUI's Link tab: the server, the core (model), the connection test. Shared by
                // all Seedling widgets (Seedling's own settings, Bench.setting).
                SettingsPage {
                    Heading {
                        text: "Server"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true
                        spacing: 10

                        // With MHCP-YUI her server and key are used (nothing to set twice).
                        SettingNote {
                            visible: !settingsWindow.ownConnection
                            besidePreferences: true
                            text: qsTr("Yui's server: %1. Widgets are written through it, with the access key set in her Cardinal System.").arg(settingsWindow.yuiModels ? settingsWindow.yuiModels.server : "")
                        }

                        P.SelectPreference {
                            id: providerPreference

                            property bool ready: false

                            visible: settingsWindow.ownConnection
                            label: "Seed Server"
                            model: Api.PROVIDERS.map(function(p) {
                                return p.title;
                            })
                            Component.onCompleted: {
                                var id = Link.Bench.setting("provider", "openai");
                                value = Math.max(0, Api.PROVIDERS.map(function(p) {
                                    return p.id;
                                }).indexOf(id));
                                ready = true;
                            }
                            onValueChanged: {
                                if (!ready)
                                    return ;

                                Link.Bench.setSetting("provider", Api.PROVIDERS[value].id);
                                corePreference.refreshModels();
                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help && settingsWindow.ownConnection
                            besidePreferences: true
                            text: qsTr("The AI service that writes the widgets.")
                        }

                        P.TextFieldPreference {
                            id: endpointPreference

                            property bool ready: false

                            visible: settingsWindow.ownConnection && (settingsWindow.advanced || Api.PROVIDERS[providerPreference.value].id === "custom")
                            label: "Server Address"
                            display: P.TextFieldPreference.ExpandAll
                            hint: Api.PROVIDERS[providerPreference.value].endpoint || "https://.../v1/chat/completions"
                            Component.onCompleted: {
                                value = String(Link.Bench.setting("endpoint", ""));
                                ready = true;
                            }
                            onValueChanged: {
                                if (ready)
                                    Link.Bench.setSetting("endpoint", value.trim());

                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help && endpointPreference.visible
                            besidePreferences: true
                            text: qsTr("The API endpoint URL. Change it only when using a proxy or a self-hosted service; empty uses the server's own.")
                        }

                        P.TextFieldPreference {
                            id: keyPreference

                            property bool ready: false

                            visible: settingsWindow.ownConnection
                            label: "Access Key"
                            display: P.TextFieldPreference.ExpandAll
                            echoMode: TextInput.Password
                            hint: Api.PROVIDERS[providerPreference.value].keyOptional ? qsTr("not needed") : ""
                            Component.onCompleted: {
                                value = String(Link.Bench.setting("api_key", ""));
                                ready = true;
                            }
                            onValueChanged: {
                                if (ready)
                                    Link.Bench.setSetting("api_key", value.trim());

                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help && settingsWindow.ownConnection
                            besidePreferences: true
                            text: qsTr("The API key of this server. It stays on this computer, in Seedling's own data.")
                        }

                    }

                    // Which connection the core below belongs to: each keeps its own choice.
                    Heading {
                        text: settingsWindow.ownConnection ? "Core · Seedling's own AI" : "Core · MHCP-YUI's AI"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true
                        spacing: 10

                        P.SelectPreference {
                            id: corePreference

                            property bool ready: false
                            // Own: the server's scanned list (Scan Cores), else the built-in one. With Yui:
                            // hers, after "Same as Yui's chat" (her chat's model, the default).
                            // Set by refreshModels, not bound (a binding over all of these looped).
                            property var models: []

                            function listNow() {
                                if (settingsWindow.ownConnection) {
                                    var p = Api.PROVIDERS[providerPreference.value];
                                    return settingsWindow.scanned[p.id] || p.models;
                                }
                                return [settingsWindow.sameAsChat].concat(settingsWindow.yuiModels ? settingsWindow.yuiModels.models : []);
                            }

                            // The list again (another server, a scan, Yui there or not); the core chosen
                            // stays when it is in it.
                            function refreshModels() {
                                var next = listNow();
                                if (JSON.stringify(next) === JSON.stringify(models))
                                    return ;

                                // The list swap moves the selection by itself, maybe later: not a choice
                                // to save, until followModels has put the saved one back.
                                refreshing = true;
                                models = next;
                                Qt.callLater(followModels);
                            }

                            property bool refreshing: false

                            readonly property string key: settingsWindow.ownConnection ? "model" : "yui_model"
                            // The other connection's choice is shown at once (the list may be the same);
                            // nothing is saved under the new key before that.
                            onKeyChanged: {
                                refreshing = true;
                                Qt.callLater(followModels);
                            }

                            visible: models.length > 0
                            label: "Core Program"
                            model: models
                            // What a choice is saved as: "" for "Same as Yui's chat", else a model id from
                            // the list (never the shown text of another mode's first item).
                            function stored(index) {
                                if (!settingsWindow.ownConnection && index === 0)
                                    return "";

                                var id = String(models[index] || "");
                                return id === settingsWindow.sameAsChat ? "" : id;
                            }

                            function shown() {
                                var current = String(Link.Bench.setting(key, ""));
                                return !settingsWindow.ownConnection && current === "" ? 0 : Math.max(0, models.indexOf(current));
                            }

                            Component.onCompleted: {
                                models = listNow();
                                value = shown();
                                ready = true;
                                // A saved core not in the list (e.g. saved wrongly before) is put right.
                                Qt.callLater(followModels);
                            }
                            onValueChanged: {
                                if (ready && !refreshing && value >= 0 && value < models.length)
                                    Link.Bench.setSetting(key, stored(value));

                            }
                            // Another list (scanned, restored, another server): the core chosen stays
                            // when it is in it.

                            function followModels() {
                                if (!ready)
                                    return ;

                                var current = String(Link.Bench.setting(key, ""));
                                var at = !settingsWindow.ownConnection && current === "" ? 0 : models.indexOf(current);
                                refreshing = true;
                                value = Math.max(0, at);
                                refreshing = false;
                                // A saved core missing from the list is kept (the list may be another
                                // server's for a moment, or not scanned yet): only shown as the first.
                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help && corePreference.visible
                            besidePreferences: true
                            text: qsTr("The AI model that writes the widgets. MHCP-YUI's AI and Seedling's own AI each keep their own choice; this is the one used now.")
                        }

                        RowLayout {
                            visible: settingsWindow.advanced
                            spacing: 12
                            Layout.alignment: Qt.AlignHCenter

                            Button {
                                text: "Scan Cores"
                                enabled: !settingsWindow.scanning
                                onClicked: settingsWindow.scanCores()
                            }

                            Button {
                                text: "Restore Registry"
                                visible: settingsWindow.ownConnection ? !!settingsWindow.scanned[Api.PROVIDERS[providerPreference.value].id] : !!(settingsWindow.yuiModels && settingsWindow.yuiModels.scanned)
                                onClicked: settingsWindow.restoreRegistry()
                            }

                        }

                        // What Scan Cores found (or why it failed), under the buttons.
                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            visible: settingsWindow.advanced && text !== ""
                            text: settingsWindow.scanStatus
                            elide: Text.ElideRight
                        }

                        SettingNote {
                            visible: settingsWindow.advanced && settingsWindow.help
                            besidePreferences: true
                            text: qsTr("Scan Cores asks the server for its current model list; Restore Registry goes back to the built-in list.")
                        }

                        P.TextFieldPreference {
                            id: customModelPreference

                            property bool ready: false
                            // Each connection keeps its own: Seedling's server, or MHCP-YUI's.
                            readonly property string key: settingsWindow.ownConnection ? "custom_model" : "yui_custom_model"

                            function load() {
                                ready = false;
                                value = String(Link.Bench.setting(key, ""));
                                ready = true;
                            }

                            visible: settingsWindow.advanced || corePreference.models.length === 0
                            label: "Manual Core ID"
                            display: P.TextFieldPreference.ExpandAll
                            hint: qsTr("model id, e.g. gpt-6-sol")
                            Component.onCompleted: load()
                            onKeyChanged: load()
                            onValueChanged: {
                                if (ready)
                                    Link.Bench.setSetting(key, value.trim());

                            }
                        }

                        SettingNote {
                            visible: settingsWindow.help && customModelPreference.visible
                            besidePreferences: true
                            text: qsTr("When filled in, this model id is used instead of the Core Program selected above.")
                        }

                    }

                    Heading {
                        text: "Connection Test"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true
                        spacing: 10

                        RowLayout {
                            spacing: 20
                            Layout.alignment: Qt.AlignHCenter

                            Button {
                                text: "Link Start!"
                                enabled: !settingsWindow.testing
                                onClicked: settingsWindow.testConnection()
                            }

                            Button {
                                text: "Clear Log"
                                onClicked: settingsWindow.testResult = ""
                            }

                        }

                        P.TextAreaPreference {
                            label: "Connection Log"
                            readOnly: true
                            hint: qsTr("Press Link Start! to test the connection.")
                            wrapMode: Text.Wrap
                            value: settingsWindow.testResult
                            Layout.fillWidth: true
                        }

                    }

                }


                // ---------------------------------------------------------------- Test
                SettingsPage {
                    SettingNote {
                        visible: settingsWindow.help
                        besidePreferences: true
                        text: qsTr("Test tries the workbench without the AI: nothing here makes a request. Each button opens the workbench (or uses the open one).")
                    }

                    // Temporary: Seedling as if MHCP-YUI were not installed (its own AI, the workbench's
                    // request field, no @yui data). Not saved: back after a restart.
                    Heading {
                        text: "Standalone"
                    }

                    P.PreferenceGroup {
                        Layout.fillWidth: true

                        P.SwitchPreference {
                            label: "Pretend No Yui"
                            Component.onCompleted: value = Link.Bench.hideYui
                            onValueChanged: Link.Bench.hideYui = value === true
                        }

                    }

                    // Link: what Seedling gets of MHCP-YUI (section 12 of "Seedling Development Plan.md"),
                    // shown below; Send to Yui runs her whole fixing flow with a made-up reply.
                    Heading {
                        text: "Link"
                    }

                    SettingNote {
                        visible: settingsWindow.help
                        besidePreferences: true
                        text: qsTr("What Seedling gets of MHCP-YUI. Link Status: whether she is there, the Link version, which AI writes. Yui's Data: what @yui reads now. Send to Yui: she fixes this widget in her chat with a made-up reply (no request).")
                    }

                    CenteredFlow {
                        Button {
                            text: "Link Status"
                            onClicked: settingsWindow.linkStatus()
                        }

                        Button {
                            text: "Yui's Data"
                            onClicked: settingsWindow.yuiData()
                        }

                        Button {
                            text: "Send to Yui"
                            enabled: !!Link.Bench.yui && Link.Bench.yui.supportsSeedlingTestOptions === true
                            onClicked: settingsWindow.sendToYuiFake()
                        }

                        // As never answered: the disclaimer shows when a Seedling widget is placed next
                        // (or before the next widget is written).
                        Button {
                            text: "Reset Disclaimer"
                            onClicked: {
                                Link.Bench.setSetting("disclaimer", "");
                                settingsWindow.testResult = "The disclaimer shows when a Seedling widget is placed next, or before the next widget is written.";
                            }
                        }

                    }

                    Label {
                        Layout.fillWidth: true
                        visible: settingsWindow.testResult !== ""
                        text: settingsWindow.testResult
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        font.family: "Consolas"
                        font.pixelSize: 12
                    }

                    Repeater {
                        model: [{
                            "title": "Render",
                            "note": qsTr("Code put in the editor and rendered: a widget, a compile error (red marks, RENDER FAILED), refused by the safety check, one that needs to go online (Network is turned off first; the question comes as for code Yui brings, and on Save when typed in), and one larger than the preview (Fit, − / +)."),
                            "tests": [["Widget", "widget"], ["Compile Error", "broken"], ["Safety Check", "unsafe"], ["Needs Network", "network"], ["Large Widget", "large"]]
                        }, {
                            "title": "Writing",
                            "note": qsTr("The whole writing flow with made-up replies (no request): progress, edits, a fix after an error, the network question, Yui's data. Edit changes a color of the code there (Write first)."),
                            "tests": [["Write", "fake:write"], ["Edit", "fake:edit"], ["Fix", "fake:fix"], ["Network", "fake:network"], ["Mood Calendar", "fake:moods"]]
                        }, {
                            "title": "Settings & Keep",
                            "note": qsTr("A todo list with its own settings and memory (@name, @setting, @keep): save it with ○, then right-click the widget: Settings... and the Show Done switch. Add a few todos (Enter), restart SAO Utils: they are still there. The preview does not keep them."),
                            "tests": [["Todo Widget", "props"]]
                        }]

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 6

                            Heading {
                                text: modelData.title
                            }

                            SettingNote {
                                visible: settingsWindow.help
                                besidePreferences: true
                                text: modelData.note
                            }

                            CenteredFlow {
                                Repeater {
                                    model: modelData.tests

                                    Button {
                                        text: modelData[0]
                                        onClicked: settingsWindow.run(modelData[1])
                                    }

                                }

                            }

                        }

                    }

                }

            }

        }

        // As MHCP-YUI's SettingsTitleBar: Advanced, Help, Reset.
        header: TitleBar {
            id: titleBar

            Style.primary: settingsWindow.Style.dialogColor
            text: "Seedling Settings"

            Button {
                text: "Advanced"
                flat: true
                checkable: true
                checked: settingsWindow.advanced
                onToggled: settingsWindow.targetWidget.settings.show_advanced = checked
                DialogButtonBox.buttonRole: DialogButtonBox.ActionRole
            }

            Button {
                text: "Help"
                flat: true
                checkable: true
                checked: settingsWindow.help
                onToggled: settingsWindow.targetWidget.settings.show_help = checked
                DialogButtonBox.buttonRole: DialogButtonBox.ActionRole
            }

            Button {
                text: "Reset"
                flat: true
                onClicked: settingsWindow.confirmReset()
                DialogButtonBox.buttonRole: DialogButtonBox.ActionRole
            }

        }

    }

    function linkStatus() {
        var yui = Link.Bench.yui;
        var lines = ["Link version: " + Link.Bench.linkVersion];
        if (!yui) {
            lines.push(Link.Bench.hideYui ? "MHCP-YUI: hidden (Pretend No Yui)" : "MHCP-YUI: not running (or another Link version)");
        } else {
            var c = yui.connection();
            lines.push("MHCP-YUI: attached, her Link version " + yui.linkVersion);
            lines.push("Her AI: " + (c.ready ? c.title + " · " + c.model : "not set up"));
            lines.push("Her data: " + Object.keys(yui.dataKeys()).length + " names");
        }
        var own = Link.Bench.ownSetup();
        lines.push("Own AI: " + (own ? own.title + " · " + own.model : "not set up"));
        lines.push("Writing uses: " + (Link.Bench.connectionKind() === "yui" ? "MHCP-YUI's AI" : "Seedling's own AI") + (Link.Bench.cannotWrite() ? " (" + Link.Bench.cannotWrite() + ")" : ""));
        // The model widgets are written with: with her, Seedling's own choice for her server
        // (yui_custom_model / yui_model, "" = her chat's); alone, its own (custom_model / model).
        lines.push("Writing model: " + (Link.Bench.connectionKind() === "yui" ? (Link.Bench.writingModel() || "same as her chat (" + (yui ? yui.connection().model : "") + ")") : Api.modelOf(Link.Bench.ownConfig())));
        lines.push("Saved: with Yui " + JSON.stringify(Link.Bench.setting("yui_model", "")) + " / " + JSON.stringify(Link.Bench.setting("yui_custom_model", "")) + ", alone " + JSON.stringify(Link.Bench.setting("model", "")) + " / " + JSON.stringify(Link.Bench.setting("custom_model", "")));
        testResult = lines.join("\n");
        console.log("Seedling test: " + lines.join(" | "));
    }

    function yuiData() {
        var yui = Link.Bench.yui;
        if (!yui) {
            testResult = "No MHCP-YUI: @yui values stay the code's defaults.";
            return ;
        }
        var keys = yui.dataKeys();
        testResult = Object.keys(keys).map(function(key) {
            var found = yui.value(key);
            var shown = found ? JSON.stringify(found.current) : "null (off or none)";
            return key + " (" + keys[key].type + "): " + (shown.length > 60 ? shown.slice(0, 57) + "..." : shown);
        }).join("\n");
    }

    // Send to Yui with a made-up reply: her chat opens and she fixes this widget (no request).
    function sendToYuiFake() {
        var yui = Link.Bench.yui;
        if (!yui || yui.supportsSeedlingTestOptions !== true)
            return ;

        // Busy: she would send it as a chat message, which makes a real request.
        if (Link.Bench.job) {
            testResult = "A widget is being written; try again when it is done.";
            return ;
        }
        yui.fixWidget("Line 3, column 5: (test) a made-up problem", {
            "targetWidget": targetWidget,
            "fakeReplies": Fakes.replies("write", "")
        });
        testResult = "Sent: watch MHCP-YUI's chat (the fix runs with a made-up reply).";
    }

    // Test, Writing: Bench.write with replies from fakes.js (no request), in this widget's workbench.
    function writeFake(kind) {
        if (Link.Bench.job)
            return;

        var replies = Fakes.replies(kind, Link.Bench.currentCode(targetWidget));
        if (replies.length === 0) {
            console.log("Seedling test: no code with a color to change; Write first");
            return ;
        }
        if (kind === "network")
            targetWidget.setNetworkAllowed(false);

        Link.Bench.write("(test) " + kind, null, function(result, message) {
            console.log("Seedling test: " + kind + " - " + result + ", " + message);
        }, {
            "local": true,
            "targetWidget": targetWidget,
            "fakeReplies": replies
        });
    }

    function run(tag) {
        if (tag.indexOf("fake:") === 0)
            return writeFake(tag.slice(5));

        if (tag === "widget")
            load(sampleCode);
        else if (tag === "broken")
            load(brokenCode);
        else if (tag === "unsafe")
            load(unsafeCode);
        else if (tag === "large")
            load(largeCode);
        else if (tag === "props")
            load(propsCode);
        else if (tag === "network") {
            // Network off, so the question comes (as for code Yui brings).
            targetWidget.setNetworkAllowed(false);
            load(networkCode);
        }
    }
}
