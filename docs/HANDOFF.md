# screen-ruler 專案交接

## 目標與使用情境
萬用貼屏尺寸比對器（`貼屏尺寸比對尺` / `Screen Ruler`）：首次以標準信用卡／悠遊卡（ISO/IEC 7810 ID-1，`85.60 × 53.98 mm`）貼屏校準螢幕實際 DPI 並本機保存；主畫面採髮絲紋不鏽鋼極簡刻度線條，支援 cm/mm、英吋分數（1/16"）、國際戒圍圓環（TW/JP、US、EU/ISO、UK）、M2–M10 螺絲直徑與 60° 牙距比對槽、常見電池（AA/AAA/CR2032/CR2025/CR1632/CR2450/18650/C/9V）與手錶錶徑／錶耳距／錶帶寬，附單手拖拉游標線、Web Audio 棘輪微調音效與一鍵凍結讀數。純 SVG、零權限、零上傳、100% 離線可用。

## 施工前查核與適用條件
- 查核日期：2026-12-25，對齊 `webapp-kit`（`AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`）。
- 裝置優先：全裝置可用、行動裝置優先（手機單手拇指操作、底部微調與凍結控制列 ≥ 48px、桌機支援方向鍵／Shift+方向鍵／Space／U／Ctrl+S／?）。
- 分享按鈕（R053）：純個人即時量測工具，分享鍵置於 **「？」說明頁頂端**，維持主畫面克制。
- 版號與署名（R042 + Beta）：`version.js` 嚴格為 `const RELEASE = 'v001';`，頁首顯示純文字不可點擊之 `v001 · Beta by TaiOne`；「？」底部與 `offline.html` 含 `https://peterkuo.github.io/webApps/` 另開分頁連結。
- 語言：支援完整 18 語系（`locales.js` 與 `tools/directory-names.json` 全數補齊），`ar` 介面 RTL 時物理刻度與讀數維持 `dir="ltr"`。
- 無聲音訊（R020）：未使用任何無聲音訊防休眠；棘輪音效僅在互動跨越刻度時觸發短暫合成脈衝，`visibilitychange` 隱藏時 `suspend()`，`pagehide` 時 `close()`。
- 多份安裝／Siri 捷徑：本工具屬單一裝置螢幕物理比對器（僅保存一份螢幕校準值），故無需多份安裝教學或 Siri 捷徑；於 `?` 提供一般加入主畫面步驟。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`app.js`、`locales.js`、`site.js`、`download.js`、`versions.js`、`version.js`、`sw.js`、`manifest.webmanifest`、`offline.html`、`icons/app-{180,192,512}.png`。
- 儲存鍵：`screen-ruler.state.v1`（含 `schemaVersion: 1`、`pxPerMm`、`calibrated`、`unit`、`sound`、`edgeFlush`、`mode` 等）、`screen-ruler.language`；所有讀寫包在 `try/catch`，損毀 JSON 安全降級預設 96 DPI。
- 快取隔離：沿用範本 `webapp:<scope>:browser` 與 `webapp:<scope>:manual`，瀏覽器開啟自動查版、獨立安裝版手動更新。
- 單檔離線版：`node tools/offline.mjs` 產生 `offline.html`（不含統計、SW、下載器與歷史列表，保留 R042 清單連結與完整 MIT LICENSE）。
- 歷史版本：`history/index.json`（首版空陣列 `[]`），後續發布自動由 `tools/history.mjs` 封存隔離舊版。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs screen-ruler
node ../webapp-kit/tools/stability-smoke.mjs screen-ruler
```
發布與公開目錄投遞箱（由 `C:\projects\webApp\webapp-kit` 執行）：
```sh
node tools/gh-throttle.mjs acquire --wait 90 --owner antigravity-screen-ruler
node tools/publish-app.mjs screen-ruler --publish --queue
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/screen-ruler`（public，`main` 分支）— **尚未建立**（受全域 `gh-throttle.mjs` 冷卻閘道阻擋，詳見下方）
- Pages 來源：預定 `main` 分支根目錄（`/`）
- 正式網址：預定 `https://peterkuo.github.io/screen-ruler/`
- 版本：`v001 · Beta`（本機 `main` 初始提交 `526b7903cb7db92ac4753a5d1f6970f12b772b01`，本檔更新為後續 doc commit）
- **建倉阻礙（2026-12-25 15:24 +08:00）**：執行 `node tools/gh-throttle.mjs acquire --wait 90 --owner antigravity-screen-ruler` 回傳 `blockedBy: "cooldown"`，原因為 `antigravity-flip-score` 觸發 `GitHub secondary rate limit: createRepository`，冷卻結束時間 **`2026-12-25T07:52:24.046Z`（台灣時間 15:52:24）**。本輪遵守節流規範，未強行建倉，已釋放鎖並在 `session-status.mjs` 標記 `blocked_ratelimit`。

## 冷卻解除後續跑指令
```powershell
# 確認超過 2026-12-25T07:52:24.046Z 後：
node C:\projects\webApp\webapp-kit\tools\lock.mjs acquire screen-ruler <convId> "建倉發布 screen-ruler v001 Beta" 30
node C:\projects\webApp\webapp-kit\tools\gh-throttle.mjs acquire --wait 90 --owner antigravity-screen-ruler
gh repo create peterkuo/screen-ruler --public --description "Calibrate once with a standard card (85.6x53.98 mm), then compare cm/mm, 1/16 inch, ring sizes, M2-M10 screws and pitch, batteries, and watch diameters right on screen. Offline SVG, zero uploads." --homepage "https://peterkuo.github.io/screen-ruler/"
Set-Location C:\projects\webApp\screen-ruler
git remote add origin https://github.com/peterkuo/screen-ruler.git
git push -u origin main
gh api -X POST repos/peterkuo/screen-ruler/pages -f "source[branch]=main" -f "source[path]=/"
# 確認 Pages 上線 (index.html / version.js / offline.html HTTP 200) 後投遞公開目錄佇列：
node C:\projects\webApp\webapp-kit\tools\directory-queue.mjs enqueue screen-ruler --version v001 --sha $(git rev-parse HEAD) --url https://peterkuo.github.io/screen-ruler/
# 最後釋放鎖並更新 session-status.mjs set <convId> done screen-ruler "v001 Beta 已發布並排入公開目錄"
```

## 統計、公開目錄與 Local 清單狀態
- GoatCounter：固定路徑 `/screen-ruler/`、標題 `screen-ruler`，僅在正式站頂層連線可見時送出一次（未經後台人工登入確認入帳前不宣稱後台已收到）。
- 公開目錄 `webApps`：發布完成後採投遞箱佇列排入 `directory_queue`（不直接搶 `webApps` 鎖）。
- Local 測試清單：依需要可於 `webapp-kit` 執行 `node tools/catalog.mjs --add screen-ruler "貼屏尺寸比對尺"`。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：19/19 PASS（18 語系完整性與 fallback、`offline.html` 單檔與 R042 白名單、SW 隔離與手動更新、GoatCounter 隱私隔離、歷史封存防護、`preview.mjs` 放行清單、零孤兒控件、ISO 規格常數）。
- `node ../webapp-kit/tools/stability-lint.mjs screen-ruler --strict`：PASS（0 error, 0 warn）。
- `node ../webapp-kit/tools/stability-smoke.mjs screen-ruler`：PASS（5/5 gates：clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）。
- 無頭瀏覽器互動驗證（Edge Headless CDP，`verify-interactive.mjs`）：PASS（6 模式切換、尺規公英制／貼邊零點／微調／凍結鎖定、M10 細牙 1.25 mm、CR2032 厚度、信用卡校準儲存與重整保留、阿拉伯文 `dir="rtl"` 且尺規維持 `dir="ltr"`、桌機 `1280×800` 與手機 `390×844` 全模式 0 水平溢位、`?` 說明視窗／R042 連結／重設二次確認、`offline.html` `file://` 直接開啟、0 `console.error`、0 `pageerror`、0 HTTP ≥ 400）。
- 視覺截圖抽檢：桌機 `1280×800` 尺規與螺絲模式、手機 `390×844` 尺規模式均已人工檢視，髮絲紋不鏽鋼質感、M10 槽口圓環間距與單行提示文字平衡清晰。
- 實機待測：iPhone / Android 實體螢幕貼上信用卡與實體螺絲／戒指／電池比對之實測精度與單手握持舒適度；iOS Safari 頂端動態島安全區清晰度。

## 已知限制與下一步
- 曲面螢幕邊緣可能有視差，建議使用「內縮零點」模式。
- 瀏覽器縮放非 100% 時物理尺寸會等比失準。
- 下一步：收集真人實機貼屏校準精度與手機單手握持回饋，評估 Beta 轉正及是否加入「雙游標差值量測」或「直向尺面」。
