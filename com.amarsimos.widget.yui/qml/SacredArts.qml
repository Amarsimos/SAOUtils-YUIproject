import NERvGear 1.0 as NVG
import QtQuick 2.12
import QtGraphicalEffects 1.0
import "sacredarts.js" as Engine
import "yui.js" as Yui

// The effects of the System Call easter egg (the elements, Discharge, Burst Element, Enhance Armament,
// Release Recollection, Transfer Durability) and the two sword skills (Starburst Stream, Mother's
// Rosario), over Yui's expanded view. The drawing is sacredarts.js on a 420 x 520 stage (Yui in its
// middle), scaled to the view's height and set in its middle; the boss of Starburst Stream (The Gleam Eyes),
// the dimming and the flash are items here. It paints only while an effect plays.
// Yui herself is told through yuiHidden, aura (her golden glow) and yuiShake (px), bound by main-stand.
// Every effect plays in the middle of the view: for a Sacred Art Yui teleports there first (scattering
// into light, appearing in a burst) and back home once nothing plays any more; for a sword skill she is
// hidden anyway.
// Inspect Entire Command List opens Stacia's window (the translucent violet system window) with every
// easter egg (Yui.COMMAND_LIST); a click elsewhere, or 5 s without the mouse on it, closes it.
Item {
    id: arts

    // Yui's own place in the view (her middle, horizontally): where she teleports from and back to.
    property real centreX: width / 2
    readonly property real k: height / Engine.H
    // Where the stage starts in the view (without the shake); the canvas, the dimming and the flash cover
    // the whole view, so nothing reaching past the stage is cut off.
    readonly property real baseX: width / 2 - Engine.W * k / 2
    // Yui moved to the middle for a Sacred Art (px to add to her place) and how much of her shows while
    // she teleports (0 … 1); main-stand binds both. Her home is centreX.
    property real yuiShift: 0
    property real yuiTeleport: 1
    property var queued: null
    property bool teleToCentre: true
    property bool yuiHidden: false
    property real aura: 0
    property real yuiShake: 0
    property real stageShake: 0
    property real zoom: 1
    property real flash: 0
    property real dim: 0
    property real bossShow: 0
    property real bossFlinch: 0
    property real bossWhite: 0

    // kind: element (arg: luminous, thermal, cryogenic, aerial, aqueous, metallic, umbra), discharge, burst,
    // enhance, release, transfer, starburst, rosario, inspect (the window).
    function play(kind, arg) {
        if (kind === "inspect") {
            stacia.open = true;
            staciaTimer.restart();
            return ;
        }
        var sword = kind === "starburst" || kind === "rosario";
        if (sword || (yuiShift !== 0 && !teleport.running)) {
            start(kind, arg);
            return ;
        }
        queued = [kind, arg];
        if (!teleport.running)
            hop(true);
    }

    function start(kind, arg) {
        Engine.play(kind, arg);
        sync();
        ticker.start();
    }

    // Yui's place in stage units: home (her own place) or the middle.
    function yuiStage(centre) {
        return centre ? Engine.W / 2 : (centreX - baseX) / k;
    }

    function hop(toCentre) {
        teleToCentre = toCentre;
        teleport.restart();
    }

    // Halfway through the teleport: gone from one place, appearing at the other.
    function moveYui() {
        Engine.sparkle(yuiStage(!teleToCentre), Engine.cy, true);
        yuiShift = teleToCentre ? width / 2 - centreX : 0;
        Engine.sparkle(yuiStage(teleToCentre), Engine.cy, false);
        ticker.start();
    }

    function arrived() {
        if (teleToCentre && queued) {
            var q = queued;
            queued = null;
            start(q[0], q[1]);
        }
    }

    SequentialAnimation {
        id: teleport

        NumberAnimation {
            target: arts
            property: "yuiTeleport"
            to: 0
            duration: 180
            easing.type: Easing.InQuad
        }

        ScriptAction {
            script: arts.moveYui()
        }

        PauseAnimation {
            duration: 180
        }

        NumberAnimation {
            target: arts
            property: "yuiTeleport"
            to: 1
            duration: 240
            easing.type: Easing.OutBack
        }

        ScriptAction {
            script: arts.arrived()
        }

    }

    // The state the engine left after a frame, onto the items.
    function sync() {
        var s = Engine.state;
        yuiHidden = s.yuiHidden;
        aura = s.aura;
        yuiShake = s.yuiShake;
        stageShake = s.stageShake;
        zoom = s.zoom;
        flash = s.flash;
        dim = s.dim;
        bossShow = s.boss.show;
        bossFlinch = s.boss.flinch;
        bossWhite = s.boss.white;
    }

    Timer {
        id: ticker

        interval: 16
        repeat: true
        onTriggered: canvas.requestPaint()
    }

    Item {
        id: stage

        width: Engine.W * arts.k
        height: Engine.H * arts.k
        x: arts.baseX + (Math.random() - 0.5) * 14 * arts.stageShake * arts.k
        y: (Math.random() - 0.5) * 14 * arts.stageShake * arts.k
        scale: arts.zoom
        visible: ticker.running

        // Starburst Stream's foe: The Gleam Eyes (cut out with a soft mask), flinching back and white
        // when struck.
        Item {
            id: boss

            x: (stage.width - width) / 2 + arts.bossFlinch * 14 * arts.k
            y: 40 * arts.k - arts.bossFlinch * 6 * arts.k
            width: 420 * arts.k
            height: bossImage.implicitHeight > 0 ? width * bossImage.implicitHeight / bossImage.implicitWidth : 0
            scale: 1 - arts.bossFlinch * 0.04
            opacity: arts.bossShow
            visible: opacity > 0.01

            Image {
                id: bossImage

                anchors.fill: parent
                source: "../Images/gleam-eyes.png"
                smooth: true
            }

            ColorOverlay {
                anchors.fill: parent
                source: bossImage
                color: "white"
                opacity: arts.bossWhite * 0.8
            }

        }

        // The dimming of a wind-up, under the effects.
        Rectangle {
            x: -arts.baseX
            width: arts.width
            height: arts.height
            color: "black"
            opacity: arts.dim
        }

        Canvas {
            id: canvas

            x: -arts.baseX
            width: arts.width
            height: arts.height
            renderTarget: Canvas.FramebufferObject
            onPaint: {
                var ctx = getContext("2d");
                ctx.setTransform(arts.k, 0, 0, arts.k, arts.baseX, 0);
                Engine.view = { "x0": -arts.baseX / arts.k, "y0": 0, "x1": (arts.width - arts.baseX) / arts.k, "y1": arts.height / arts.k };
                Engine.frame(ctx);
                arts.sync();
                if (!Engine.busy()) {
                    ticker.stop();
                    Engine.settle();
                    arts.sync();
                    // Nothing plays any more: Yui goes home.
                    if (arts.yuiShift !== 0 && !teleport.running)
                        arts.hop(false);
                    ctx.setTransform(1, 0, 0, 1, 0, 0);
                    ctx.clearRect(0, 0, width, height);
                }
            }
        }

        Rectangle {
            x: -arts.baseX
            width: arts.width
            height: arts.height
            color: "#FFFBE6"
            opacity: arts.flash
        }

    }


    // The command list's window, as Yui's other windows (System Console, the chat): it widens from 10 %
    // and fades in, the message sound, the body unfolds between the title and bottom bands, then its
    // lines fade in; closing, the dismiss sound, it narrows and fades out. SAO's light window: grey bands
    // with the title in SAO UI, a paper body, orange section names.
    Item {
        id: stacia

        property bool open: false
        property real scaleX: 0.1
        property real panelOpacity: 0
        property real reveal: 0
        property real contentOpacity: 0
        readonly property int titleHeight: 44
        readonly property int bottomHeight: 24
        readonly property color ink: "#4D4D4D"

        width: 400
        height: titleHeight + bottomHeight + staciaColumn.implicitHeight + 20
        x: (arts.width - width) / 2
        y: Math.max(10, (arts.height - height) / 2)
        visible: panelOpacity > 0
        onOpenChanged: {
            if (open) {
                staciaClose.stop();
                staciaOpen.restart();
            } else if (visible) {
                staciaOpen.stop();
                staciaClose.restart();
            }
        }

        ParallelAnimation {
            id: staciaOpen

            NumberAnimation {
                target: stacia
                property: "scaleX"
                from: 0.1
                to: 1
                duration: 200
                easing.type: Easing.OutQuad
            }

            SequentialAnimation {
                ScriptAction {
                    script: {
                        stacia.reveal = 0;
                        stacia.contentOpacity = 0;
                    }
                }

                NumberAnimation {
                    target: stacia
                    property: "panelOpacity"
                    from: 0
                    to: 1
                    duration: 250
                }

                ScriptAction {
                    script: NVG.SystemCall.playSound(NVG.SFX.PopupMessage)
                }

                NumberAnimation {
                    target: stacia
                    property: "reveal"
                    from: 0
                    to: 1
                    duration: 250
                    easing.type: Easing.OutQuad
                }

                NumberAnimation {
                    target: stacia
                    property: "contentOpacity"
                    from: 0
                    to: 1
                    duration: 250
                }

            }

        }

        SequentialAnimation {
            id: staciaClose

            ScriptAction {
                script: NVG.SystemCall.playSound(NVG.SFX.DismissMessage)
            }

            ParallelAnimation {
                NumberAnimation {
                    target: stacia
                    property: "scaleX"
                    to: 0.1
                    duration: 250
                    easing.type: Easing.InQuad
                }

                NumberAnimation {
                    target: stacia
                    property: "panelOpacity"
                    to: 0
                    duration: 250
                }

            }

        }

        RectangularGlow {
            anchors.fill: staciaPanel
            glowRadius: 8
            spread: 0
            cornerRadius: 8
            color: "#1E000000"
            opacity: Math.min(stacia.panelOpacity, stacia.contentOpacity)
        }

        Item {
            id: staciaPanel

            // The title and bottom bands keep their size and move apart as the body unfolds.
            anchors.centerIn: parent
            width: parent.width
            height: stacia.titleHeight + stacia.bottomHeight + (parent.height - stacia.titleHeight - stacia.bottomHeight) * stacia.reveal
            opacity: stacia.panelOpacity
            clip: true

            transform: Scale {
                origin.x: stacia.width / 2
                origin.y: stacia.height / 2
                xScale: stacia.scaleX
            }

            // Clicks on the window stay in it (not the click-away below); under the lines, so their Copy
            // buttons get theirs.
            MouseArea {
                anchors.fill: parent
            }

            Rectangle {
                id: staciaTitle

                width: parent.width
                height: stacia.titleHeight

                Text {
                    anchors.centerIn: parent
                    text: "Command List"
                    font.family: "SAO UI"
                    font.pixelSize: 22
                    color: stacia.ink
                }

                gradient: Gradient {
                    GradientStop {
                        position: 0
                        color: "#F2E4E4E4"
                    }

                    GradientStop {
                        position: 1
                        color: "#F2F9F9F9"
                    }

                }

            }

            Rectangle {
                y: stacia.titleHeight
                width: parent.width
                height: parent.height - stacia.titleHeight - stacia.bottomHeight
                color: "#F2F9F9F9"

                Rectangle {
                    width: parent.width
                    height: 1
                    color: "#1A000000"
                }

                Column {
                    id: staciaColumn

                    // At its full height from the start, centred (the panel clips it while it unfolds).
                    anchors.centerIn: parent
                    width: parent.width - 32
                    spacing: 4
                    opacity: stacia.contentOpacity

                    Repeater {
                        model: Yui.COMMAND_LIST

                        Column {
                            width: staciaColumn.width
                            spacing: 2
                            topPadding: 4

                            Text {
                                text: modelData[0]
                                font.family: Yui.fontFor(text)
                                font.pixelSize: 13
                                color: "#F1AA03"
                            }

                            Repeater {
                                model: modelData[1]

                                // One command a line, its note after it, a Copy button at the end.
                                Item {
                                    width: staciaColumn.width
                                    height: Math.max(commandText.implicitHeight, copyButton.height) + 2

                                    Text {
                                        id: commandText

                                        anchors.verticalCenter: parent.verticalCenter
                                        leftPadding: 8
                                        text: modelData[0]
                                        font.family: "SAO UI"
                                        font.pixelSize: 14
                                        color: stacia.ink
                                    }

                                    Text {
                                        anchors.left: commandText.right
                                        anchors.leftMargin: 6
                                        anchors.verticalCenter: parent.verticalCenter
                                        visible: text !== ""
                                        text: modelData[1]
                                        font.family: Yui.messageFont
                                        font.pixelSize: 11
                                        color: "#7A7A7A"
                                    }

                                    Rectangle {
                                        id: copyButton

                                        property bool copied: false

                                        anchors.right: parent.right
                                        anchors.verticalCenter: parent.verticalCenter
                                        width: copyLabel.implicitWidth + 14
                                        height: 20
                                        color: copied ? "#F1AA03" : (copyArea.containsMouse ? "#FFF3D6" : "#FFFFFF")
                                        border.color: copied ? "#F1AA03" : "#26000000"

                                        Text {
                                            id: copyLabel

                                            anchors.centerIn: parent
                                            text: copyButton.copied ? "Copied" : "Copy"
                                            font.family: "SAO UI"
                                            font.pixelSize: 12
                                            color: copyButton.copied ? "#FFFFFF" : stacia.ink
                                        }

                                        MouseArea {
                                            id: copyArea

                                            anchors.fill: parent
                                            hoverEnabled: true
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: {
                                                arts.copyText(modelData[0]);
                                                copyButton.copied = true;
                                                copiedReset.restart();
                                            }
                                        }

                                        Timer {
                                            id: copiedReset

                                            interval: 1500
                                            onTriggered: copyButton.copied = false
                                        }

                                    }

                                }

                            }

                        }

                    }

                }

            }

            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width
                height: stacia.bottomHeight

                gradient: Gradient {
                    GradientStop {
                        position: 0
                        color: "#F2F9F9F9"
                    }

                    GradientStop {
                        position: 1
                        color: "#F2E4E4E4"
                    }

                }

            }

        }

        // While the mouse is on it, it stays; 5 s after the mouse leaves (or it opens without), it closes.
        HoverHandler {
            id: staciaHover

            onHoveredChanged: {
                if (hovered)
                    staciaTimer.stop();
                else if (stacia.open)
                    staciaTimer.restart();
            }
        }

    }

    Timer {
        id: staciaTimer

        interval: 5000
        onTriggered: {
            if (!staciaHover.hovered)
                stacia.open = false;
        }
    }

    // A click anywhere else in the view closes Stacia's window and still goes on to what is under it.
    MouseArea {
        z: -1
        anchors.fill: parent
        enabled: stacia.open
        onPressed: {
            stacia.open = false;
            mouse.accepted = false;
        }
    }

    // A command line's Copy button: QML has no clipboard of its own, a hidden TextEdit copies.
    function copyText(text) {
        clipboardHelper.text = text;
        clipboardHelper.selectAll();
        clipboardHelper.copy();
        clipboardHelper.text = "";
    }

    TextEdit {
        id: clipboardHelper

        visible: false
    }

}
