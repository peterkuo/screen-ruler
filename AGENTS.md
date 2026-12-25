# screen-ruler 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- 版號用小寫 `v` 加至少三位十進位整數；`v001` 採選用 **`v001 · Beta`** 標記（`version.js` 嚴格保持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- 分享按鈕依 R053 歸類為「純個人即時量測工具」，置於 **「？」說明頁頂端**，維持主畫面克制。
- `offline.html` 與 `history/vXXX.html` 嚴格零外部依賴，僅保留 R042 指定的單一靜態連結 `https://peterkuo.github.io/webApps/`（`id="moreApps"`, `target="_blank"`, `rel="noopener noreferrer"`），由使用者主動點擊才會連線。
- 物理尺規、螺絲牙距、戒圍、電池與錶徑刻度一律維持 `dir="ltr"`，避免阿拉伯文 RTL 鏡像導致讀數相反。
- `localStorage` 嚴格僅呼叫 `getItem` / `setItem` / `removeItem`（皆包在 `try/catch`），註解內亦避免出現裸字 `localStorage`，以利 `tools/history.mjs` 自動封存隔離。
- 棘輪微調音效使用 Web Audio 即時合成，嚴禁無聲音訊防休眠（R020）；背景隱藏時 `suspend()`、`pagehide` 時 `close()`。
- 正式發布同步公開目錄採投遞箱佇列模式：`node tools/publish-app.mjs screen-ruler --publish --queue`（避免與其他對話搶 `webApps` 鎖）。
