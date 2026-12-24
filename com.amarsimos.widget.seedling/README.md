# Seedling Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.3] - 2026-12-25

### Changed

- **The safety check is now a basic one.** It refused much ordinary code (a `Text` without
  `textFormat`, template strings, regular expressions, `while`, `list[key]`), and the AI had to write
  again and again. Such code passes now. What is still refused, in the workbench and again when the
  widget starts:
  - imports other than QtQuick, QtQuick.Controls, QtQuick.Layouts, QtQuick.Shapes,
    QtQuick.Particles, QtQuick.Window (for `Screen`) and QtGraphicalEffects;
  - running text as code, loading other code, opening programs or pages, quitting SAO Utils,
    databases, reading the clipboard;
  - local files written in the code (a picture of yours goes into a `@setting` that you fill in);
  - going online while Network is off: you are asked, as before;
  - climbing out of the widget to the workbench and its settings (`x.parent`,
    `parent.parent.parent`);
  - what freezes SAO Utils: loops without an end, more than 10000 items, requests that wait, timer
    intervals below 0.
- **It is no wall.** It stops accidents and plainly dangerous code, not code made to get round it. The
  sandbox and the question before going online stay as they were. Only paste code from people you
  trust.
- When its code is refused, the AI is told everything that is wrong at once, not one line at a time.
- When a widget puts an address together while it runs, the question before going online says "any
  address".

### Fixed

- A widget's **Settings...** window could change values by itself: a color name turned into its
  number, 36.5 into 37. Numbers with a wide range (a latitude) are typed now; the slider was too
  coarse for them.
- Switching a widget's Network off and on again left it refused until SAO Utils was restarted.
- Allowing a new host for code in the workbench that was then not saved took the permission away from
  the widget on the desktop; it was refused at the next start.
- A quote or a brace inside a regular expression hid the `@setting` and `@keep` lines after it.

## [1.0.2] - 2026-12-25

### Fixed

- Saving another widget in place of one with **@keep** data (Countdown over Habit) left "Some saved @keep
  data could not be restored" on the widget until SAO Utils was restarted. It is now said only when the
  same widget lost data because a declaration changed, once, under the workbench's Problems.
- A widget with a **@keep** value that is empty for a while (`null`, `NaN`) saved none of its data, and
  said that it exceeds the byte limit. The other values are saved again.

## [1.0.1] - 2026-12-25

### Fixed

- Saving a widget (**○**) always failed with "The last widget render did not finish; it is paused.":
  the guard against a render that froze SAO Utils took the preview, rendered a moment before, for an
  unfinished one. Only a render left unfinished by an earlier session pauses the widget now.
- For the same reason, a saved widget could open paused when MHCP-YUI connected while it started, and
  after allowing or switching off its Network.

## [1.0.0] - 2026-12-25

First version, split out of MHCP-YUI's built-in widget lab. **Changed** and **Fixed** compare with
that lab and with the builds tested before this release.

### Added

#### The widget and the workbench

- **Seedling widget**: a desktop widget for SAO Utils 2 whose content is a small piece of QML (a
  clock, a countdown, a little panel, a decoration). Describe it and an AI writes it (Seedling's
  own, set up in Seedling Settings), write it yourself in the workbench, or, with **MHCP-YUI**
  installed, ask Yui in her chat. Add the widget from SAO Utils' widget library and right-click it:
  **Workbench...** opens the workbench, **Seedling Settings...** its settings.
- **Workbench**, drawn as SAO's message window (it follows the widget's layer and on-top setting,
  like Yui's chat): the code is checked, rendered and shown there. **○** saves it to the widget (the
  frame takes its size), **✕** closes the workbench. The title band closes the workbench when
  clicked and moves it when dragged; Esc closes it too.
- **Versions**: the last 20 versions; click one to load it. The code in the workbench is kept as a
  version before the AI writes, so nothing is lost when it writes anew or is stopped.
- **Problems** (when there are some): the compile errors and what the safety check refused, with
  Copy All and **Send to Yui**, which sends them to her chat at once; she fixes the widget with its
  current code.
- The preview: − / Fit / +, Ctrl + wheel to zoom, drag or scroll when zoomed in.
- **Code Editor** (Seedling Settings, General; shown with Advanced, off by default): the code beside
  the preview, to read or change it. Typing renders it after a moment. **Examples** are there with
  or without it.
- **Seedling Settings**, as MHCP-YUI's settings: tabs (General, Link, Test), **Advanced** (title
  bar) shows Code Editor and the Test tab, **Help** the explanations, **Reset** restores the
  defaults. The **Test** tab tries the workbench's states without the AI and without any request.
- With more than one Seedling widget, Yui writes for the one whose workbench you opened last; the
  workbench's title shows its number. The widget she started for keeps the result even if you open
  another workbench meanwhile.

#### The AI

- Describe a widget and an AI writes it in QML: the code streams into the workbench, where it is
  checked, rendered and shown. A change to a widget is written as edits (SEARCH / REPLACE); code
  that does not run gets two automatic fixes, with the whole code as the last way out. **Stop**
  stops the writing.
- **With MHCP-YUI**, ask Yui in her chat ("做一个显示日期的小挂件"): the code streams into the
  workbench of the Seedling widget you used last, with her progress in the chat; Stop in the chat
  stops it too. Her server, access key and model list are used (nothing to set twice); only the
  **Core Program** is Seedling's choice ("Same as Yui's chat" by default).
- **Without her**, Seedling's own AI writes: describe the widget at the foot of the workbench and
  press Enter. The **Link** tab is Seedling's own, as in her Cardinal System: **Seed Server**,
  **Server Address**, **Access Key**, **Core Program** / **Manual Core ID**, **Scan Cores**, and
  **Link Start!**, which tests the connection with one very short request. OpenAI-compatible servers
  (OpenAI, DeepSeek, Kimi, Qwen, Ollama, any address), Claude and Gemini. The key stays in
  Seedling's own local data on this computer.
- **Link interface with MHCP-YUI**: Seedling finds her through SAO Utils' resources and uses her
  connection, models and data; Send to Yui is a direct call. Either package works without the
  other, and removing or adding one while the other runs is handled.
- **Widget Style** (shared by all Seedling widgets): what the widgets look like, a text like Yui's
  personality; SAO style by default. Sent with every widget; what is asked for comes first.
  **Style Profile** keeps your own styles beside the built-in SAO (Save, Save As…, Rename…, Delete).

#### A widget's own settings and memory

- A widget's code can declare, in comments above its outermost properties, what the user may set
  and what it remembers. Seedling does the rest from outside the sandbox, so nothing new is given to
  the code. Yui writes these declarations by herself when a widget has something to set or
  remember.
- **@setting** (string, int, real, bool, color), for example `// @setting Font Size | 12 - 48` above
  `property int fontSize: 16` (`| min - max` for a range, `| A / B` for choices): right-click the
  widget, **Settings...** opens a window with a preference for each (text box, number box or slider,
  switch, color picker, list), in the style of MHCP-YUI's settings; changes apply at once, **Reset**
  restores the code's defaults. Up to three switches are also in the right-click menu. The
  workbench's preview uses the same values.
- **@keep** (string, int, real, bool, var as JSON), for example `// @keep` above
  `property var todos: []`: remembered across restarts. Seedling compares the values every 2
  seconds and saves what changed (64 KB per widget at most). The preview does not keep them.
  **Clear Kept Data** in the Settings window forgets them.
- **@name** (`// @name Todo` above the outermost item): the widget's name in SAO Utils' menu and on
  its Settings window.
- When the code changes, values whose name and type stay are kept.
- Declarations that do not take effect (not on the outermost item, an unsupported type, `source` /
  `url`) are listed in Problems as notes; Yui is asked to fix them once.

#### Yui's data

- **@yui** (with MHCP-YUI): a widget can show what Yui knows, read only, for example
  `// @yui mood_history` above `property var moods: []` (the last 30 days: `[{day, score}]`) or
  `// @yui companion_days` above `property int days: 0`.
- Keys: `companion_days`, `mood`, `mood_text`, `mood_history`, `heart_core`, `col_ledger`,
  `latest_report`, and the small tools' `boss_raid`, `raid_timer`, `raid_cleared`, `next_alarm`,
  `next_alarm_text` and `quest_log`, which keep the code's defaults while MHCP-YUI's small tools are
  set aside (her 1.2.0). Timers are updated every second, the rest every 10 seconds; without Yui the
  code's defaults stay.
- **A widget that reads Yui's data never goes online**, Network or not: what it knows of you does
  not leave. Its Settings window says what it reads.

#### Templates

- Eight templates as the workbench's **Examples**: SAO Clock, Countdown, Todo, Habit, Pomodoro, Year
  Progress, Weather (online) and Mood Calendar (Yui's data). When Yui writes a new widget of one of
  these kinds, she is shown the template as a reference.

#### Safety

*The safety check and the plain text rule below are those of 1.0.0 to 1.0.2; see 1.0.3 for what is
refused now.*

- Widget code is written by an AI, or pasted from somewhere, so it is treated as untrusted: a
  sandbox, a safety check before anything is created, plain text only, and going online only when
  you allow it.
- **Disclaimer**: widget code written by an AI is not guaranteed to be correct or safe. Preview it
  in the workbench and save it only when it does what you want; you use it at your own risk.
  Seedling asks you to accept this once, the moment its first widget is on the desktop (when Yui
  asked you to place one, she writes after you accept). Declined, the AI writes nothing and asks
  again the next time it is to write; code you write yourself is not affected.
- **Sandbox**: the code is created inside an empty object with no QML context of its own, so it
  cannot see the names around it (the workbench, Yui, SAO Utils).
- **Safety check** (`qml/safety.js`) before anything is created, in the workbench and again when the
  widget starts. It reads the code as tokens and allows only what a widget needs:
  - imports: QtQuick, QtQuick.Controls, QtQuick.Layouts, QtQuick.Shapes, QtQuick.Particles,
    QtGraphicalEffects, and of these only the listed types (none that loads code, attaches to the
    window overlay or registers global handlers);
  - `Qt.*`: colors, dates, geometry, bindings and constants only (no quit, openUrlExternally,
    createQmlObject...);
  - no eval, Function, constructor, prototype, this, Loader, createObject, while / do, template
    strings or regular expressions; no clipboard reading, and no walking the focus chain out of the
    widget;
  - `[ ]`: only a number, a written-out field name or a loop counter;
  - `parent`: only its size, place and anchor lines;
  - addresses: only `https://` (and `http://`) with Network on, written out up to the host;
    never `file:`, `qrc:` or SAO Utils' own;
  - limits: size up to 2000, Timer intervals from 16 ms, loops with an end that their counter walks
    toward (up to 1000 rounds or a list's length), particles up to 1000; sizes that would freeze
    SAO Utils (very large models, loops inside loops, lists that grow inside loops) are refused.
- **Plain text**: text drawn by a widget is never interpreted as rich text, so no hidden image or
  link is loaded from the Internet. `Text`, `Label`, `TextEdit` and `TextArea` must use plain text,
  and `CheckBox`, `RadioButton`, `Switch`, `GroupBox`, `Tumbler` items and placeholders are shown as
  plain text too; the format cannot be switched back later from code, a `Binding`, a `State` or an
  alias. Inline markup such as `<b>` is shown literally (widgets use `font.bold` and similar
  properties instead), and images go through `Image`, which asks per host when Network is on.
- **Network** (Seedling Settings, General; off by default, per widget): lets the widget go online
  (weather, exchange rates, pictures). When a widget is refused only for going online, you are
  asked, with the hosts named in its code: when Yui brings it, or on ○ ("allow it to go online and
  save?"). A host that was not there before asks again.
- **Try again**: if a widget's last render did not finish (it froze), the widget opens paused with a
  **Try again** button.
- If a widget still makes SAO Utils exit abnormally, SAO Utils offers to disable the package on its
  next start.

#### Languages

- English, Chinese and Japanese: the UI, the default Widget Style and the widget's own texts follow
  SAO Utils' language; code comments stay short English. As in MHCP-YUI, names (settings, buttons)
  stay in English; descriptions and status texts are translated.
- Translations: `i18n/zh.ts` and `i18n/ja.ts` → `Locales/` (`i18n/update.bat`).

### Changed

- Widgets are written by Seedling itself (its own AI, or MHCP-YUI's connection); MHCP-YUI only talks
  about it in her chat.
- The safety check is stricter: only the listed modules and types are allowed, text is plain text,
  `file://` requests are blocked, and sizes that would freeze SAO Utils, lists that grow inside
  loops and invalid timer intervals are refused.
- Network permission lists the hosts named in the widget's code; adding a new host asks again,
  while previously allowed widgets keep working.
- Message boxes are cut short to fit SAO Utils' three-line box.

### Fixed

- The workbench is dragged and resized the usual frameless-window way, so it no longer flies off on
  scaled displays.
- The workbench fits on the screen it opens on.
- Saving or reloading a widget no longer logs TypeError warnings (the widget is destroyed before its
  sandbox).
- `@keep` values are no longer silently truncated; data that cannot be saved or restored is
  reported.
- **Stop** keeps working after the workbench is reopened.
- The request field keeps its text while Seedling is busy.
- The link to Yui refreshes quickly after reconnecting.
- Slow but active replies no longer time out.
