# Screen Ruler

Precision on-screen ruler and real-size physical comparator for phones, tablets, and desktops.
Calibrate once with a standard credit or transit card (ISO/IEC 7810 ID-1, 85.60 × 53.98 mm), then compare real-world dimensions directly against pure SVG scales — offline, with zero permissions and zero uploads.

Live site: [https://peterkuo.github.io/screen-ruler/](https://peterkuo.github.io/screen-ruler/)
Directory: [More apps by TaiOne](https://peterkuo.github.io/webApps/)

## Features

- **Card Calibration (85.60 × 53.98 mm)**: Drag the corner handle or use the fine slider to match a physical card and save your screen's exact `px/mm` ratio locally (`schemaVersion: 1`). Keep browser zoom at 100%.
- **Brushed Steel Ruler**: Metric (`cm / mm`) and imperial (`1/16"` fractions) etched scales, inset/flush zero origin toggle, one-handed draggable hairline cursor, synthesized mechanical ratchet click (Web Audio), and one-tap **Freeze** lock.
- **International Ring Size Gauge**: Inner-diameter circle with crosshair guides and simultaneous **ID (mm)**, **Circumference**, **TW/JP**, **US/CA**, **EU/ISO**, and **UK/AU** conversions.
- **M2–M10 Screw & Thread Pitch Comparator**: True-scale shank slots and footprint circles (M2–M10), ISO 60° sawtooth pitch comb (Coarse / Fine), 10-thread span (`10P`), and hex wrench width reference.
- **Common Battery Templates**: Real-size outlines for **AA, AAA, CR2032, CR2025, CR1632, CR2450, 18650, C, and 9V**, plus a side-edge thickness strip for coin cells (2.5 / 3.2 / 5.0 mm).
- **Watch Case Diameter Gauge**: True-scale dial circle (24–50 mm) excluding crown, classic preset chips, estimated lug-to-lug bracket, and lug/strap width tick gauge (16–24 mm).

## Privacy and permissions

Pure SVG and CSS. **Zero camera access, zero microphone, zero location, zero external CDN dependencies, and zero uploads.** Calibration and preferences are stored only in your browser's local storage.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/screen-ruler/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user calibration, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If a measurement is frozen or calibration is open, reload waits until you finish. Both modes work offline with their last complete copy.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file HTML copy. The saved file never updates itself even when online.

For **iPhone and iPad**, open in Safari, tap **Share → Add to Home Screen → Add**. For **Android**, open in Chrome, tap **⋮ → Install** or **Add to Home screen**. Launch once online to cache the app.

## Languages

Automatic detection follows the browser's primary language (falling back to English if unsupported). Supports 18 languages including English, Traditional Chinese (`貼屏尺寸比對尺`), Simplified Chinese, Japanese, Korean, Spanish, Portuguese, French, German, Italian, Russian, Turkish, Arabic (RTL UI with LTR physical scales), Hindi, Bengali, Indonesian, Vietnamese, and Thai.

## Version history

Open Help (`?`) and expand **Version history** while online to open or download older published releases independently.

## Known limitations

- Curved glass edges near phone bezels can introduce slight parallax; use **Inset zero** on rounded-corner devices.
- Physical accuracy depends on matching the calibration card at **100%** browser/display zoom.
- Web Audio ratchet ticks require a user tap/drag to unlock on mobile browsers and follow the hardware mute switch.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
