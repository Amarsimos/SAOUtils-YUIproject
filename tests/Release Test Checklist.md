# 1.2.0 发版前实机测试清单（2026-11-29）

在 SAO Utils 里逐项检查。Seedling 和结衣之间的接口另见 `Link Test Checklist.md`（A–E），这份不重复。
标 💬 的会用到你配置的 AI（花 token），其他不发请求。

先用 `cp.bat` 部署，重启 SAO Utils。

## F. 三种语言（SAO Utils 设置里切换语言，每种重启一次）

| # | 操作 | 应该看到 | 中 | 英 | 日 |
| :-- | :-- | :-- | :-- | :-- | :-- |
| F1 | 打开结衣的右键菜单和各设置窗口（Cardinal System、Equipment、System Authority、Mental Health Counseling、Yui's Heart、System Console） | 可见文字都是该语言；设置项名称一律英文；Thinking Depth 选项是 Off / Default / Low / Medium / High | | | |
| F2 | Cardinal System 的人格提示词（默认 profile） | 是该语言的人格文本 | | | |
| F3 | 💬 跟结衣说一句话 | 她用该语言回答 | | | |
| F4 | 聊天窗口的输入框、思考提示（「YUI is thinking」等）、动作提示（设提醒、记心情） | 该语言；思考那一行太长时换行，不被截断，跳动动画还在 | | | |
| F5 | Seedling 挂件的右键菜单、Seedling Settings、工作台、模板列表和模板说明 | 该语言 | | | |
| F6 | 💬 让 Seedling 写一个挂件 | 代码注释只有英文且很短；挂件里的可见文字和 SEEDLING-NOTE 是该语言 | | | |

## G. 弹窗（每个都不超过三行，没有被截断）

每种语言都看一遍，至少看英语和日语（最长）。

| # | 怎么弹出来 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| G1 | 移走所有 Seedling 挂件，让结衣做挂件 | 「要打开挂件库吗？/ 把 Seedling 拖到桌面上哦～」两行 | |
| G2 | Yui's Heart → 删除全部聊天记录 | 两行 | |
| G3 | Yui's Heart → 全部忘记（第二次确认） | 两行 | |
| G4 | 任一设置窗口 → Reset | 一行「Restore default settings?」 | |
| G5 | System Console → Memories → 删一条长记忆 | 问句 + 记忆前 30 个字和「…」 | |
| G6 | Seedling Settings → Reset；挂件设置 → Reset | 一行 | |
| G7 | 有 @keep 的 Seedling 挂件 → Clear Kept Data | 两行，不再列数据名 | |
| G8 | Seedling 的 Reset Disclaimer 后重新放挂件 | 免责声明两行 | |

## H. System Console 与彩蛋

| # | 操作 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| H1 | 新装（或清掉 `console_intro_done`）后启动结衣 | 只出一次 Cardinal System 的介绍消息，之后不再出 | |
| H2 | 输入框 | 占位文字最后是 `/help` | |
| H3 | 输入 `/help` | 出命令列表窗口：一行一个命令，每行有 Copy；点 Copy 后能粘贴 | |
| H4 | 命令列表窗口：点窗口外面；或鼠标移开等 5 秒 | 窗口关闭，有 SAO 的关闭动画和声音 | |
| H5 | 输入 `/console` | 打开 System Console，Status / Records / Memories / Operations 各页正常 | |
| H6 | 称呼设为爸爸时说「System Call, ...」放 Starburst Stream；称呼设为妈妈时放 Mother's Rosario；再反过来试 | 自己的剑技能用；不是自己的被结衣拒绝（看她的回复） | |
| H7 | Stacia 窗口 | 打开动画和其他信息窗口一致 | |

## I. 陪伴功能（日常使用中顺便观察）

| # | 操作 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| I1 | 💬 Mental Health Counseling → Weekly Report → 生成 | 写出这周的小结，存进列表，能删除 | |
| I2 | 打开 Weather 并设好城市，过一阵 | 天气变化时她偶尔提一句，不会每句都提天气 | |
| I3 | 跟她说一件明天要做的事，第二天、之后几天 | 当天打气、之后问一次结果；只在 08:00–22:00 | |
| I4 | 收起成水晶，放着让她说几句话，再打开聊天 | 气泡出现；未读的分隔线位置对（已知：启动后第一次打开前，多条未读只标在最后一条） | |
| I5 | 水晶的颜色 | 随 CPU / GPU / 内存负载变色，冰色和心形光晕正常 | |

## J. Seedling 的两个待确认问题

| # | 操作 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| J1 | Seedling Settings → Style Profile：新建、Save As、改名、删除、切换 | 都正常；内置的「SAO」不能删；重启后选中的 profile 还在 | |
| J2 | 在工作台写一段 `XMLHttpRequest` 读 `file:///C:/Windows/win.ini` 的代码（不开 Network） | 被安全检查拦下，不运行；记下提示文字 | |
| J3 | 在 SAO Utils 里复制一个已允许联网的 Seedling 挂件 | 记下：复制出来的那个是否也允许联网（文档里待确认） | |

## K. 用安装包安装（2026-12-23 补充，在另一台电脑上）

发布出去的是 `.nvg` 安装包，所以要用安装包装一次，不能只测 `cp.bat` 部署的版本。
安装包在 `D:\ShimotsukiGen\002_Self\002_SAOUtils\dist-1.2.0-rc1\`，内部结构是按 SDK 教程做的（文件直接在压缩包最外层），还没有实际装过。
先把那台电脑 `Packages` 里的 `com.amarsimos.widget.yui` 和 `com.amarsimos.widget.seedling` 两个文件夹删掉，或者换一台没装过的电脑。

| # | 操作 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| K1 | 安装 `com.amarsimos.widget.yui-1.2.0.nvg`，重启 SAO Utils | 安装时没有报错；挂件库里有 MHCP-YUI | |
| K2 | 安装 `com.amarsimos.widget.seedling-1.0.0.nvg`，重启 SAO Utils | 安装时没有报错；挂件库里有 Seedling | |
| K3 | 💬 把两个挂件拖到桌面，在 Cardinal System 里设好 AI，聊一句；再让结衣做一个挂件 | 都正常；Log 里没有报错 | |
| K4 | 把 SAO Utils 的语言切成中文、日文各看一眼 | 界面是该语言（翻译文件随安装包装上了） | |

装不上，或者挂件库里没有：记下提示文字和 Log 里相关的行。

## L. 从 1.1.0 升级（2026-12-23 补充）

发布说明里写了「从 1.1.0 更新后，原有设置与结衣之心记忆会自动保留；API Key 与个人数据会在首次启动时自动迁入本机数据库」，这里实测一遍。
1.1.0 的安装包：`D:\ShimotsukiGen\002_Self\002_SAOUtils\dist-1.2.0-rc1\upgrade-test\com.amarsimos.widget.yui-1.1.0.nvg`（从 `v1.1.0` 标签打的）。

| # | 操作 | 应该看到 | 结果 |
| :-- | :-- | :-- | :-- |
| L1 | 💬 在一台没装过结衣的电脑上（或先删掉 `Packages` 里的结衣文件夹）安装 1.1.0；放一个结衣，在 Cardinal System 里填好 AI 服务和 API Key，聊几句；在 Yui's Heart 里加两三条记忆 | 1.1.0 正常工作 | |
| L2 | 不删任何东西，直接安装 1.2.0 的包，重启 SAO Utils | 结衣还在桌面上，位置和大小不变；Log 里没有报错 | |
| L3 | 打开 Cardinal System | AI 服务和模型还是原来的；Access Key 不用重新填 | |
| L4 | 💬 聊一句 | 能正常回答（Key 已经自动搬进本机数据库） | |
| L5 | 打开聊天窗口和 Yui's Heart | 升级前的聊天记录和记忆都还在 | |
| L6 | Cardinal System → Personality → MHCP Profile | 能选 `MHCP001` 切到新版人设（发布说明里写了这一步） | |

## M. 最后

- 结衣、Seedling 的 Log 里没有报错（`Error`、`TypeError`、`ReferenceError`）。
- 跑完 `Link Test Checklist.md` 的 A–E（还没填结果的那些）。

有哪一项不对：记下编号和语言；有 Log 的话附上相关的行。
