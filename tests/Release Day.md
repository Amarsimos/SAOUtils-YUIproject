# 1.2.0 发布当天清单（Release Day）

> **重要**：仅在用户明确说「发布」后，由 **Claude（主导）** 在主工作区执行以下步骤。未获用户明确要求前，不合并 `main`、不打标签、不 `push`。

---

## 1. 发布前最终核对
- [ ] 确认 `tests/Release Test Checklist.md` 与 `tests/Link Test Checklist.md` 中所有必测项均已由用户在 SAO Utils 里实测通过。
- [ ] 确认 `release/1.2.0` 工作区干净（`git status` 无未提交改动），且变更日志日期（`com.amarsimos.widget.yui/README`、`com.amarsimos.widget.seedling/README.md`、`Release Notes 1.2.0.md`）与实际发布日期一致。
- [ ] 运行测试确认全部通过：
  ```powershell
  node tests/check_deploy.js
  node tests/yui/test_yui.js
  ```

## 2. 合并到 `main` 并打标签
- [ ] 切换到 `main`，以 `--no-ff` 合并 `release/1.2.0`：
  ```powershell
  git switch main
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
  2026-12-15 已用同样方法从 `release/1.2.0` 试打包：MHCP-YUI 1.2.0（71 个文件）与 Seedling 1.0.0（35 个文件），
  检查通过；"盘符路径（通用）"那条 info 是代码里的示例路径，不影响发布。

## 4. 逐项检查生成的 `.nvg`
- [ ] 使用 `tar -tf <文件名>.nvg` 检查两个插件包（MHCP-YUI 1.2.0 与 Seedling 1.0.0）：
  - [ ] 无用户数据、无本地数据库、无 `.env` / API Key / 密钥文件；
  - [ ] 无 `tests/`、无 `tts/`、无 `voice/`、无 `web/live2d` 等未发布或开发用目录；
  - [ ] `package.json` 版本号正确（MHCP-YUI 为 `1.2.0`，Seedling 为 `1.0.0`）；
  - [ ] `Locales/` 下的 `.qm` 翻译文件完整（`zh.qm`、`ja.qm`）。

## 5. 将 `release/1.2.0` 合回 `dev`
- [ ] 在 `wt-dev` 工作区（`dev` 分支）执行：
  ```powershell
  git merge release/1.2.0
  ```
- [ ] 确认 `dev` 上没有被覆盖掉 1.2.0 之后的新功能，且 `node tests/check_deploy.js` 通过。

## 6. 推送与发布页（仅在用户明确要求时执行）
- [ ] 用户未要求时不 `git push`；收到明确要求后再推送 `main`、`dev` 与 `v1.2.0` 标签。
- [ ] 使用根目录 `Release Notes 1.2.0.md` 的内容更新 GitHub Releases 与 Steam 创意工坊说明。
