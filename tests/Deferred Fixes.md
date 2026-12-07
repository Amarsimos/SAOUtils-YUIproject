# 留待之后处理的修复

发布前审查（2026-12-07）里**没有做**的项目，记在这里，之后逐条处理。做完一条就从这里删掉，并在 `Stability Fix Log.md` 里加一行。

每条写清楚：是什么问题、为什么当时没做、动手前需要什么。

---

## 一、设置里仍随预设走的个人数据

API Key 和保存的聊天已经搬进本机数据库（Local Vault，见 `Stability Fix Log.md` 2026-12-07）。下面这些**还在挂件设置里**，分享预设或配置时仍会带出去。

| 设置项 | 内容 | 处理办法 | 卡在哪 |
|---|---|---|---|
| `heart_portrait` | Through Yui's Eyes：结衣根据全部记忆写的用户画像 | 搬进 Local Vault | 等 Codex 把 `ConsoleMemories.qml` 改成读 `yui.heartPortrait`（已派发），合并后只需改 `main-stand.qml` 的读写 |
| `operation_log` | 最近 50 条代行操作（打开过的网址、搜过的文件、关过的程序） | 搬进 Local Vault | 同上，等 `ConsoleOperations.qml` 改成读 `yui.operationLog` |
| `yui_heart` | 旧版本（数据库之前）留下的记忆副本，迁移后一直留作备份 | 确认数据库和每日备份正常后清掉 | 需要用户确认：清掉后这份旧备份就没了（数据库和 `heart-backup-*.json` 里仍有） |
| `yui_heart_entries` | 数据库打不开时的记忆存放处 | 数据库可用时清空 | 同上，一起处理 |
| `player_birthday`、`meeting_day` | 生日、相遇日 | 搬进 Local Vault，或导出时剔除 | 这两项是「设置」（用户在 Yui's Heart 里填的），搬走后要在设置窗口里改读写；需要用户决定预设是否应该带 |
| `heart_backup_path`、`es_path` | 本机绝对路径（含 Windows 用户名） | 搬进 Local Vault | 改动小，但两处都有设置窗口在读，要一起改 |
| `raid_log`、`col_ledger`、`care_*`、`last_active`、`followup_stages`、`chat_hooks_used` | 使用痕迹：专注记录、token 账本、作息统计、上次聊天时间 | 搬进 Local Vault | 数量多，逐项改；敏感度比上面低 |
| `personas`、`system_prompt`、`user_title` | 自己写的人格、称呼 | **保留**（预设本来就是为了带这些） | 无需处理，只是提醒：自己写的人格里如果有个人信息，会随预设走 |

**现在分享预设前的做法**：见本文最后「分享预设前的检查」。

## 二、Local Vault 的收尾

- **聊天槽位不会回收**：每个挂件的聊天存在 `chat_history:<槽位名>` 下，删掉挂件后这一行还留在数据库里。可以在 Forget Everything 或一个新的「清理」按钮里删掉不再使用的槽位；需要先确定「不再使用」怎么判断（数据库里没有挂件列表）。
- **同一个预设放两个挂件**：两个挂件会拿到同一个槽位名，互相覆盖保存的聊天（后写的赢）。可以在 `widgetAdded()` 里重新生成槽位名；需要在 SAO Utils 里确认这个信号在「从预设添加」时会触发。
- **数据库打不开时**：Key 和聊天照旧留在设置里（会随预设走）。只在日志里写了一行，界面上没有提示。

## 三、需要在 SAO Utils 里看过才能改的

- **确认框的结果判断**：`messageBox` 的结果只有 `false` / `0` 算取消，其他都算确定（「放行」而不是「拒绝」）。要知道点 OK 时到底返回什么才能反过来写。需要：打开 Log Requests，让结衣打开一个网页，点 OK，把日志里 `messageBox resolved, result=` 那一行发过来；再点一次 Cancel，同样发过来。
- **窗口尺寸限制**：`YuisHeart.qml`（高 1008）、`CardinalSystem.qml`（高 930）、`SystemAuthority.qml`（高 720）在 768 高的屏幕上会超出屏幕；`YuiView.qml`、`SystemConsole.qml` 的最小尺寸也没有按屏幕收。改法是用 `Screen.desktopAvailableHeight` 限制初始高度，但项目里从没用过 `Screen`，不确定 SAO Utils（Qt 5.13）的窗口里它什么时候有值。需要：先做一个只打日志的试验版，确认数值正常再改。

## 四、改动面较大，冻结期没动的

- **启动时网络还没通的问候**：开机自启时登录问候的请求会失败，聊天里出现一条错误消息。要加「失败后过一会儿重试一次、期间不显示错误」的逻辑，会碰到 `startReply` 的错误处理。
- **Weekly Report 失败后的重试**：现在靠关怀调度自然重试（`report_week` 没写入就一直算到期），没有次数上限，也没有退避。服务器长期不可用时每个关怀时段都会试一次（失败的请求不花钱，但会占用结衣的开口机会）。

## 五、按设计保留，说明原因

这些在审查里被提出来，判断后**不改**：

- **聊天列表（`chatModel`）不裁剪**：只在保存时取最后若干条，内存里的列表一直增长。裁剪会让消息下标变化，而动作确认、Seedling 进度消息都按下标找消息，风险大于收益（一次会话几千条消息才会有感觉）。
- **流式回复每个分片都重新解析全文**：分片多、回复长时开销是平方级的。实际回复长度有 token 上限，测不出卡顿。
- **XHR 跟随重定向**：服务器地址被重定向到别处时 Key 会跟着发过去。Qt 5.13 的 QML XHR 不能关掉重定向；地址是用户自己填的。
- **`YuiData` 对其他插件可见**：SAO Utils 的数据源机制如此，同一进程里的插件本来就有全部权限。
- **聊天回复的段落去重（`cleanReply`）**：会删掉回复里重复的段落（小模型常整段重复）。Seedling 的代码已经不走这条路；聊天里保留。

## 六、仓库和发布相关（等用户发话）

- **`feature/live2d-wings`**：Codex 误在上面合并了 `dev` 并提交（`14af625`、`ddbb951`、`79167c6`），需要的两个提交已经挑到 `dev`。分支本身怎么收拾等用户决定，**不删分支**。
- **`feature/voice-launcher`、`test/live2d-voice`**：未推送，里面有一处本机绝对路径；推送前要改掉。
- **发布包**：只从 git 生成（`git archive`），不从部署目录或工作区打包；生成后核对文件列表。部署目录里现在有 `find-*.txt`、第三方 Live2D 模型、`web/rig` 下的 PSD、旧 QML、Seedling 的 `paused.txt` / `running-*.txt`，都不能进包。
- **Seedling README 的发布日期**：发布当天填。
- **`AGENTS.md`**：Codex 现在的修复分支是 `Amarsimos/codex-fixes`，表里还写着 `Amarsimos/agent-codex`。
- **模板里的 `font.family`**（低）：Seedling 模板里有手绘文字没设字体。

---

## 分享预设前的检查

在第一节处理完之前，要把结衣的预设或配置发给别人时：

1. 用一个**新添加**的结衣挂件来做预设，不要用自己日常用的那个。
2. 不要在这个挂件上聊天、生成画像、填生日。
3. 导出后用文本编辑器打开预设文件，搜一下 `api_key`、`heart_portrait`、`operation_log`、`yui_heart`、自己的用户名，确认都没有。
