# Roam Power Template Hub 模板库

**别再到处翻模板了。输入 /Template Hub，搜索、预览、一次填好空，回车。你已有的 roam/templates 直接能用。**

![Roam Power Template Hub](https://raw.githubusercontent.com/dragonforce2010/roam-power-template-hub/main/docs/media/market.gif)

- 🔎 **按名字找，按内容也能找。**
- 📝 **所有空格合成一张小表单。** 客户、日期、状态，只问一次。
- 📦 **不用搬家。** 直接读你已有的模板。

[English](https://github.com/dragonforce2010/roam-power-template-hub/blob/main/README.md)

## 细节

- **零迁移。** 读取 Roam 原生模板（`roam/templates`、`#roam/templates`），以及 `roam/templates/Work/Meetings` 这类分类页。
- **查找、预览、插入。** 按名称、分类和内容模糊搜索；收藏与最近使用；实时预览。
- **轻量变量。** `${today}` `${tomorrow}` `${date:YYYY-MM-DD}` `${time}` `${page}` `${input:名称|默认值}` `${select:名称|A,B}` `${cursor}`——同名只问一次，一个表单填完。
- **按 Roam 的方式插入。** 空块变成模板第一个块；保留标题级别、视图类型和折叠状态；一次撤销全部移除。

## 安装

1. 在 Roam 左侧栏打开 **Roam Depot**。
2. 搜索 **Roam Power Template Hub**，点击 **Install**。
3. 设置位于 **Settings → Roam Power Template Hub**。

## 使用

1. 在块里输入 `/Template Hub`（或点顶栏按钮）。
2. 搜索、回车、填写字段、再回车。
3. 右键任意块 → **Save as template**，保存到某个分类。

![Roam Power Template Hub](https://raw.githubusercontent.com/dragonforce2010/roam-power-template-hub/main/docs/media/hero.png)

## 命令

- Template Hub: Insert a template
- Template Hub: Undo last template insert
- Slash command: Template Hub
- Block menu: Save as template

## 设置

- 聚焦块已有内容时：插在后面 / 插在下面
- 顶栏按钮
- 界面语言

## 隐私与数据

读取模板页面；只写入你插入或保存的块。不联网。

## 已知限制

- 变量只由 Template Hub 解析；Roam 原生 `;;` 菜单会按原文插入。
- 条件与循环请使用 SmartBlocks。

## 质量

使用 Roam 自带的 React 与 Blueprint（不打包 UI 框架），提供 English 与简体中文界面，适配明暗主题。禁用后它添加的一切都会被移除。经过单元测试与真实 Roam graph 中的端到端测试。

## 许可

MIT © 2026 Michael Zhang (dragonforce2010)
