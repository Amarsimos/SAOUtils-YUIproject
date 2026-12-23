# SAO YUI project

Widgets for SAO Utils 2:

- **MHCP-YUI** (`com.amarsimos.widget.yui`): an AI companion in the style of Yui (MHCP001) that lives on your desktop.
- **Seedling** (`com.amarsimos.widget.seedling`): describe a small desktop widget, and an AI writes it in QML. You can preview it on the workbench, then save it.

The interface is in English, Chinese and Japanese, and follows SAO Utils' language.

## Features

**MHCP-YUI**
- Chat in an SAO-style message window, with streaming replies and expressions.
- **Yui's Heart**: she remembers what you tell her. You can view, edit, export and back up her memories.
- **Heart Crystal**: a collapsed form whose color follows CPU, GPU and memory load, with a speech bubble.
- Care reminders late at night or after long sessions, plus battery, CPU and memory warnings.
- **System Console**: Yui's status panel, with the pages Status, Records (mood records and weekly reports), Memories and Operations. Open it from her menu or by typing `/console` in the chat; `/help` lists the chat commands.
- **Desktop actions**: Yui can open websites, start programs, find files (with Everything) and close programs. She asks you first, except for what you allow in System Authority. They are off by default: set **Authority Level** to Full in Cardinal System to allow them.
- Settings windows in SAO style: Cardinal System, Equipment and System Authority. Persona profiles are in Cardinal System.

**Seedling**
- Turns a description into a widget. Yui can ask Seedling for you.
- Templates, style profiles and per-widget settings.
- Code written by AI is never saved without your review.

## Requirements

- SAO Utils 2.
- An AI service. Any of these works: OpenAI, Gemini, DeepSeek, Kimi, Claude, a custom OpenAI-compatible server, or a local model through Ollama.

## Installation

1. Copy `com.amarsimos.widget.yui` (and `com.amarsimos.widget.seedling`, if you want it) into SAO Utils' `Packages` folder, for example `...\steamapps\common\SAO Utils 2\Packages`.
   You can also install a `.nvg` package from the releases.
2. Restart SAO Utils, and add the widgets from the widget library.
3. Open **Cardinal System** from Yui's menu, and set up your AI service and API key.

## Using a local proxy (Custom provider)

If you want to connect MHCP-YUI through a local OpenAI-compatible proxy (for example, in front of a coding CLI subscription), Yui does not ship a proxy—run your own and point Yui at it:

1. Start your local OpenAI-compatible proxy.
2. Open **Cardinal System** from Yui's menu (on the **Link** tab).
3. Set **Seed Server** to **Custom (OpenAI-compatible)**.
4. Set **Server Address** to the proxy's full chat completions URL, for example `http://127.0.0.1:PORT/v1/chat/completions`.
5. Enter the model name your proxy expects in **Manual Core ID** (or use **Scan Cores** and pick it in **Core Program**).
6. Leave **Access Key** empty unless your proxy requires one, then click **Link Start!** to test.

Notes:
- **Server Address** must be the full `/v1/chat/completions` URL, not just the host or `/v1`.
- Streaming replies work if your proxy supports SSE (`text/event-stream`).
- Yui sends the conversation history with each request.
- Using a subscription through a proxy may be subject to the provider's terms of service; please check those yourself.

## Repository layout

| Path | What it holds |
|---|---|
| `com.amarsimos.widget.yui/` | The MHCP-YUI package: QML, scripts, images and translations (`i18n/`, `Locales/`). |
| `com.amarsimos.widget.seedling/` | The Seedling package. |
| `tests/` | Node.js tests and checks. |
| `Prompt Rules.md` | The prompt that is sent to the model, generated from the code. |
| `Seedling Development Plan.md` | Seedling's design notes and prompt rules. |

Run the checks and tests with:

```
node tests/check_deploy.js
```

Translations are updated with `i18n/update.bat` in each package. It needs the Qt tools; see `i18n/README.md`.

## Disclaimer

This is a fan-made project. It is not affiliated with or endorsed by the creators or rights holders of Sword Art Online. *Sword Art Online*, Yui and related names belong to their respective owners.

Widget code written by AI is not guaranteed to be correct or safe. Review it before you use it.

## License

The code is released under the [MIT License](LICENSE).

---

## 简介（中文）

SAO Utils 2 的两个挂件：

- **MHCP-YUI**：以结衣（MHCP001）为原型的 AI 陪伴挂件。她会聊天，记得你说过的事（结衣之心），也会关心你的作息。水晶形态的颜色会随电脑负载变化。
- **Seedling**：用一句话描述想要的桌面挂件，AI 就会用 QML 把它写出来，在工作台预览后再保存。

安装方法：把两个文件夹复制到 SAO Utils 2 的 `Packages` 目录，重启 SAO Utils，然后在 Cardinal System 里设置 AI 服务和 API Key。

如需通过本地 OpenAI 兼容代理连接，可在 **Cardinal System** 中将 **Seed Server** 设为 **Custom (OpenAI-compatible)**，填写完整的 `/v1/chat/completions` 地址（**Server Address**）与模型名（**Manual Core ID**），**Access Key** 留空即可（除非代理要求填写）。本挂件不附带任何代理工具，请自行确认相关服务的使用条款。

本项目是同人作品，与《刀剑神域》官方无关，相关名称和角色的权利归原作者及版权方所有。代码以 MIT 协议开源。
