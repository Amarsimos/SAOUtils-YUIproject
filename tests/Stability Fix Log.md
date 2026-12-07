# 1.2.0 稳定性测试修改记录

稳定性测试期间，`dev` 上每一处小修改都在这里记一行，和代码放在同一个提交里（要找提交，对这一行用 `git blame`）。
起点是 2026-12-05 的 `dev`（`1e7e185`）；这之前的修改见 `git log`。

- 只记 `dev` 上的修改。`feature/live2d`、`feature/voice` 等功能分支不记在这里。
- 给用户看的更新说明仍然写在各插件的 `README` 里，这份只给开发和复测用。
- 「复测」一栏在 SAO Utils 里实测通过后填日期；没法实测的写明原因。

| 日期 | 问题（怎么发现的） | 改了什么 | 涉及文件 | 复测 |
| :-- | :-- | :-- | :-- | :-- |
| 2026-12-05 | 发布准备：Seedling 这次一起发布，插件信息比结衣的少，也没有本地化 | 版本 0.1.0 → 1.0.0；标题、说明、挂件名补上 `zh_TW` 和 `ja`（参考官方插件的四种语言）；说明加 1.0.0 功能列表和 AI 代码的提醒；加 `bugs` 联系方式 | `com.amarsimos.widget.seedling/package.json` | |
| 2026-12-05 | 发布准备：结衣的插件信息还是 1.1.0，没有 1.2.0 的说明，只有英文和简体中文 | 版本 1.1.0 → 1.2.0；说明加 1.2.0 功能列表（11 条，取自更新日志）；标题、说明、动作 / 数据 / 两个预设的名称补上 `zh_TW` 和 `ja`；旧版本的说明不变 | `com.amarsimos.widget.yui/package.json` | |
| 2026-12-07 | 发布前安全审查：`<<find:>>` 的搜索词只去掉了引号，`&` `\|` `%` 进了 `cmd /c` 命令行，实测 `a&echo …` 会执行后面的命令（需要 Full 权限并打开 Search Files） | 搜索词去掉 `" & \| < > ^ % !`、不可见字符和开头的 `-` `/`，最长 120 字（`Yui.findQuery`）；拼命令行时再清理一次；工具调用走同一处 | `yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前安全审查：`<<launch:>>` 接受 `..` 路径段、网络路径和不可见字符，确认框里看到的程序和实际启动的可以不一样 | 这几类目标不再接受，最长 260 字（`Yui.launchTarget`） | `yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前安全审查：`<<forget:的>>` 这样很短的值会删掉所有包含它的记忆（置顶的也删，不确认）；很短的 `<<memory:>>` 会把更长的记忆覆盖掉 | 「包含」只在较短的一方至少 4 个字、且不短于另一方三分之一时才算同一条；一个 forget 标签最多删 3 条，置顶的不删并在回复下提示；已被更长记忆包含的内容不再覆盖旧文字 | `yui.js`、`main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前安全审查：粘贴上万字的中文或日文会卡住 SAO Utils（取关键词按长度平方增长），这条消息进回忆日志后之后每次发送都可能再卡 | 关键词去重改成查表（10 万字 3 毫秒），只取文字的前 4000 字 | `yui.js` | |
| 2026-12-07 | 发布前安全审查：Log Requests 默认开，完整请求（记忆、生日、心情、聊天）进日志，也进了 SAO Utils 的崩溃转储；用户决定默认关 | Log Requests 改为打开才记录；服务器报错的正文只留前 300 字、压成一行（聊天和日志里都是） | `main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前安全审查：SAO Utils 的 `importData` 把现有记忆整体替换（数据库是所有结衣挂件共用的），从旧预设添加结衣会丢掉现在的记忆 | 改成和文件导入一样的合并（已有的跳过，只加新的） | `main-stand.qml` | |
| 2026-12-07 | 发布前安全审查：Tools 模式下媒体命令没有上限；保存记忆失败（磁盘满、数据库被锁）后结衣一直停在「思考中」 | 工具调用的媒体命令和标签一样最多 5 条；保存失败时记日志、在回复下提示，不再卡住 | `main-stand.qml` | |
| 2026-12-07 | 发布前安全审查：回忆日志的说明写着「从不发给 AI」，实际 Log Recall 默认每次带 3 条旧聊天 | 两处说明改成写明 Log Recall 会发送相关的旧消息、设为 0 可关闭（源字符串变了，译文待 Antigravity 更新） | `YuisHeart.qml`、`ConsoleMemories.qml` | |
| 2026-12-07 | 发布前安全审查：Server Address 在 Advanced 关闭时隐藏，但保存过的自定义地址照样生效，Key 和聊天会发到看不见的地址 | 保存的地址不是该服务器自己的地址时，这一项始终显示 | `CardinalSystem.qml` | |
| 2026-12-07 | 发布前安全审查：Tools 模式下动作标签和回复下的提示按富文本显示，工具参数里的 `<img>` 会让界面去加载远程图片 | 两处文字设为纯文本 | `MessageWindow.qml` | |
| 2026-12-07 | 发布前安全审查：Seedling 的安全检查禁了 `.parent`，但 `root["parent"]`、读 `root.anchors.fill` 都能通过，AI 写的挂件可以爬出沙盒；同步 XHR 也能通过 | 方括号里的 `parent` 和点号一样拒绝；`anchors.fill` / `anchors.centerIn` 只能作绑定或赋值目标，不能读；`open()` 第三个参数只能省略或写 `true`（Codex）。别名、解构、`Object.values` 等写法还没堵，另派 | `seedling/qml/safety.js`、`tests/seedling/test_seedling_safety.js` | |
| 2026-12-07 | 发布前审查：Seedling 把模型回复按段落去重时也处理了代码，第二个相同的代码块（分隔线、占位块）被删掉 | 去掉思考内容和段落去重分开，代码和 SEARCH/REPLACE 块不再去重（Codex） | `seedling/qml/writer.js`、`tests/seedling/test_seedling_writer.js` | |
| 2026-12-07 | 发布前安全审查（第二轮）：给 `anchors` 起别名、解构、`with`、`Object.values / entries / assign / getOwnPropertyDescriptor` 仍能拿到挂件外面的对象（在 Qt 5.15 的 QML 里实跑确认这些函数会返回上一层对象） | `anchors` 只能作绑定名、赋值目标或读数值成员；拒绝 `with` 和 `Object` 的枚举 / 复制类方法（保留 `Object.keys`）；拒绝 `ListView.view` 等附加属性；给模型的规则同步（Codex）。`JSON.stringify` 的回调、通过 id 取附加属性还没堵，另派 | `seedling/qml/safety.js`、`writer.js`、`tests/seedling/test_seedling_safety.js` | |
| 2026-12-07 | 发布前安全审查（第三轮）：`JSON.stringify(root, 回调)` 在 Qt 5.15 的模拟宿主里一次调用就读到了宿主的密钥；通过 id 取附加属性（`root.ListView.view`）、拖放事件的拖动源、`parentChanged` 也能给出外面的对象 | `JSON.stringify` 只允许一个参数或 `null` 加字面量缩进；附加属性里会返回对象的成员、附加类型当值、拖放的 `source` / `Drag.target` 读取、`parentChanged` 都拒绝；给模型的规则同步（Codex）。`StackView` 按地址加载 QML、富文本里的 `<img>` 联网还没堵，另派 | `seedling/qml/safety.js`、`writer.js`、`tests/seedling/test_seedling_safety.js` | |
| 2026-12-07 | 发布前安全审查：API Key 存在挂件设置里，SAO Utils 会把设置原样复制进预设（My Widgets）和分享出去的配置，分享结衣等于分享 Key；保存的聊天记录同样在设置里 | 新增 Local Vault（本机数据库里的 `vault` 表）：Key 按服务商存在里面，所有结衣挂件共用；聊天记录按挂件各存一份（设置里只留一个随机槽位名）。启动时把设置里的 Key 和聊天搬过去并从设置里清掉（保险库里已有的 Key 优先）；数据库打不开时照旧留在设置里。Cardinal System 和 Seedling 的连接都改走保险库 | `yui/qml/main-stand.qml`、`CardinalSystem.qml`、`yui.js` | |
| 2026-12-07 | 发布前安全审查：`exportData()` 把结衣之心的全部记忆写进预设，分享预设会把记忆一起带走 | 预设不再带任何记忆（记忆留在本机数据库，换电脑用结衣之心里的 Export / Import）；`importData()` 仍能读旧预设里带的记忆并合并 | `yui/qml/main-stand.qml` | |
| 2026-12-07 | 发布前审查：Cardinal System 的 Link Start! 测试把完整的 system（心核、记忆、心情、歌曲、天气、Log Recall）发给正在测试的服务器，而测试的往往是还不信任的地址 | 测试只发人格和「你好」（`rawSystem` + `textOnly`） | `yui/qml/CardinalSystem.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：日志不管 Log Requests 开没开都抄一份到 SAO Utils 的控制台；带 `?key=` 或 `用户:密码@` 的服务器地址原样写进日志 | 只在 Log Requests 打开时抄到控制台；日志里的地址遮掉密码和 key 的值（`Yui.maskedEndpoint`） | `yui/qml/main-stand.qml`、`yui.js` | |
| 2026-12-07 | 发布前审查：歌名、歌手、天气文字原样进提示词，网页视频的标题可以伪造「（系统提示：……）」 | 进提示词前压成一行、去掉标签括号和书名号、全角括号换半角、限制长度（`Yui.outsideText`） | `yui/qml/main-stand.qml`、`yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：一次回复可以写任意多、任意长的记忆；导入文件里的记忆不限条数和长度，2000 条要卡十几秒 | 每次回复 core / memory / forget 各最多 5 个，每条一行、最长 300 字；导入最多 2000 条、每条 1000 字；比较相似度时关键词只算一次（2000 条约 2.5 秒，结果与原算法逐对比较一致） | `yui/qml/main-stand.qml`、`yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：关掉 Now Playing 后 Say Again 仍补发歌名；Recalled Memories 设 0 时 Spontaneous Talk 仍拿旧记忆当话题；关掉 Daily Mood 后 Weekly Report 仍带心情记录 | 三处都跟随各自的开关 | `yui/qml/main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：Forget Everything 后 Through Yui's Eyes 的画像和旧版本留在设置里的记忆副本还在；文件搜索的结果文件留在插件目录里直到下次搜索 | Forget Everything 同时清掉画像和设置里的旧副本（备份文件照旧保留）；搜索结果读完就把文件清空 | `yui/qml/main-stand.qml` | |
| 2026-12-07 | 发布前审查：确认框开着时清空聊天，回答会落到别的消息上；同一个动作开两个确认框可以执行两次 | 回答只对原来那条、仍在等待的动作有效；`runAction` 只执行状态为 pending 的动作 | `yui/qml/main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：`<<open:>>` 的地址很长或写成 `https://可信站@恶意站/` 时，确认框里看不出真正要去哪 | 这类地址在确认框里另起一行显示实际站点（`Yui.urlHost`） | `yui/qml/main-stand.qml`、`yui.js` | |
| 2026-12-07 | 发布前审查：结衣主动说话（问候、Spontaneous Talk）时没人在电脑前，回复里的 `<<seedling:>>` 会直接开始写挂件，白名单里的程序会不问就关 | 主动说话的回复不启动 Seedling，关程序一律先问 | `yui/qml/main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：快捷回复的文字是模型写的，点一下 `/console`、`System Call…` 会被当成命令执行；过滤「请结衣操作电脑」的句子只认中文 | 点击快捷回复只作为消息发送；过滤补上英文、日文的祈使句和命令样式的句子 | `yui/qml/main-stand.qml`、`yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：Immortal Object 名单缺少 `NERvSDK.exe`、`SAO Workshop.exe`、`sihost.exe`、`ctfmon.exe`、`conhost.exe` 等，关掉会让桌面或 SAO Utils 出问题 | 名单补上这些进程（共 16 个） | `yui/qml/yui.js` | |
| 2026-12-07 | 发布前审查：回复里出现半个 emoji（被截断的代理对）时 `encodeURIComponent` 抛错，回复处理中断，结衣一直处于忙碌；Seedling 的 `write` 启动就出错时同样卡住 | 编码前去掉落单的代理字符（`Yui.encodeText`）；`write` 出错时清掉任务状态并报失败 | `yui/qml/main-stand.qml`、`yui.js` | |
| 2026-12-07 | 发布前审查：回复在标签中间被截断时，聊天里会露出 `<<emotion:hap` 这样的半个标签 | 结尾没写完的标签不显示（只认已知标签的开头，`1 << n` 之类不受影响） | `yui/qml/yui.js`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前审查：生日或相遇日是 2 月 29 日时，平年永远不会庆祝，倒计时也差一天 | 平年按 2 月 28 日算（庆祝和倒计时一致） | `yui/qml/yui.js`、`main-stand.qml` | |
| 2026-12-07 | 发布前审查：每日备份只在启动时做，SAO Utils 一直开着跨过午夜就没有当天的备份；电脑休眠的几个小时被算成「连续使用电脑」 | 运行中每小时检查一次当天备份；超过 5 分钟没有心跳就视为休眠过，连续使用时间重新计 | `yui/qml/main-stand.qml` | |
| 2026-12-07 | 发布前审查：输入框可以粘贴任意长的文字，整段发给 AI 并留在之后每次请求的上下文里 | 一条消息最多发前 8000 字，超出时提示一句（新增一条界面文字，中文、日文已由 Antigravity 翻译） | `yui/qml/main-stand.qml`、`Prompt Rules.md` | |
| 2026-12-07 | 发布前安全审查：生日、相遇日、备份路径和 es.exe 路径（含 Windows 用户名）、旧版本留下的记忆副本，以及上次聊天时间、专注记录、Col 账本、关怀学习、跟进状态等使用痕迹都在挂件设置里，分享预设时会一起带走 | 新增「私有值」：这些按挂件存在 Local Vault（`<名字>:<槽位>`），所有读写改走 `privateValue` / `setPrivate`；启动时把设置里的值搬过去并从设置里删掉（`= undefined`；设置里的值较新，优先）；数据库打不开时照旧用设置。Mental Health Counseling 的 Bond 页改为绑定一个读写 Vault 的 QtObject。画像和操作记录等 Codex 改完 Console 页面再搬 | `yui/qml/main-stand.qml`、`MentalHealthCounseling.qml`、`SystemAuthority.qml`、`tests/Deferred Fixes.md` | |
| 2026-12-07 | 发布前安全审查（第四轮）：Seedling 的检查是黑名单，`StackView` 按地址加载 QML、富文本里的 `<img>` / `@import` 在 Network 关闭时联网、`paste` 读剪贴板、`nextItemInFocusChain` 走出挂件都能通过 | 改成白名单：只允许 6 个模块和列出的类型；含 `http(s)://` 的字符串一律算联网，`<img`、`@import`、`url(` 拒绝（拼接、转义、模板字符串、`replace` 拼出来的也拒绝）；拒绝 `paste`、`nextItemInFocusChain`；给模型的规则同步（Codex）。我用 5 组探针复查：第三轮 66/66 如愿，第四轮危险项全部拒绝。`Qt.atob`、只用数字的 `String.fromCharCode`、`decodeURIComponent` 解码出来的 `<img` 仍能通过，另派第五轮 | `seedling/qml/safety.js`、`writer.js`、`tests/seedling/test_seedling_safety.js` | |
| 2026-12-07 | 发布前审查：Seedling 的联网许可是全有或全无，允许一次后挂件改成访问任何网站都不再问 | 许可绑定到代码里写出的主机名（含端口），代码出现新主机时再问；旧的 `allow_network: true` 迁移后照常联网（Codex） | `seedling/qml/SeedlingWidget.qml`、`Workbench.qml`、`safety.js` | 需在 SAO Utils 里确认 |
| 2026-12-07 | 发布前审查：AI 写的挂件渲染时卡死，SAO Utils 重启后会再次渲染再次卡死；巨大的 model、循环里增长的列表、非法 Timer interval 没有限制 | 渲染前写标记，上次没渲染完就暂停并提示「再试一次」；model 大小、循环增长和 interval 加上限（Codex） | `seedling/qml/SeedlingWidget.qml`、`props.js`、`safety.js` | 需在 SAO Utils 里确认 |
| 2026-12-07 | 发布前审查：`@keep` 保存的数据超长时被悄悄截断；声明改名或改类型后旧数据悄悄丢失 | 提高字符上限，超限不再截断而是提示；恢复不了的数据在问题列表里说明（Codex） | `seedling/qml/SeedlingWidget.qml`、`props.js`、`tests/seedling/test_seedling_props.js` | |
| 2026-12-07 | 发布前审查：Seedling 设置数据库打不开时递归调用到崩溃，坏记录读不过去；工作台恢复的尺寸可能超出屏幕；生成中关掉再打开工作台 Stop 失效；忙碌时点 Generate 清空输入；Yui 重连后 `@yui` 状态刷新慢；慢速持续返回的请求 4 分钟后误判超时；System Console 记忆页编辑时缓存刷新会丢草稿、空白保存会覆盖原文 | 逐项修复：数据库失败不递归、跳过坏行；尺寸按所在屏幕收；Stop 状态跟着任务走；忙碌时保留输入；重连后立即刷新；超时按收到的数据续期，最终超时说明原因；草稿跨刷新保留、空白不保存（Codex） | `seedling/qml/link/Bench.qml`、`Workbench.qml`、`api.js`、`yui/qml/ConsoleMemories.qml`、`tests/seedling/test_seedling_api.js` | 需在 SAO Utils 里确认 |
| 2026-12-07 | 发布前安全审查：Through Yui's Eyes 的画像（根据全部记忆写的用户描述）和最近 50 条代行操作（打开过的网址、搜过的文件、关过的程序）还在挂件设置里 | System Console 的两页改读挂件属性后（Codex），两项也改成私有值存进 Local Vault，启动时自动搬走 | `yui/qml/main-stand.qml`、`tests/Deferred Fixes.md` | |
| 2026-12-07 | 发布前安全审查：System Authority 的三个程序名单（不问就关的白名单、Immortal Objects 里自己加的、问过不再问的）在挂件设置里；别人的预设带着白名单时，导入后结衣关这些程序不会先问 | 三个名单也改成私有值存进 Local Vault，启动时自动搬走；预设不再带它们（用户：这是个人化的数据） | `yui/qml/main-stand.qml`、`SystemAuthority.qml`、`tests/Deferred Fixes.md` | |
| 2026-12-07 | 发布前安全审查（第五轮）：Network 关闭时，用 `Qt.atob`、只用数字的 `String.fromCharCode`、`decodeURIComponent`，或按下标从字母表里拼出来的 `<img src=http…>` 放进 Text，会被当成富文本去联网 | `Text`、`Label`、`TextEdit`、`TextArea` 的文字只要不是单个字面量，就必须设 `textFormat: Text.PlainText`；`CheckBox`、`RadioButton`、`Switch`、`GroupBox` 的计算文字要放进 PlainText 的 `contentItem` / `label`；拒绝上述解码函数；Network 开启时字面量富文本里的图片按主机询问；模板、模型规则同步（Codex，Qt 5.15 实跑确认哪些控件会联网）。我复查：解码、字母表、Repeater 都已拒绝，内置模板都能通过。用 Binding、State、在代码里赋 `text` / `textFormat`、`append` / `insert`、别名把文字写进去的 11 种写法仍能通过，另派第六轮 | `seedling/qml/safety.js`、`templates.js`、`fakes.js`、`writer.js`、`tests/seedling/test_seedling_safety.js` | 需在 SAO Utils 里确认 |
