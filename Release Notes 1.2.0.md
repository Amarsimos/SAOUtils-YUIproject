# MHCP-YUI 1.2.0 & Seedling 1.0.0 Release Notes (2026-12-25)

---

## 中文

### 主要更新（MHCP-YUI 1.2.0）
- **多语言支持**：界面与结衣的对话、记忆、提醒全面支持中文、英语、日语，自动跟随 SAO Utils 语言；SAO 风格设置项与按钮名保持英文。
- **本地模型与微调参数**：新增 **Ollama (local)** 预设、**Custom (OpenAI-compatible)** 可留空 Access Key（支持本地服务/代理）；新增 **Core Tuning**（Thinking Depth、Top P、Top K、Frequency Penalty、Seed、Context Window）与 **Action Mode**（Tags / Tools 自动回退）。
- **人格配置与说话微调**：Cardinal System 新增 **MHCP Profile**（可保存、重命名、切换多套人格）与 **Character Traits**（Warmth、Energy、Kaomoji、Reply Length、Format），以及聊天框下方的 **Quick Replies** 快捷回复。
- **心理健康关怀与陪伴**：新增 **Mental Health Counseling** 窗口，整合统一关怀调度（**Care Level** 自动学习回应频率、**Quiet Hours** 勿扰时段）、**Login Greeting**（早安/好久不见/欢迎回来）、**Mental Record**（每日心情与 30 天记录）、**Mood Care**、**Weekly Report** 周报、**Bond**（生日与相遇纪念日）、**Follow-ups**（将来日期事件跟进）。
- **环境感知**：支持接入天气数据源（**Weather Report** 与降雨/降温提醒 **Weather Changes**）和 Media Player 插件（**Now Playing** 与可选的 **Control Media** 媒体控制）。
- **结衣之心与回忆日志升级**：新增 **Log Recall**（从旧聊天中本地检索相关上下文）、**Through Yui's Eyes**（让结衣总结眼中的你）、回忆日志实时搜索与导出；**Yui's Heart** 水晶改为动画同款水滴切面造型，聊天关闭时改用跟随结衣的对话气泡与未读提示。
- **System Console 与彩蛋**：支持在聊天框输入 `/console`、`/help`、`/seedling`；新增更多 **System Call** 神圣术与剑技彩蛋及指令一览窗口；新增 **Link Start** 启动特效与 SAO Utils 动作/数据绑定。
- **隐私与安全加固**：API Key、已保存聊天记录、个人日期、路径与程序列表迁入本机数据库，不再随预设文件导出；**Log Requests** 默认关闭；`<<forget:>>` 保护置顶记忆且限制单次数量；修复多屏缩放拖动抖动、长文本粘贴卡顿与多项稳定性问题。
- **Seedling 1.0.0（独立挂件包，同步首次发布）**：在设定中是 **The Seed 在结衣核心中沉睡的权限**，安装后即可唤醒。你可以在工作台或直接让结衣用 QML 编写桌面小挂件（时钟、倒计时、待办、心情日历等），经沙盒与静态安全检查（纯文本渲染、按主机确认联网、超时保护）预览确认后再保存。

### 安装与更新须知
- **平滑升级**：从 1.1.0 更新后，原有设置与结衣之心记忆会自动保留；API Key 与个人数据会在首次启动时自动迁入本机数据库。
- **新版默认人格**：如果你从未手动修改过人格提示词，可在 **Cardinal System → Personality → MHCP Profile** 中选择 `MHCP001` 切换到新版精简人设。
- **Seedling 独立安装**：原内置挂件实验室已移除，如需让结衣制作桌面小挂件，请一并安装 **Seedling 1.0.0** 程序包。
- **小工具暂存说明**：Boss Raid、Alarm、Quest Log、Sword Skills 本版本暂时隐藏，原有数据完整保留，待后续独立为插件后恢复。

---

## English

### Highlights (MHCP-YUI 1.2.0)
- **English, Chinese & Japanese**: UI text, Yui's replies, memories and reminders follow SAO Utils' language; SAO-style setting and button names stay in English.
- **Local Models & Core Tuning**: Added the **Ollama (local)** preset and optional Access Key for **Custom (OpenAI-compatible)** local servers/proxies, plus **Core Tuning** (Thinking Depth, Top P, Top K, Frequency Penalty, Seed, Context Window) and **Action Mode** (Tags / Tools with automatic fallback).
- **Profiles & Traits**: Added **MHCP Profile** (save, rename, switch custom personalities), **Character Traits** (Warmth, Energy, Kaomoji, Reply Length, Format) and **Quick Replies** under Yui's latest message.
- **Mental Health Counseling**: Unified **Care Scheduler** (auto-learning **Care Level** & **Quiet Hours**), **Login Greeting**, **Mental Record** (daily mood & 30-day chart), **Mood Care**, **Weekly Report**, **Bond** (birthday & meeting anniversary) and **Follow-ups**.
- **Perception**: Optional **Weather Report** / **Weather Changes** (via SAO Utils weather data) and **Now Playing** / **Control Media** (via Media Player).
- **Yui's Heart & Desktop Polish**: Added **Log Recall**, **Through Yui's Eyes**, searchable/exportable Recollection Log, anime-style briolette **Yui's Heart** crystal, speech bubbles with unread markers while collapsed, and **Link Start** startup animation.
- **System Console & Easter Eggs**: Input commands (`/console`, `/help`, `/seedling`), expanded **System Call** / sword skill easter eggs, and SAO Utils action/data bindings.
- **Privacy & Stability**: API keys, saved chat, personal dates, paths and program lists now stay in the local database instead of presets; **Log Requests** is off by default; pinned memories are protected from `<<forget:>>`; fixed scaled-display window dragging, long-paste freezes and other stability issues.
- **Seedling 1.0.0 (First Release, Separate Package)**: In Yui's story, Seedling is **the authority of The Seed sleeping in Yui's core**—installing the package awakens it. Ask Yui or use the workbench to create small QML desktop widgets, checked by a sandbox and safety checker (plain-text rendering, per-host network approval) before you preview and save.

### Install & Upgrade Notes
- **Existing Data Kept**: Upgrading from 1.1.0 keeps your settings and memories; API keys and personal data migrate automatically to the local database on first start.
- **New Default Personality**: If you never edited the personality prompt, select `MHCP001` in **Cardinal System → Personality → MHCP Profile** to switch to the updated default.
- **Seedling Package**: The old built-in widget lab is replaced by the standalone **Seedling 1.0.0** package.
- **Tools Set Aside**: Boss Raid, Alarm, Quest Log and Sword Skills are hidden for now (data is preserved) until they move to their own plugin.

---

## 日本語

### 主な更新内容（MHCP-YUI 1.2.0）
- **多言語対応**：UI・ユイの返答・記憶・リマインダーが日本語・英語・中国語に対応し、SAO Utils の言語に自動で合わせます（SAO 風の設定項目名・ボタン名は英語のまま）。
- **ローカルモデルと Core Tuning**：**Ollama (local)** プリセットと、**Custom (OpenAI-compatible)** の Access Key 省略に対応。**Core Tuning**（Thinking Depth、Top P、Top K、Frequency Penalty、Seed、Context Window）と **Action Mode**（Tags / Tools 自動切替）を追加。
- **人格プロファイルと話し方の微調整**：**MHCP Profile**（複数人格の保存・切替）、**Character Traits**（Warmth、Energy、Kaomoji、Reply Length、Format）、最新メッセージ下の **Quick Replies** を追加。
- **メンタルヘルス・ケア**：**Mental Health Counseling** ウィンドウを追加。**Care Level**（自動学習）と **Quiet Hours**、**Login Greeting**、**Mental Record**（毎日の気分記録）、**Mood Care**、**Weekly Report**、**Bond**（誕生日・記念日）、**Follow-ups** を統合。
- **環境認識**：天気データ連携（**Weather Report** / **Weather Changes**）と Media Player 連携（**Now Playing** / **Control Media**）に対応。
- **Yui's Heart と表示の刷新**：**Log Recall**、**Through Yui's Eyes**、回想ログの検索・エクスポートを追加。クリスタルをアニメ風のブリオレット造形に刷新し、折りたたみ時は吹き出しと未読表示に対応、**Link Start** 起動演出も追加。
- **System Console と隠し要素**：入力コマンド（`/console`、`/help`、`/seedling`）、**System Call** 神聖術・ソードスキル演出の拡充、SAO Utils アクション／データ連携に対応。
- **プライバシーと安定性の強化**：API キー・チャット履歴・個人データ・プログラム一覧をプリセットではなくローカルデータベースに保存。**Log Requests** は既定オフ、ピン留め記憶の削除保護、スケーリング画面でのドラッグ不具合や長文貼り付けフリーズ等を修正。
- **Seedling 1.0.0（初回リリース・独立パッケージ）**：設定上は**ユイのコアの奥に眠る The Seed の権限**であり、パッケージを導入することで目覚めます。ユイに頼むかワークベンチから QML デスクトップウィジェットを作成し、サンドボックスと安全チェック（プレーンテキスト描画・ホストごとの通信許可）を経てプレビュー後に保存できます。

### 導入・アップデート時の注意
- **データ引き継ぎ**：1.1.0 からの更新では設定と記憶がそのまま保持され、API キーと個人データは初回起動時に自動でローカルデータベースへ移行されます。
- **新しい既定人格**：人格プロンプトを編集していない場合、**Cardinal System → Personality → MHCP Profile** で `MHCP001` を選ぶと新しい既定人格に切り替えられます。
- **Seedling の導入**：旧内蔵ウィジェットラボは廃止され、独立パッケージ **Seedling 1.0.0** に置き換わりました。
- **一部ツールの保留**：Boss Raid・Alarm・Quest Log・Sword Skills は独立プラグイン化まで一時非表示となります（既存データは保持されます）。
