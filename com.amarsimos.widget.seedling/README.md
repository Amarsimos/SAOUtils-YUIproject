# Seedling

A desktop widget for SAO Utils 2 whose content is a small piece of QML: a clock, a countdown, a
little panel, a decoration. Describe it and an AI writes it (Seedling's own, set up in Seedling
Settings), write it yourself in the workbench, or, with **MHCP-YUI** installed, ask Yui in her chat.

**Disclaimer.** Widget code written by an AI is not guaranteed to be correct or safe. Preview it in
the workbench and save it only when it does what you want; you use it at your own risk. Seedling
asks you to accept this once, the moment its first widget is on the desktop (when Yui asked you to
place one, she writes after you accept). Declined, the AI writes nothing and asks again the next
time it is to write; code you write yourself is not affected.

## Using it

1. Add a **Seedling** widget to the desktop (SAO Utils' widget library).
2. Right-click it: **Workbench...** opens the workbench, **Seedling Settings...** its settings.
3. In Yui's chat, ask for a widget ("做一个显示日期的小挂件"). The code streams into the workbench of
   the Seedling widget you used last; it is checked, rendered and shown there.
4. **○** saves it to the widget (the frame takes its size), **✕** closes the workbench.

With more than one Seedling widget, Yui writes for the one whose workbench you opened last; the
workbench's title shows its number. The widget she started for keeps the result even if you open
another workbench meanwhile.

### The workbench

- **Versions**: the last 20 versions; click one to load it. The code there is kept as a version
  before Yui writes, so nothing is lost when she writes anew or is stopped.
- **Problems** (when there are some): the compile errors and what the safety check refused, with
  Copy All and **Send to Yui**, which sends them to her chat at once; she fixes the widget with its
  current code.
- **Stop** (while Yui writes); Stop in the chat does the same.
- The preview: − / Fit / +, Ctrl + wheel to zoom, drag or scroll when zoomed in.
- The title band closes the workbench when clicked, moves it when dragged; Esc closes it too.

### Seedling Settings

As in MHCP-YUI's settings: **Advanced** (title bar) shows Code Editor and the Test tab, **Help** the
explanations, **Reset** restores the defaults.

- **Code Editor** (General, Advanced, off by default): the code beside the preview, to read or
  change it. Typing renders it after a moment. (**Examples** are there in both modes.)
- **Network** (General, off by default, per widget): lets the widget go online (weather, exchange
  rates, pictures). When a widget is refused only for going online, you are asked once: when Yui
  brings it, or on ○ ("allow it to go online and save?").
- **AI** (shared by all Seedling widgets):
  - With MHCP-YUI, her server, access key and model list are used (nothing to set twice); only the
    **Core Program** is Seedling's choice ("Same as Yui's chat" by default).
  - Without her, the **Link** tab is Seedling's own, as in her Cardinal System: **Seed Server**,
    **Server Address**, **Access Key**, **Core Program** / **Manual Core ID**, **Scan Cores**,
    **Link Start!**. OpenAI-compatible
    servers (OpenAI, DeepSeek, Kimi, Qwen, Ollama, any address), Claude and Gemini. The key stays in
    Seedling's own local data on this computer.
  - **Widget Style**: what the widgets look like, a text like Yui's personality; SAO style by
    default. Sent with every widget; what is asked for comes first.
  - **Test Connection**: one very short request.
  - Without MHCP-YUI, describe the widget at the foot of the workbench and press Enter.
- **Test** (Advanced): tries the workbench's states without the AI and without any request.

## A widget's own settings and memory

A widget's code can declare, in comments on its outermost properties, what the user may set and what
it remembers. Seedling does the rest from outside the sandbox, so nothing new is given to the code:

```qml
// @name Todo
Rectangle {
    // @setting Font Size | 12 - 48
    property int fontSize: 16
    // @setting Theme | Light / Dark
    property string theme: "Light"
    // @setting Show Done
    property bool showDone: true
    // @keep
    property var todos: []
}
```

- **@setting** (string, int, real, bool, color; `| min - max` for a range, `| A / B` for choices):
  right-click the widget, **Settings...** opens a window with a preference for each (text box,
  number box or slider, switch, color picker, list), in the style of MHCP-YUI's settings; changes
  apply at once, **Reset** restores the code's defaults. Up to three switches are also in the
  right-click menu. The workbench's preview uses the same values.
- **@keep** (string, int, real, bool, var as JSON): remembered across restarts. Seedling compares
  them every 2 seconds and saves what changed (64 KB per widget at most). The preview does not keep
  them. **Clear Kept Data** in the Settings window forgets them.
- **@name**: the widget's name in SAO Utils' menu and on its Settings window.
- When the code changes, values whose name and type stay are kept.
- Declarations that do not take effect (not on the outermost item, an unsupported type, `source` /
  `url`) are listed in Problems as notes; Yui is asked to fix them once.

Yui writes these declarations by herself when a widget has something to set or remember.

### Yui's data (@yui)

With MHCP-YUI, a widget can show what Yui knows, read only:

```qml
// @yui mood_history
property var moods: []      // the last 30 days: [{day, score}]
// @yui companion_days
property int days: 0
```

Keys: `companion_days`, `mood`, `mood_text`, `mood_history`, `boss_raid`, `raid_timer`,
`raid_cleared`, `next_alarm`, `next_alarm_text`, `quest_log`, `heart_core`, `col_ledger`,
`latest_report`. Timers are updated every second, the rest every 10 seconds; without Yui the code's
defaults stay. **A widget that reads Yui's data never goes online**, Network or not: what it knows
of you does not leave. Its Settings window says what it reads.

## Templates

The workbench's Examples (Code Editor): SAO Clock, Countdown, Todo, Habit, Pomodoro, Year Progress,
Weather (online) and Mood Calendar (Yui's data). When Yui writes a new widget of one of these kinds,
she is shown the template as a reference.

## Safety

Widget code is written by an AI, or pasted from somewhere, so it is treated as untrusted:

- **Sandbox**: the code is created inside an empty object with no QML context of its own, so it
  cannot see the names around it (the workbench, Yui, SAO Utils).
- **Safety check** (`qml/safety.js`) before anything is created, in the workbench and again when the
  widget starts. It reads the code as tokens and allows only what a widget needs:
  - imports: QtQuick, QtQuick.Controls, QtQuick.Layouts, QtQuick.Shapes, QtQuick.Particles,
    QtGraphicalEffects;
  - `Qt.*`: colors, dates, geometry, bindings and constants only (no quit, openUrlExternally,
    createQmlObject...);
  - no eval, Function, constructor, prototype, this, Loader, createObject, while / do, template
    strings or regular expressions;
  - `[ ]`: only a number, a written-out field name or a loop counter;
  - `parent`: only its size, place and anchor lines;
  - addresses: only `https://` (and `http://`) with Network on, written out up to the host;
    never `file:`, `qrc:` or SAO Utils' own;
  - limits: size up to 2000, Timer intervals from 16 ms, loops with an end that their counter walks
    toward (up to 1000 rounds or a list's length), particles up to 1000.
- **Network** is off by default, and asked for only at the moments above.

If a widget still makes SAO Utils exit abnormally, SAO Utils offers to disable the package on its
next start.

## Translations

`i18n/zh.ts` → `Locales/zh.qm` (`i18n/update.bat`). As in MHCP-YUI, names (settings, buttons) stay
in English; descriptions and status texts are translated.

## Changelog

### [1.0.0] - 2026-12-25

First version, split out of MHCP-YUI's built-in widget lab.

- Seedling widget, workbench (SAO message window style, follows the widget's layer and on-top
  setting like Yui's chat), versions, problems, Seedling Settings.
- Yui writes and changes widgets through it (edits as SEARCH / REPLACE, two automatic fixes, the
  whole code as the last way out), with her progress in the chat.
- Sandbox, token-based safety check, per-widget Network.
- Chinese translation.
- A widget's own settings (@setting, right-click Settings...), memory (@keep) and name (@name).
- Yui's data (@yui, read only; such a widget never goes online).
- Eight templates as Examples, also shown to Yui as references.
- Seedling writes widgets itself (its own AI, or MHCP-YUI's connection); MHCP-YUI only talks about it
  in her chat.
- Link interface with MHCP-YUI: Seedling finds her through SAO Utils' resources and uses her
  connection, models and data; Send to Yui is a direct call. Either package works without the other,
  and removing or adding one while the other runs is handled.
- Style Profile (Widget Style as profiles, SAO built in: Save / Save As / Rename / Delete).
- English and Japanese: the UI, the default Widget Style and the widget's own texts follow SAO Utils'
  language; code comments stay short English.
- A disclaimer (AI-written code may be wrong or unsafe) accepted once, when the first widget is on the
  desktop.
- Safety: sizes that would freeze SAO Utils are refused (huge models, loops inside loops); file://
  requests are blocked.
- The workbench is dragged and resized the usual frameless-window way, so it no longer flies off on
  scaled displays.
- Saving or reloading a widget no longer logs TypeError warnings (the widget is destroyed before its
  sandbox).
- Message boxes cut short to fit SAO Utils' three-line box.
- Network permission now lists the hosts named in the widget's code; adding a new host asks again,
  while previously allowed widgets keep working.
- If a widget's last render did not finish (it froze), it opens paused with a **Try again** button.
- Safety: very large models, lists that grow inside loops and invalid timer intervals are refused;
  only listed modules and types are allowed, and rich text loading from the Internet, clipboard
  reading and walking the focus chain out of the widget are refused.
- `@keep` values are no longer silently truncated; data that cannot be saved or restored is reported.
- Workbench and link fixes: the workbench fits on the screen it opens on; **Stop** keeps working
  after reopening the workbench; **Generate** keeps the input while busy; the link to Yui refreshes
  quickly after reconnecting; slow but active replies no longer time out.
- Plain-text rendering: text drawn by a generated widget can no longer be interpreted as rich text,
  preventing hidden network image or link loads. `Text`, `Label`, `TextEdit` and `TextArea` must
  use plain text, and `CheckBox`, `RadioButton`, `Switch`, `GroupBox`, `Tumbler` items and
  placeholders are shown as plain text too; the format cannot be switched back later from code, a
  `Binding`, a `State` or an alias. Inline markup such as `<b>` is shown literally (widgets use
  `font.bold` and similar properties instead), and images go through `Image`, which asks per host
  when Network is on.
