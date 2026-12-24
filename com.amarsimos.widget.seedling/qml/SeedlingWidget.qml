import NERvGear 1.0 as NVG
import NERvGear.Templates 1.0 as T
import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Shapes 1.12
import "safety.js" as Safety
import "link" 1.0 as Link
import "sandbox.js" as Sandbox
import "props.js" as Props

// A Seedling widget: shows the QML kept in its settings (code), after the safety check. Its menu opens
// the workbench, where the code is written, previewed, tried on the desktop and saved back here.
T.Widget {
    id: widget

    // The name in SAO Utils' own right-click menu and settings (blank without it): the code's @name.
    title: declared.name || "Seedling"

    // The saved code's @name / @setting / @keep (props.js).
    readonly property var declared: Props.parse(code, Link.Bench.yuiKeys())
    // The declarations of what is shown now (the code being saved may not be settings.code yet).
    property var shownDecl: Props.parse("")
    // The kept values as last saved (JSON), to see whether they changed.
    property string keptJson: ""

    property Component workbenchComponent: Qt.createComponent("Workbench.qml")
    property var workbench: null
    // The object made from the code, or null.
    property var created: null
    // Why the code is not shown ("" when it is).
    property string problem: ""
    property bool renderPaused: false
    property string keepWarning: ""
    property string keepWarningKind: ""
    // Kept as the widget's own settings: code, draft, versions and per-host network grants.
    readonly property string code: settings.code || ""

    function networkHosts(source) {
        return Safety.networkHosts(source);
    }

    Connections {
        target: Link.Bench
        onYuiRevisionChanged: widget.show(widget.code)
    }

    function networkHostsFor(source) {
        var hosts = settings.allow_network_hosts;
        if (!Array.isArray(hosts)) {
            hosts = [];
            if (settings.allow_network === true) {
                hosts = Safety.networkHosts(source);
                settings.allow_network_hosts = hosts;
            }
        }
        return hosts;
    }

    function networkAllowedFor(source, decl) {
        return Props.networkAllowed(decl, settings.allow_network === true, Safety.networkHosts(source), networkHostsFor(source));
    }

    // The allowed hosts that the saved code goes to.
    function networkHostsInUse() {
        var granted = settings.allow_network === true ? networkHostsFor(code) : [];
        return Safety.networkHosts(code).filter(function(host) {
            return granted.indexOf(host) !== -1;
        });
    }

    function missingNetworkHosts(source) {
        var granted = networkHostsFor(source);
        return Safety.networkHosts(source).filter(function(host) {
            return granted.indexOf(host) === -1;
        });
    }

    function setNetworkAllowed(allowed, hosts) {
        var revoked = settings.allow_network === true && !allowed;
        settings.allow_network_hosts = allowed ? (hosts || []) : [];
        settings.allow_network = allowed === true;
        // Off: a widget that goes online stops at once. On: the one refused for it comes back.
        if (revoked || (allowed && problem))
            show(code);
    }

    // A render that never finished (SAO Utils froze in it) leaves settings.render_incomplete behind, and
    // the widget opens paused. Within a session the mark stands until the event loop runs again, so
    // another render before that is no leftover (Save renders the preview, then the widget).
    property var renderMark: ({
        "open": false
    })

    function renderLeftOver() {
        return settings.render_incomplete === true && !renderMark.open;
    }

    function markRender() {
        var kept = settings;
        var mark = renderMark;
        mark.open = true;
        kept.render_incomplete = true;
        Qt.callLater(function() {
            kept.render_incomplete = false;
            mark.open = false;
        });
    }

    // Renders code into this widget; returns "" or what went wrong.
    function show(source) {
        clearShown();
        problem = "";
        renderPaused = false;
        if (renderLeftOver()) {
            renderPaused = true;
            problem = qsTr("The last widget render did not finish; it is paused.");
            return problem;
        }
        if (!source)
            return "";

        // A widget reading Yui's data (@yui) may not go online, Network or not.
        var decl = Props.parse(source, Link.Bench.yuiKeys());
        var problems = Props.guard(Safety.check(source, networkAllowedFor(source, decl)), decl);
        if (problems.length > 0) {
            problem = Safety.describe(problems);
            return problem;
        }
        try {
            markRender();
            // In the sandbox (sandbox.js): the code cannot see this file's names (S1, P1).
            var made = Sandbox.create(source, content, Qt.resolvedUrl("Sandbox.qml"), "Seedling");
            if (made.error)
                throw new Error(made.error);

            created = made.item;
            sandboxShown = made.sandbox;
            giveValues(source);
        } catch (e) {
            problem = (e.qmlErrors || []).map(function(error) {
                return "Line " + error.lineNumber + ", column " + error.columnNumber + ": " + error.message;
            }).join("\n") || String(e);
        }
        return problem;
    }

    function retryRender() {
        settings.render_incomplete = false;
        renderPaused = false;
        show(code);
    }

    // The sandbox of what is shown (it goes with it).
    property var sandboxShown: null

    // The settings and kept values given to what was just created (code: its source). Values whose
    // declaration is gone or changed type are dropped.
    function giveValues(source) {
        var decl = Props.parse(source, Link.Bench.yuiKeys());
        var oldKept = settings.prop_keep || {};
        var warning = Props.keepWarning(null, decl.keeps, oldKept);
        // Another widget saved in its place: what the last one kept goes with it, nothing to report.
        if (warning === "changed" && (!decl.name || decl.name !== shownDecl.name))
            warning = "";

        keepWarningKind = warning;
        if (warning === "changed")
            keepWarning = qsTr("Some saved @keep data could not be restored because its declaration changed or was renamed.");
        else if (warning === "text")
            keepWarning = qsTr("A saved @keep value exceeds the %1 character limit and was not truncated.").arg(Props.MAX_TEXT);
        else if (warning === "size")
            keepWarning = qsTr("Saved @keep data exceeds the %1 byte limit and could not be saved.").arg(Props.MAX_KEEP_BYTES);
        else
            keepWarning = "";
        shownDecl = decl;
        var given = Props.carry(settings.prop_settings, decl.settings);
        settings.prop_settings = given;
        Props.apply(created, decl.settings, given);
        var kept = Props.carry(settings.prop_keep, decl.keeps);
        settings.prop_keep = kept;
        Props.apply(created, decl.keeps, kept);
        keptJson = JSON.stringify(kept);
        Props.feed(created, decl.yuis, Link.Bench.yui, false);
    }

    // Yui's values (@yui): the timers every second, the rest every 10 s.
    property int yuiTicks: 0

    Timer {
        interval: 1000
        repeat: true
        running: !!widget.created && widget.shownDecl.yuis.length > 0
        onTriggered: {
            widget.yuiTicks = (widget.yuiTicks + 1) % 10;
            Props.feed(widget.created, widget.shownDecl.yuis, Link.Bench.yui, widget.yuiTicks !== 0);
        }
    }

    // Kept values saved when they changed (every 2 s, and before what is shown goes).
    function saveKept() {
        if (!created || shownDecl.keeps.length === 0)
            return ;

        var snap = Props.snapshot(created, shownDecl.keeps);
        if (snap === null) {
            var warning = Props.keepWarning(created, shownDecl.keeps, settings.prop_keep);
            keepWarningKind = warning;
            keepWarning = warning === "text"
                ? qsTr("A saved @keep value exceeds the %1 character limit and was not truncated.").arg(Props.MAX_TEXT)
                : qsTr("Saved @keep data exceeds the %1 byte limit and could not be saved.").arg(Props.MAX_KEEP_BYTES);
            if (keptTooLarge === false)
                console.log("Seedling: kept values are larger than " + Props.MAX_KEEP_BYTES + " bytes, not saved");

            keptTooLarge = true;
            return ;
        }
        if (keptTooLarge) {
            keepWarning = "";
            keepWarningKind = "";
        }
        keptTooLarge = false;
        var json = JSON.stringify(snap);
        if (json !== keptJson) {
            keptJson = json;
            settings.prop_keep = snap;
        }
    }

    property bool keptTooLarge: false

    Timer {
        interval: 2000
        repeat: true
        running: !!widget.created && widget.shownDecl.keeps.length > 0
        onTriggered: widget.saveKept()
    }

    // A setting changed (the Settings window, the menu): saved, given to the widget and the preview.
    function setSetting(name, value) {
        var decl = shownDecl.settings.filter(function(d) {
            return d.name === name;
        })[0];
        if (!decl)
            return ;

        var fit = Props.coerce(decl, value);
        if (!fit.ok)
            return ;

        var all = JSON.parse(JSON.stringify(settings.prop_settings || {}));
        all[name] = {
            "t": decl.type,
            "v": fit.value
        };
        settings.prop_settings = all;
        if (created)
            created[name] = fit.value;

        if (workbench && workbench.applySettings)
            workbench.applySettings();

    }

    // The current value of a setting (the widget's, else the stored one).
    function settingValue(name) {
        if (created && created[name] !== undefined)
            return created[name];

        var stored = settings.prop_settings || {};
        return stored[name] ? stored[name].v : undefined;
    }

    // Reset (Settings window): the code's own defaults again.
    function resetSettings() {
        settings.prop_settings = {};
        show(code);
        if (workbench && workbench.applySettings)
            workbench.applySettings();

    }

    // Clear Kept Data (Settings window): what the widget remembered goes; it starts from its defaults.
    function clearKept() {
        shownDecl = Props.parse("");
        settings.prop_keep = {};
        keptJson = "";
        show(code);
    }

    // What is shown goes, with its sandbox (its kept values saved first). The widget is destroyed before
    // its sandbox: destroying only the sandbox (Qt 5) took the widget off it first, and its
    // "parent.left"-style bindings ran once more on an undefined parent (TypeError warnings).
    function clearShown() {
        saveKept();
        if (created)
            created.destroy();
        if (sandboxShown)
            sandboxShown.destroy();
        created = null;
        sandboxShown = null;
    }

    // Saved from the workbench: an SAO orange ring flashes around the widget, so it is clear which
    // widget it went to.
    function flashSaved() {
        savedFlash.restart();
    }

    // Saves code as this widget's content (from the workbench), the frame taking its size.
    // Refused or not compiling: not saved, and the widget shows its own code again.
    function apply(source) {
        var problem = show(source);
        if (problem) {
            show(settings.code || "");
            return problem;
        }
        settings.code = source;
        if (created)
            fitFrame(Math.ceil(created.width), Math.ceil(created.height));

        return "";
    }

    // How SAO Utils treats a widget's implicit size (as in MHCP-YUI's applyFrameSize): for a resizable
    // widget it is only the minimum, so the frame keeps its old size and the new content was cut off
    // until the frame was resized by hand. So: the implicit size, resizing off for a moment so the
    // frame takes it, then resizing back on. The content's size stays the minimum, so the frame
    // cannot be made smaller than the widget (larger is fine).
    property bool applyingFrameSize: false

    function fitFrame(w, h) {
        width = Math.max(20, w);
        height = Math.max(20, h);
        applyingFrameSize = true;
        frameTimer.restart();
    }

    Timer {
        id: frameTimer

        interval: 200
        onTriggered: {
            widget.applyingFrameSize = false;
        }
    }

    // Seedling Settings (its Test page), one at a time.
    property Component settingsComponent: Qt.createComponent("SeedlingSettings.qml")
    property var settingsWindow: null

    function openSettings() {
        if (settingsWindow) {
            settingsWindow.requestActivate();
            return ;
        }
        settingsWindow = settingsComponent.createObject(widget, {
            "targetWidget": widget
        });
        if (!settingsWindow) {
            console.log("Seedling: cannot open the settings:", settingsComponent.errorString());
            return ;
        }
        settingsWindow.closing.connect(function() {
            settingsWindow = null;
        });
    }

    // Opens the workbench (or brings it forward) and returns it.
    function openWorkbench() {
        // Yui writes for the widget whose workbench was opened last.
        Link.Bench.used(widget);
        if (workbench) {
            workbench.requestActivate();
            return workbench;
        }
        workbench = workbenchComponent.createObject(widget, {
            "targetWidget": widget
        });
        if (!workbench) {
            console.log("Seedling: cannot open the workbench:", workbenchComponent.errorString());
            return null;
        }
        workbench.dismissed.connect(function() {
            workbench = null;
        });
        return workbench;
    }

    resizable: !applyingFrameSize
    // The frame's minimum: the widget's own size (the frame takes it when saved, fitFrame), else the
    // empty card's.
    implicitWidth: created ? Math.max(20, Math.ceil(created.width)) : (renderPaused ? 250 : (code ? 20 : 250))
    implicitHeight: created ? Math.max(20, Math.ceil(created.height)) : (renderPaused ? 104 : (code ? 20 : 72))
    Component.onCompleted: {
        show(code);
        Link.Bench.register(widget);
    }
    Component.onDestruction: {
        saveKept();
        Link.Bench.unregister(widget);
    }

    Item {
        id: content

        anchors.fill: parent
    }

    // While its data is too large to be saved. What a changed declaration lost is said once, in the
    // workbench (Problems).
    Rectangle {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.top: parent.top
        z: 20
        height: visible ? 24 : 0
        visible: !!widget.created && widget.keepWarning !== "" && widget.keepWarningKind !== "changed"
        color: "#FFFFD9A6"

        Text {
            anchors.fill: parent
            anchors.leftMargin: 5
            anchors.rightMargin: 5
            verticalAlignment: Text.AlignVCenter
            text: widget.keepWarning
            font.family: /[　-鿿＀-￯]/.test(text) ? Qt.application.font.family : "SAO UI"
            font.pixelSize: 11
            elide: Text.ElideRight
        }
    }

    // Inside the widget's bounds (drawn outside them it was cut off, so nothing showed): a soft glow
    // seeping in from the edge (ten 1 px rings, fainter inward, instead of a hard line), over a faint
    // orange on the whole widget.
    Item {
        id: savedRing

        anchors.fill: parent
        z: 10
        opacity: 0

        Rectangle {
            anchors.fill: parent
            radius: 4
            color: "#1FF1AA03"
        }

        // Two white rings outside, then the orange fading inward: on an orange widget the white shows,
        // on a light one the orange does.
        Repeater {
            model: 10

            Rectangle {
                anchors.fill: parent
                anchors.margins: index
                radius: Math.max(0, 6 - index / 2)
                color: "transparent"
                border.width: 1
                border.color: index < 2 ? Qt.rgba(1, 1, 1, index === 0 ? 0.95 : 0.7) : Qt.rgba(0.945, 0.667, 0.012, 0.85 * Math.pow(1 - (index - 2) / 8, 2))
            }

        }

        // A slanted band of white light sweeping across once: seen by its movement whatever the
        // widget's colors (as the light across Yui's crystal).
        Item {
            anchors.fill: parent
            clip: true

            Rectangle {
                id: sweepBand

                x: -width
                y: -parent.height * 0.25
                width: Math.max(24, parent.width * 0.18)
                height: parent.height * 1.5
                rotation: 20

                gradient: Gradient {
                    orientation: Gradient.Horizontal

                    GradientStop {
                        position: 0
                        color: "#00FFFFFF"
                    }

                    GradientStop {
                        position: 0.5
                        color: "#B3FFFFFF"
                    }

                    GradientStop {
                        position: 1
                        color: "#00FFFFFF"
                    }

                }

            }

        }

        SequentialAnimation {
            id: savedFlash

            NumberAnimation {
                target: savedRing
                property: "opacity"
                from: 0
                to: 1
                duration: 150
            }

            // The light sweeps across while the glow holds.
            NumberAnimation {
                target: sweepBand
                property: "x"
                from: -sweepBand.width * 1.5
                to: widget.width + sweepBand.width * 0.5
                duration: 550
                easing.type: Easing.InOutQuad
            }

            NumberAnimation {
                target: savedRing
                property: "opacity"
                to: 0
                duration: 900
                easing.type: Easing.InQuad
            }

        }

    }

    // Nothing to show yet, or the code does not run: a card like the anime's menu items, a round icon
    // (a seedling, in an SAO orange ring; red when the code does not run) and a slanted name plate.
    Item {
        id: card

        readonly property bool failed: !!widget.problem
        readonly property color accent: failed ? "#C82864" : "#F1AA03"

        anchors.fill: parent
        visible: !widget.created

        // The name plate, slanted at its right end, behind the icon.
        Shape {
            id: plate

            anchors.verticalCenter: parent.verticalCenter
            x: icon.width / 2
            width: parent.width - x - 4
            height: widget.renderPaused ? 78 : 46
            layer.enabled: true
            layer.samples: 4

            ShapePath {
                strokeColor: "transparent"
                fillGradient: LinearGradient {
                    x1: 0
                    y1: 0
                    x2: 0
                    y2: plate.height

                    GradientStop {
                        position: 0
                        color: "#FAFAFA"
                    }

                    GradientStop {
                        position: 1
                        color: "#E9E9E9"
                    }

                }

                startX: 0
                startY: 0

                PathLine {
                    x: plate.width
                    y: 0
                }

                PathLine {
                    x: plate.width - 12
                    y: plate.height
                }

                PathLine {
                    x: 0
                    y: plate.height
                }

            }

        }

        Column {
            anchors.verticalCenter: plate.verticalCenter
            x: icon.width + 10
            width: plate.x + plate.width - x - 16
            spacing: 1

            Text {
                width: parent.width
                text: card.failed ? "ERROR" : "SEEDLING"
                font.family: "SAO UI"
                font.pixelSize: 18
                font.letterSpacing: 2
                color: card.failed ? card.accent : "#555555"
                elide: Text.ElideRight
            }

            // One line: the first problem (all of them are in the workbench's Problems).
            Text {
                width: parent.width
                text: card.failed ? widget.problem.split("\n")[0] : qsTr("Right-click: Workbench")
                font.family: /[　-鿿＀-￯]/.test(text) ? Qt.application.font.family : "SAO UI"
                font.pixelSize: 11
                color: card.failed ? card.accent : "#8A8A8A"
                elide: Text.ElideRight
                maximumLineCount: 1
            }

            Button {
                visible: widget.renderPaused
                text: qsTr("Try again")
                font.family: "SAO UI"
                font.pixelSize: 11
                onClicked: widget.retryRender()
            }

        }

        // The round icon: white with an orange (red) inner ring, a seedling inside.
        Rectangle {
            id: icon

            anchors.verticalCenter: parent.verticalCenter
            x: 4
            width: 58
            height: 58
            radius: width / 2
            color: "#FFFFFF"

            Rectangle {
                anchors.fill: parent
                anchors.margins: 3
                radius: width / 2
                color: "#F7F7F7"
                border.color: card.accent
                border.width: 2
            }

            Shape {
                anchors.centerIn: parent
                width: 30
                height: 30
                layer.enabled: true
                layer.samples: 4

                // The stem.
                ShapePath {
                    strokeColor: card.accent
                    strokeWidth: 2.4
                    capStyle: ShapePath.RoundCap
                    fillColor: "transparent"
                    startX: 15
                    startY: 27

                    PathLine {
                        x: 15
                        y: 14
                    }

                }

                // The left leaf.
                ShapePath {
                    strokeColor: "transparent"
                    fillColor: card.accent
                    startX: 15
                    startY: 15

                    PathCubic {
                        x: 6
                        y: 7
                        control1X: 15
                        control1Y: 10
                        control2X: 11
                        control2Y: 7
                    }

                    PathCubic {
                        x: 15
                        y: 15
                        control1X: 6
                        control1Y: 12
                        control2X: 10
                        control2Y: 15
                    }

                }

                // The right leaf, lighter.
                ShapePath {
                    strokeColor: "transparent"
                    fillColor: card.failed ? "#E06890" : "#F7C24A"
                    startX: 15
                    startY: 12

                    PathCubic {
                        x: 23
                        y: 5
                        control1X: 15
                        control1Y: 8
                        control2X: 18
                        control2Y: 5
                    }

                    PathCubic {
                        x: 15
                        y: 12
                        control1X: 23
                        control1Y: 9
                        control2X: 20
                        control2Y: 12
                    }

                }

            }

        }

    }

    // The widget's own settings (its @setting declarations), one window at a time.
    property Component widgetSettingsComponent: Qt.createComponent("WidgetSettings.qml")
    property var widgetSettingsWindow: null

    function openWidgetSettings() {
        if (widgetSettingsWindow) {
            widgetSettingsWindow.requestActivate();
            return ;
        }
        widgetSettingsWindow = widgetSettingsComponent.createObject(widget, {
            "targetWidget": widget
        });
        if (!widgetSettingsWindow) {
            console.log("Seedling: cannot open the widget's settings:", widgetSettingsComponent.errorString());
            return ;
        }
        widgetSettingsWindow.closing.connect(function() {
            widgetSettingsWindow = null;
        });
    }

    // Switches listed in the menu as well, when there are at most this many.
    readonly property int menuSwitches: 3
    readonly property var switchSettings: shownDecl.settings.filter(function(d) {
        return d.type === "bool";
    })

    menu: Menu {
        id: widgetMenu

        // The widget's own settings first, when it has some.
        MenuItem {
            visible: widget.shownDecl.settings.length > 0
            height: visible ? implicitHeight : 0
            text: "Settings..."
            onTriggered: widget.openWidgetSettings()
        }

        // Its switches (up to menuSwitches), checked as they are.
        Instantiator {
            model: widget.switchSettings.length <= widget.menuSwitches ? widget.switchSettings : []
            onObjectAdded: widgetMenu.insertItem(index + 1, object)
            onObjectRemoved: widgetMenu.removeItem(object)

            MenuItem {
                checkable: true
                checked: (widget.created, widget.settingValue(modelData.name) === true)
                text: modelData.label
                onTriggered: widget.setSetting(modelData.name, checked)
            }

        }

        MenuSeparator {
            visible: widget.shownDecl.settings.length > 0
            height: visible ? implicitHeight : 0
        }

        Action {
            text: "Workbench..."
            onTriggered: widget.openWorkbench()
        }

        Action {
            text: "Seedling Settings..."
            onTriggered: widget.openSettings()
        }

    }

}
