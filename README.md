# 蜂鸟核价卫士 · SAIG #27 物料清单与报价自动核算工具（离线版）

纯本地离线运行的活动物料清单核价与 12 类错漏自动审计工作台——数据 100% 留在本机浏览器内存中，**零上传、零外部请求、断网即用**。

## 快速上手（双击即用）

1. 下载本仓库（或前往 [Releases](https://github.com/jiuxiao1999-netizen/saig-27-quote-audit/releases/latest) 直接下载 `SAIG_27_蜂鸟核价卫士_交付包.zip` 解压）。
2. 直接双击打开 `dist/index.html` 即可在 Chrome / Edge / Safari 离线运行。
3. 示例 Excel 套件位于 `deliverables/samples/`（含标准版、5 处错漏测试版、空白模板），也可在页面内一键加载或下载。

## 核心特性

- **整数分精确核算**：规避浮点误差，支持不含税 / 含税单价双口径、3%/6%/9%/13% 税率、10% 搭运费开关及实时人民币大写核验。
- **12 类常见报价错漏自动标红**：涵盖单价/数量/小计/合计/税额/大写/重复项/漏项/异常规格等，支持单条一键修复与全部一键修复。
- **点位清单漏项联动**：导入活动点位清单与报价单比对，自动识别漏报项并一键补齐。
- **四表标红审核报告导出**：一键导出带标红批注的四表 Excel（`.xlsx`）审核报告。
- **隐私安全红线**：全链路纯本地计算，支持一键清空所有暂存数据。

## 交付文件导航

- 可运行离线单文件：`dist/index.html`
- 一页交付说明（A4 PDF）：`deliverables/SAIG_27_一页交付说明.pdf`
- 一页说明文档：`deliverables/ONE_PAGE_GUIDE.md` / `deliverables/one_page_guide.html`
- 5 分钟路演演示稿：`deliverables/DEMO_SCRIPT_5MIN.md`
- 5 张高清截图：`deliverables/screenshots/`
- 示例 Excel 套件：`deliverables/samples/`

## 本地开发与测试

```bash
bun install
bun test
bun run build
```
