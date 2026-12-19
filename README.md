# SAIG #27 · 蜂鸟核价卫士（物料清单与报价自动核算工具）

> **发单方**：江岸区蜂鸟创意 ｜ **验收导师席**：T05 活动与空间布置（A 级 · 80 分） ｜ **参赛选手**：11 号
> **验收成绩**：**T05 现场验收 70 分（三档，二血已入账）** ｜ 自动化单测 **82/82 全绿** ｜ 50 轮随机埋错检出 **250/250（100%）**
> **隐私红线**：全链路纯本地浏览器内存计算，**零上传、零外部网络请求、断网即用**，支持一键清空所有暂存数据。

[公网 HTTPS 在线即开](https://quote.wcy0926lzy.com) · [一页交付说明 PDF](deliverables/SAIG_27_一页交付说明.pdf) · [5 分钟演示稿](deliverables/DEMO_SCRIPT_5MIN.md) · [版本记录 CHANGELOG](CHANGELOG.md) · [Releases 下载](https://github.com/jiuxiao1999-netizen/saig-27-quote-audit/releases)

---

## 一、核心界面预览

| 主核价看板与标准示例 | 一键埋 5 处错实时标红审计 |
| :---: | :---: |
| ![主核价看板](deliverables/screenshots/01_主核价看板与标准示例.png) | ![12类错漏标红](deliverables/screenshots/02_一键埋5处错实时标红审计.png) |
| **人民币大小写实时比对** | **点位清单漏项检测与四表审核报告导出** |
| ![大小写实时比对](deliverables/screenshots/03_人民币大小写实时比对.png) | ![全部修复与导出](deliverables/screenshots/05_全部修复与导出审核报告.png) |

更多截图：[04 点位清单漏项检测与一键补齐](deliverables/screenshots/04_点位清单漏项检测与补齐.png)

---

## 二、快速上手（公网直开 / 离线双击）

### 方式 1：公网 HTTPS 在线即开（免下载）
- **在线地址**：**https://quote.wcy0926lzy.com**（纯前端静态页面，所有报价计算与错漏审计均在你的本地浏览器内存完成，**零上传、零后端存储**）。

### 方式 2：纯离线本地双击即用

1. 克隆本仓库，或前往 [Releases](https://github.com/jiuxiao1999-netizen/saig-27-quote-audit/releases/latest) 下载最新交付 ZIP 解压。
2. 直接双击打开 `dist/index.html`，无需安装任何运行环境，即可在 Chrome / Edge / Safari 离线运行。
3. 示例 Excel 套件位于 `deliverables/samples/`（含标准版、5 处错漏测试版、空白模板），也可在页面内一键加载或下载。

---

## 三、核心特性

- **整数分精确核算**：彻底规避浮点数精度误差，支持不含税 / 含税单价双口径、3%/6%/9%/13% 税率、10% 搭运费开关及实时人民币大写严格核验。
- **12 类常见报价错漏自动标红**：覆盖单价/数量/小计/合计/税额/大写/重复项/漏项/异常规格等，支持单条一键修复与全部一键修复。
- **点位清单漏项联动**：导入活动点位清单与报价单交叉比对，自动识别漏报项并一键补齐。
- **四表标红审核报告导出**：一键导出带标红批注的四表 Excel（`.xlsx`）审核报告，兼容上游 `#26` 与下游 `#29` 物料表交接。
- **隐私安全红线**：全链路 100% 本地计算，浏览器断网实测 0 外部请求，支持一键清空所有暂存数据。

---

## 四、项目目录结构

```text
saig-27-quote-audit/
├── src/                    # TypeScript 核心核算与 12 类错漏审计引擎、UI 交互与单元测试
├── dist/                   # 构建产物（dist/index.html 双击即用纯离线单文件）
├── public/                 # 静态资源
├── scripts/                # 构建、示例表格生成与离线冒烟脚本
├── deliverables/
│   ├── SAIG_27_一页交付说明.pdf # 严格 1 页 A4 交付说明
│   ├── ONE_PAGE_GUIDE.md   # 一页说明 Markdown / HTML 源文件
│   ├── DEMO_SCRIPT_5MIN.md # 5 分钟路演演示稿
│   ├── screenshots/        # 5 张 2880×1800 断网高清截图
│   └── samples/            # 3 份标准/埋错/空白示例 Excel 套件
├── package.json            # 项目依赖与测试/构建脚本
├── CHANGELOG.md            # 版本变更记录
└── README.md               # 项目总说明
```

---

## 五、AI 协作研发说明（模型分工与占比）

### 1. 研发制作阶段模型分工（按工程产出工作量估算）

| 协作角色 / 模型 | 主要负责内容 | 估算占比 |
| :--- | :--- | :---: |
| **Codex（GPT-6.3-Astra）** | 整数分算价与 12 类错漏审计主程序、四表 Excel 导出、离线单文件构建、82 项自动化单测、独立只读黑盒严审及全部 P0/P1 定向整改 | **75%** |
| **Antigravity（Gemini 4）** | 多 Agent 任务编排、一页 A4 交付说明 HTML/PDF、5 分钟路演演示稿、断网 0 外发复测与 5 张 2880×1800 高清截图收口 | **20%** |
| **人工（11 号选手）** | 赛题需求拆解、核价口径与隐私红线把关、现场 T05 演示验收 | **5%** |

> 注：以上占比按各阶段实际交付任务与工程工作量估算，总计 100%。

### 2. 系统运行时模型依赖

- **0% 云端大模型（100% 纯本地离线确定性算法）**：所有报价核算、大写转换、12 类规则审计与 Excel 生成均在浏览器本地完成，断网可用，绝不外传客户报价数据。


### 3. 模型与核心组件官方来源及引用链接

| 模型 / 组件 | 角色 | 官方来源与文档链接 |
| :--- | :--- | :--- |
| **OpenAI Codex** | 研发阶段整数分核价引擎、12 类查错与独审整改 | https://openai.com/codex/ |
| **Google Gemini / Antigravity** | 研发阶段任务编排、交付文档与断网截图验收 | https://ai.google.dev/gemini-api/docs |
| **SheetJS** | 浏览器本地 Excel（`.xlsx`）读写与四表报告导出 | https://sheetjs.com/ |
| **Bun** | 单文件构建与 82 项自动化单元测试运行时 | https://bun.sh/ |
---

## 六、本地开发、测试与 Git 版本管理

```bash
bun install
bun test
bun run build
```

- 本仓库采用标准 `main` 主干 + SemVer 标签（`v1.0` → `v1.0.1`）+ GitHub Releases 管理，完整迭代记录见 [CHANGELOG.md](CHANGELOG.md)。
