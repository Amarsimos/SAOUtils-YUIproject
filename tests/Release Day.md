# 1.2.0 发布当天清单（Release Day）

> **重要**：仅在用户明确说「发布」后，由 **Claude（主导）** 在主工作区执行以下步骤。未获用户明确要求前，不合并 `main`、不打标签、不 `push`。

> **现状（2026-12-23 核对）**：GitHub 上的 `main` 已经包含 1.2.0 的代码。2026-12-16 用户在 GitHub 上合并了 PR #1（`release/1.2.0` → `main`，到 `ddf0942`）。
> 本地 `main` 还停在 1.1.0，所以第 2 步要先同步。GitHub 上还没有任何标签，也没有发布页。

---

## 1. 发布前最终核对
- [ ] 确认 `tests/Release Test Checklist.md`（包括 K「用安装包安装」和 L「从 1.1.0 升级」）与 `tests/Link Test Checklist.md` 中所有必测项均已由用户在 SAO Utils 里实测通过。
- [ ] 确认 `release/1.2.0` 工作区干净（`git status` 无未提交改动），且变更日志日期（`com.amarsimos.widget.yui/README`、`com.amarsimos.widget.seedling/README.md`、`Release Notes 1.2.0.md`）与实际发布日期一致。
- [ ] 运行测试确认全部通过：
  ```powershell
  node tests/check_deploy.js
  node tests/yui/test_yui.js
  ```

## 2. 合并到 `main` 并打标签
- [ ] 先把本地 `main` 同步到 GitHub 的 `main`（只允许快进，不改写历史）：
  ```powershell
  git fetch origin
  git switch main
  git merge --ff-only origin/main
  ```
- [ ] 以 `--no-ff` 合并 `release/1.2.0`，带上 PR #1 之后的提交（2026-12-23 试合并过，没有冲突）：
  ```powershell
  git merge --no-ff release/1.2.0 -m "Release v1.2.0 (MHCP-YUI 1.2.0, Seedling 1.0.0)"
  ```
- [ ] 打上发布标签 `v1.2.0`：
  ```powershell
  git tag -a v1.2.0 -m "MHCP-YUI 1.2.0 & Seedling 1.0.0"
  ```

## 3. 从标签打包 `.nvg`（必须在 PowerShell 中执行）
> **注意**：不要在 Git Bash 中运行，Git Bash 的 `tar` 会导致打包失败。

- [ ] 在 **PowerShell** 中从 `v1.2.0` 标签打包。打包脚本只在 `dev` 分支上（`release/1.2.0` 和标签里没有），
  所以在 dev 工作区 `wt-dev` 里运行，用参数指定要打包的标签：
  ```powershell
  Set-Location D:\ShimotsukiGen\002_Self\002_SAOUtils\wt-dev
  node tests/build_release.js v1.2.0 --out <输出目录>
  ```
  脚本用 git 按标签取文件，不会带上工作区或部署目录里的任何东西。
  `.nvg` 是 Zip 压缩包，里面的文件直接放在最外层（`package.json`、`qml/` 等），**不套插件文件夹**：
  SAO Utils 的 SDK 教程（`sao-utils-sdk-doc/tutorial-starter-2.html`「制作 NVG 扩展包」）要求这样，多套一层会解压失败。
  2026-12-23 从 `release/1.2.0` 试打包：MHCP-YUI 1.2.0（71 个文件）与 Seedling 1.0.0（35 个文件），
  检查通过；"盘符路径（通用）"那条 info 是代码里的示例路径，不影响发布。

## 4. 逐项检查生成的 `.nvg`
- [ ] 使用 `tar -tf <文件名>.nvg` 检查两个插件包（MHCP-YUI 1.2.0 与 Seedling 1.0.0）：
  - [ ] `package.json` 在压缩包最外层，没有 `com.amarsimos.widget.*` 这一层文件夹；
  - [ ] 无用户数据、无本地数据库、无 `.env` / API Key / 密钥文件；
  - [ ] 无 `tests/`、无 `tts/`、无 `voice/`、无 `web/live2d` 等未发布或开发用目录；
  - [ ] `package.json` 版本号正确（MHCP-YUI 为 `1.2.0`，Seedling 为 `1.0.0`）；
  - [ ] `Locales/` 下的 `.qm` 翻译文件完整（`zh.qm`、`ja.qm`）。
- [ ] 最终的两个包至少实际安装一次（测试清单 K1、K2），确认能装上。

## 5. 将 `release/1.2.0` 合回 `dev`
- [ ] 在 `wt-dev` 工作区（`dev` 分支）执行：
  ```powershell
  git merge release/1.2.0
  ```
- [ ] 确认 `dev` 上没有被覆盖掉 1.2.0 之后的新功能，且 `node tests/check_deploy.js` 通过。

## 6. 推送与发布页（仅在用户明确要求时执行）
- [ ] 用户未要求时不 `git push`。收到明确要求后推送 `main`、`release/1.2.0`，以及标签 `v1.2.0` 和 `v1.1.0`（`v1.1.0` 以前没有推过）：
  ```powershell
  git push origin main release/1.2.0 v1.2.0 v1.1.0
  ```
  **不推 `dev`**：仓库是公开的，`dev` 里有 1.3.0 的内容（重生场景、2.5D 模型），以及许可还没确认的 Cubism 库。其他开发分支也不推。
- [ ] 建 GitHub 发布页并上传两个 `.nvg`（根目录 README 写了可以从 releases 下载安装包）：
  ```powershell
  gh release create v1.2.0 --verify-tag --title "MHCP-YUI 1.2.0 & Seedling 1.0.0" --notes-file "Release Notes 1.2.0.md" "<输出目录>\com.amarsimos.widget.yui-1.2.0.nvg" "<输出目录>\com.amarsimos.widget.seedling-1.0.0.nvg"
  ```
- [ ] Steam 创意工坊（由用户在 SAO Utils 里操作：创意工坊 → 我的工坊 → 「+」添加物品 → 导入扩展包）：
  - 导入时选的是**扩展包目录**。**不能选 SAO Utils 的 `Packages` 里的文件夹**：那里有运行时文件和个人文件
    （`find-*.txt`、自己放的 Live2D 模型、旧 QML、Seedling 的 `paused.txt` / `running-*.txt`），会一起传上去。
  - Claude 先把两个 `.nvg` 各解压到一个干净的文件夹，用户导入时选这两个文件夹：
    ```powershell
    $out = "<输出目录>"
    foreach ($p in "com.amarsimos.widget.yui-1.2.0", "com.amarsimos.widget.seedling-1.0.0") {
        $dir = Join-Path $out ("workshop\" + ($p -replace "-\d+\.\d+\.\d+$", ""))
        New-Item -ItemType Directory -Force $dir | Out-Null
        tar -xf (Join-Path $out "$p.nvg") -C $dir
    }
    ```
  - 每个物品要一张封面图，不能超过 1 MB（由用户准备）。
  - 物品说明用根目录 `Release Notes 1.2.0.md` 的内容。
