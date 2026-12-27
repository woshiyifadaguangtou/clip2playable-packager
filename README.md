# clip2playable-packager

**Zero-dependency Node.js CLI to audit and compile HTML5 playable ads for AppLovin (MAX), Meta, Google App Campaigns (UAC), Unity Ads, Mintegral, and TikTok/Pangle — with 0 warnings and zero cross-network SDK bleed.**

- **Free Browser-Local Validator & 1-Click Auto-Fixer (zero uploads):** [clip2playable.com/validator.html](https://clip2playable.com/validator.html)
- **Live `<130 KB` 2D Puzzle Playable Templates:** [Goods Sort (109 KB)](https://clip2playable.com/templates/goods-sort-playable-ad.html) · [Water Sort (43 KB)](https://clip2playable.com/templates/water-sort-playable-ad.html) · [DNA Double-Helix (48.9 KB)](https://clip2playable.com/templates/dna-helix-water-sort-playable-ad.html)
- **Convert 2D Puzzle Gameplay Videos to HTML5 Playables:** [clip2playable.com](https://clip2playable.com/)

---

## Why This Exists

Shipping a single "universal" playable bridge across ad networks triggers automated rejections and warnings:

- **AppLovin (MAX)** flags `mraid.open(storeUrl)` with a URL argument and rejects external HTTP URLs ([AppLovin validator](https://clip2playable.com/tools/applovin-playable-validator.html) · [fix guide](https://clip2playable.com/guides/applovin-mraid-open-warning-fix.html)).
- **Meta (Facebook / Instagram)** enforces a strict **2 MB single-HTML limit** and requires pure `FbPlayableAd.onCTAClick()` ([Meta validator](https://clip2playable.com/tools/meta-playable-validator.html) · [spec](https://clip2playable.com/guides/meta-playable-ad-2mb-limit-and-fbplayablead.html)).
- **Google App Campaigns (UAC)** requires `<meta name="ad.size">`, official `exitapi.js`, `ExitApi.exit()`, and flags stray Mintegral `gameReady()`/`gameEnd()` calls ([Google UAC validator](https://clip2playable.com/tools/google-uac-playable-validator.html) · [checklist](https://clip2playable.com/guides/google-uac-html5-playable-requirements.html)).
- **Unity Ads** requires MRAID 3.0 `ready` + `viewableChange` lifecycle handling ([Unity validator](https://clip2playable.com/tools/unity-ads-playable-validator.html) · [checklist](https://clip2playable.com/guides/unity-ads-mraid-playable-checklist.html)).
- **Mintegral** requires `window.gameStart`, `window.gameClose`, `gameReady()`, `gameEnd()`, and `window.install()` inside an ES5-safe ZIP ([Mintegral validator](https://clip2playable.com/tools/mintegral-playable-validator.html) · [spec](https://clip2playable.com/guides/mintegral-playable-ad-lifecycle-and-es5.html)).
- **TikTok / Pangle** requires a root `config.json` (`{"playable_orientation": 0}`) alongside `index.html` and `openAppStore()` ([TikTok validator](https://clip2playable.com/tools/tiktok-pangle-playable-validator.html) · [guide](https://clip2playable.com/guides/tiktok-pangle-playable-config-json-guide.html)).

`clip2playable-packager` tree-shakes each ad network into its own clean `.html` + `.zip` build and runs static compliance checks in CI — with **zero npm dependencies**.

---

## Quick Start

Run directly via `npx` (zero install) or clone from GitHub:

```bash
# Run with npx (zero dependencies)
npx clip2playable-packager audit ./my-applovin-build.html --channel applovin

# Or clone locally
git clone https://github.com/woshiyifadaguangtou/clip2playable-packager.git
cd clip2playable-packager
```

### 1. Audit any existing HTML5 playable (CI-ready exit codes)
```bash
# Audit against a specific ad network
npx clip2playable-packager audit ./my-applovin-build.html --channel applovin

# Audit against all 6 ad networks at once
npx clip2playable-packager audit ./my-playable.html
```

### 2. Compile 1 playable template into 6 compliant network builds
Call `window.AdBridge.openStore()` on CTA click and place `__CHANNEL_HEAD_TAGS__` and `__CHANNEL_BRIDGE_JS__` placeholders in your HTML template, then run:

```bash
npx clip2playable-packager pack ./template.html \
  --out ./dist \
  --slug goods_sort_pro \
  --ios "https://apps.apple.com/app/id123456789" \
  --android "https://play.google.com/store/apps/details?id=com.example.game"
```

This generates 6 tree-shaken folders (`applovin/`, `meta/`, `google_uac/`, `unity/`, `mintegral/`, `tiktok_pangle/` — including root `config.json` for TikTok), runs static compliance checks on every output, and reports exact HTML + ZIP sizes.

---

## 2026 Ad-Network Specification Matrix

| Network | Format | Size Cap | Required CTA / Lifecycle Hooks | Online Validator |
| :--- | :--- | :---: | :--- | :--- |
| **AppLovin (MAX)** | Single HTML (+ ZIP) | 5 MB | `mraid.open()` (no args), `viewableChange`, 0 external URLs | [Validate AppLovin](https://clip2playable.com/tools/applovin-playable-validator.html) |
| **Meta (FB / IG)** | Single HTML (or 5 MB ZIP) | **2 MB** | `FbPlayableAd.onCTAClick()`, 0 external URLs | [Validate Meta](https://clip2playable.com/tools/meta-playable-validator.html) |
| **Google UAC** | Standalone HTML | 5 MB | `ExitApi.exit()`, official `exitapi.js`, `<meta name="ad.size">` | [Validate Google UAC](https://clip2playable.com/tools/google-uac-playable-validator.html) |
| **Unity Ads** | Single HTML | 5 MB | `mraid.open(storeUrl)`, MRAID 3.0 `viewableChange` | [Validate Unity](https://clip2playable.com/tools/unity-ads-playable-validator.html) |
| **Mintegral** | ZIP | 5 MB | `gameStart`/`gameClose` + `gameReady`/`gameEnd`/`window.install()` | [Validate Mintegral](https://clip2playable.com/tools/mintegral-playable-validator.html) |
| **TikTok / Pangle** | ZIP + `config.json` | 5 MB | `playableSDK.openAppStore()` / `openAppStore()` + root `config.json` | [Validate TikTok](https://clip2playable.com/tools/tiktok-pangle-playable-validator.html) |

---

## GitHub Actions CI Example

```yaml
- name: Audit HTML5 Playable for AppLovin
  run: node bin/cli.js audit ./dist/applovin/index.html --channel applovin
```

---

## License

MIT © [Clip2Playable](https://clip2playable.com/)
