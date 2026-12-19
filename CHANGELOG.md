# Changelog

All notable changes to **SAIG #27 · 蜂鸟核价卫士** are documented in this file.

## [v1.1.0] - 2026-12-19
### Added
- **明暗主题切换**：新增浅色 / 深色主题一键切换按钮与 `localStorage` 偏好持久化，适配电脑端与手机端并严守页面 CSP 策略。
- **README 模型来源与引用链接**：补全研发阶段与运行阶段全部 AI 模型及核心开源组件的官方来源链接。

## [v1.0.2] - 2026-12-19
### Added
- 正式上线免下载公网 HTTPS 入口 `https://quote.wcy0926lzy.com`（纯静态托管，核价数据仍 100% 留在本地浏览器内存、零上传）。

## [v1.0.1] - 2026-12-19
### Documentation & Release Management
- 标准化 `README.md`：首页嵌入 4 张核心截图、补充项目目录树导航与验收实测数据。
- 新增「AI 协作研发说明」章节，透明披露开发阶段各模型分工占比及 100% 纯本地离线运行说明。
- 新增 `CHANGELOG.md`，补齐规范 SemVer 标签 `v1.0.1` 与对应 Release 交付包。

## [v1.0] - 2026-12-18
### Added
- 离线单文件交付版（`168dcf7` / `ba579f3`）：整数分双口径核算、12 类错漏自动标红与一键修复、点位清单漏项联动、四表标红 Excel 导出、`dist/index.html` 即开即用、82/82 单测全绿（含独立只读严审 P0/P1 全部闭环）。
