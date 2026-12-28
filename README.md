# Shopee Smart Buyer v4.1 — Antigravity Plugin

[![Version](https://img.shields.io/badge/version-4.1.0-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/Shopee-shopee.vn-ee4d2d.svg)](https://shopee.vn)

An evidence-based, open-source shopping research & **Auto Săn Sale** plugin for **Google Antigravity** (and MCP-compatible AI agents) that turns your AI assistant into a rigorous product auditor and deal hunter for **Shopee Vietnam (`shopee.vn`)**.

Instead of parroting sponsored listings, chasing fake "50% off" traps, or recommending cheap false-economy junk, **Shopee Smart Buyer v4.1** combines live Shopee MCP data, a strict **Zero-Guessed-Price Hard Gate**, 1–3★ defect mining, scientific INCI/material verification, 7 Vietnam-specific category playbooks, a deterministic **Lifetime ROI (TCO)** calculator, and a deterministic **Auto Săn Sale & Real Shopee VN Voucher Lifecycle/Channel** engine.

---

## What's New in v4.1 — Real Shopee VN Voucher Lifecycle & Channel Mechanics

1. **Definitive Shopee VN Sale Mechanics Reference (`skills/shopee-sale-hunter/references/shopee-vn-sale-mechanics.md`):** Encodes the real 4-layer Shopee Vietnam stacking order (Shop -> 1-of-5 mutually exclusive Platform voucher -> 1 Freeship -> Shopee Coins `Xu` + Payment promo), Live/Video cart-tag attachment workflow, voucher error decoding (`Chưa bắt đầu`, `Hết lượt`, `Không hợp lệ`), order-splitting vs bundling math, and UTC+7 sale calendar/restock windows.
2. **Deterministic Voucher Lifecycle & Channel Enforcement (`checkVoucherEligibility` in `sale_hunter.mjs`):** Validates `startsAt`, `expiresAt`, `usedPct`, and `channel` (`all | xtra | mall | live | video`) against item tags (`hasLiveTag`, `hasVideoTag`, `isVoucherXtra`, `isMall`) with deterministic `--now` / `options.now` support:
   - Blocks future (`VOUCHER_NOT_STARTED`), expired (`VOUCHER_EXPIRED`), and depleted (`VOUCHER_EXHAUSTED`, `usedPct >= 100`) vouchers from inflating current net-price savings.
   - Flags fast-draining vouchers (`70 <= usedPct < 100`) with `VOUCHER_ALMOST_GONE`.
   - Enforces channel prerequisites (`ACTION_ADD_FROM_LIVE`, `ACTION_ADD_FROM_VIDEO`, `VOUCHER_CHANNEL_MISMATCH` for Xtra/Mall) and compares **Buy Now vs Wait for `00:00` Scheduled Voucher**.
3. **Expanded Automated QA Suite (`tests/test_sale_hunter.mjs`):** Added tests #6–#8 covering `VOUCHER_NOT_STARTED`, `VOUCHER_ALMOST_GONE` / `VOUCHER_EXHAUSTED`, and Live channel/tag enforcement (14 total tests across `tests/`).

## What Was Added in v4.0 — Auto Săn Sale Engine

1. **Dedicated Deal Hunter Skill & Subagent (`skills/shopee-sale-hunter/SKILL.md`, `agents/sale-hunter.md`):** Sweeps live Flash Sales (`get_flash_sale`), claimed vouchers (`get_my_vouchers`), Shopee Coins (`get_coins`), and cart items (`get_cart`), and supports scheduled watchlist monitoring before Shopee VN peak sale windows (`00:00`, `09:00`, `12:00`, `15:00`, `18:00`, `21:00`, `15th`, `25th`).
2. **Deterministic Voucher Stacking & Fake-Sale Detector (`skills/shopee-sale-hunter/scripts/sale_hunter.mjs`):** Calculates exact final Net Price after stacking Shop Voucher + Platform Voucher (% cap & `minSpend`) + Freeship + Shopee Coins (`Xu`), catches inflated-MSRP **"Sale ảo" (`FAKE_SALE_TRAP`)** against normal `baselinePrice`, and triggers `BUY_NOW` only when net price hits `targetNetPrice` AND clears the `>= 18/25` Quality Floor.
3. **Zero Auto-Payment Safety Boundary:** Never places orders or triggers payment automatically—stops cleanly at `add_to_cart` (with user consent) and a step-by-step voucher-ticking checklist.
4. **Automated Deal-Hunter Test Suite (`tests/test_sale_hunter.mjs`):** 5 additional `node:test` cases (11 total tests across `tests/`).

## What Was Added in v3.1

1. **Zero-Guessed-Price Hard Gate (`PRICE_UNVERIFIED`):** `roi_calculator.mjs` now validates `priceVerified` and `priceSource` (`shopee_live_variant`, `shopee_live_search`, `user_screenshot`, `unverified`). Any candidate with `priceVerified: false` or `priceSource: "unverified"` skips TCO calculation (`tcoLabel: "Chưa xác thực"`, `roi: 0`) and is auto-disqualified — eliminating hallucinated or memory-based price recommendations.
2. **Search-Card Price Warning (`BAIT_OR_MISMATCH`):** Candidates priced only from `shopee_live_search` cards trigger an explicit warning to verify the exact target variant via `get_product_variants` before checkout.
3. **CAPTCHA-Safe Unverified Price Reporting:** Across `rules/AGENTS.md`, `SKILL.md`, and `agents/shopping-auditor.md`, estimated prices and price-less web snippets are forbidden; when CAPTCHA blocks live pricing, the assistant outputs `Giá: Chưa xác thực (cần mở link xem)` and never runs TCO math.

## Core Capabilities (v3.0+)

1. **Deterministic Lifetime ROI Calculator (`roi_calculator.mjs`):** Zero-dependency Node.js ESM CLI & module that computes TCO across durables, consumables, and supplements, enforces hard price-verification, quality-floor, and stock gates, and ranks passing candidates reproducibly.
2. **7-Category Vietnam Playbooks (`category-playbooks.md`):** Field-tested quality floors, red-flag traps, realistic lifespans, A/B/C/D variant traps, and Vietnam climate/market factors (*nồm* humidity, counterfeit hubs) across 7 core categories.
3. **1–3★ Review Defect Mining:** Actively pulls low-star reviews (`get_product_reviews` with `filter: "1" | "2" | "3"`) to uncover real-world failure modes (edge delamination, counterfeit seals, short expiry dates) hidden behind inflated 4.9★ averages.
4. **7-Phase Pipeline + Parallel Subagent Auditing:** Delegates multi-item shopping lists to parallel `shopping-auditor` subagents using a strict structured audit contract.
5. **Automated QA Suite (`tests/test_roi_calculator.mjs`):** Built-in `node:test` verification covering false-economy TCO reversals, the `< 18/25` Quality-Floor Gate, Out-of-Stock gating, supplement dose normalization, CLI execution, and the Zero-Guessed-Price Hard Gate (`PRICE_UNVERIFIED`).

---

## Architecture

```text
shopee-smart-buyer/
├── plugin.json                                           # Antigravity plugin manifest (v4.1.0)
├── mcp_config.json                                       # Pre-wired @bintangtimurlangit/shopee-mcp (shopee.vn)
├── README.md                                             # Documentation & usage guide
├── CHANGELOG.md                                          # Release history (v1.0.0 -> v4.1.0)
├── LICENSE                                               # MIT License
├── assets/
│   └── logo.svg                                          # Plugin icon
├── rules/
│   └── AGENTS.md                                         # Always-on v4.0+ shopping & sale-hunting guardrails
├── agents/
│   ├── shopping-auditor.md                               # Parallel product, stock, TCO & INCI auditor subagent
│   └── sale-hunter.md                                    # Flash Sale, voucher-stacking & lifecycle auditor subagent
├── skills/
│   ├── shopee-expert-buyer/
│   │   ├── SKILL.md                                      # 7-phase A-to-Z research & scoring workflow
│   │   ├── references/
│   │   │   ├── scoring-rubric.md                         # 100-pt dual rubric, TCO formulas & anti-counterfeit rules
│   │   │   └── category-playbooks.md                     # 7 Vietnam category playbooks (quality floors & traps)
│   │   └── scripts/
│   │       └── roi_calculator.mjs                        # Zero-dependency deterministic TCO & scoring CLI
│   └── shopee-sale-hunter/
│       ├── SKILL.md                                      # Auto Săn Sale & scheduled watchlist workflow (v4.1)
│       ├── references/
│       │   ├── shopee-vn-sale-mechanics.md               # Real Shopee VN 4-layer stacking, tags, errors & calendar
│       │   └── watchlist-template.json                   # Watchlist & voucher stacking JSON template
│       └── scripts/
│           └── sale_hunter.mjs                           # Zero-dependency net-price, voucher lifecycle & fake-sale CLI
└── tests/
    ├── test_roi_calculator.mjs                           # 6 unit & CLI tests for TCO/ROI & Hard Gates
    └── test_sale_hunter.mjs                              # 8 unit & CLI tests for Auto Săn Sale & Voucher Lifecycle
```

---

## 7-Phase Evidence-Based Pipeline

```text
Phase 1: Requirement, Budget & Quality-Floor Lock (loads category-playbooks.md)
   │
   ▼
Phase 2: Bottom-Up Market Discovery (top_sales first + Official Mall pass)
   │
   ▼
Phase 3: Live Stock & Exact Variant Verification (defeats bait-price decoys)
   │
   ▼
Phase 4: 1–3★ Defect Mining (peeling, fakes, expired dates, seller issues)
   │
   ▼
Phase 5: Scientific, INCI & Material Verification (PubMed / OpenAlex / openFDA)
   │
   ▼
Phase 6: Deterministic Lifetime ROI (TCO) & 100-Point Scoring (roi_calculator.mjs)
   │
   ▼
Phase 7: Zero-Guess Checkout Output (Exact Variant to click + Avoid list + Rejected table)
```

For multi-item shopping lists, independent items are dispatched in parallel to `agents/shopping-auditor.md` and consolidated into a single checkout table.

---

## Lifetime ROI (TCO) & 100-Point Dual Rubric

Cheap sticker prices often hide **false economies**—products that peel, turn muddy in Vietnam's humidity, underdose active ingredients, or fail within months. Shopee Smart Buyer ranks candidates by **True Lifetime ROI** and enforces three hard gates:

### Hard Disqualification Gates
- **Zero-Guessed-Price Gate (`priceVerified === false` or `priceSource === "unverified"`):** Automatically disqualified (`PRICE_UNVERIFIED`) with TCO skipped (`Chưa xác thực`) and `roi: 0`. Valid `priceSource` values are `shopee_live_variant`, `shopee_live_search` (emits a `BAIT_OR_MISMATCH` warning), `user_screenshot`, and `unverified`. Never computes ROI or recommends items from guessed/memory prices or price-less search snippets.
- **Quality-Floor Gate (`Safety / Material / Durability < 18/25`):** Automatically disqualified regardless of how cheap the sticker price is.
- **Out-of-Stock Gate (`inStock === false`):** Automatically disqualified so you never waste time clicking dead listings.

### TCO Formulas by Product Type

| Product Type | Formula | Example |
| :--- | :--- | :--- |
| **Durables** *(pads, cookware, bottles, gear)* | `TCO/month = variantPrice / expectedGoodMonths` | 55k pad lasting 4 mo (`13,750₫/mo`) vs. 150k Fantech Agile MP453 lasting 30 mo (`5,000₫/mo`) → **150k pad is 2.75× cheaper over its lifespan.** |
| **Consumables** *(skates, filters, cleansers)* | `Cost/use = variantPrice / effectiveUses` | 40-dot virgin PTFE pack (`4 sets × 10 dots`) normalized to `₫/replacement`. |
| **Supplements** *(vitamins, omega-3, protein)* | `Cost/effective day = variantPrice / effectiveDays` | Normalizes 1000 IU vs. 2000 IU capsules to the user's actual daily target dose. |

### 100-Point Scoring Breakdown

| Dimension | Points | Criteria |
| :--- | :---: | :--- |
| **1. Safety, Material / INCI Integrity & Durability** | `25` | **Hard Gate `>= 18/25`** — Zero red-flag hazards, proven multi-year durability |
| **2. Scientific Efficacy / Technical Performance** | `15` | Clinical evidence (RCT/meta-analysis) or verified engineering specs |
| **3. True Lifetime ROI (TCO / Cost-per-Unit)** | `15` | Multi-year TCO/month or cost per effective dose/use |
| **4. Market Proof, Live Stock & Seller Trust** | `15` | Verified in-stock status, real units sold, rating `>= 4.8★`, Official Mall |
| **5. Real-World UX & Practicality** | `15` | Comfort, humidity stability, ease of maintenance, shipping speed |
| **6. User-Fit Score** | `15` | Fit with exact budget, climate, lifestyle, and goals |
| **Total** | **`100`** | **`70 Objective` + `30 Subjective`** |

---

## 7 Vietnam Category Playbooks

`skills/shopee-expert-buyer/references/category-playbooks.md` encodes domain knowledge for the 7 highest-risk Shopee VN categories:

1. **Skincare & Personal Care** — INCI screening, fragrance/EDC traps, counterfeit skincare hubs.
2. **Supplements & Nutrition** — Bioavailable forms, effective daily dose normalization, heat/humidity degradation, fake seal detection.
3. **Cookware & Food Contact** — Uncoated SUS304/316 vs. peeling PTFE/PFAS coatings, fake "inox" alloys.
4. **PC Peripherals & Electronics** — Humidity-resistant mousepads, rounded virgin PTFE skates, authentic GaN chargers.
5. **Textiles & Apparel** — Real cotton/linen/merino vs. `"cotton lạnh"` polyester traps, seam & shrinkage checks.
6. **Home & Health Devices** — Dehumidifiers, air purifiers, water filters, replacement filter TCO traps.
7. **Sports Gear** — Artificial turf (*sân cỏ nhân tạo*) durability, sole separation, genuine vs. rep/fake footwear & gear.

---

## ROI Calculator CLI Usage

`skills/shopee-expert-buyer/scripts/roi_calculator.mjs` runs with **zero external dependencies** on Node.js 18+ (Windows, macOS, and Linux).

```bash
# Evaluate candidates from a JSON file and print a Markdown report
node skills/shopee-expert-buyer/scripts/roi_calculator.mjs candidates.json

# Custom report title
node skills/shopee-expert-buyer/scripts/roi_calculator.mjs candidates.json --title "Desk Setup Audit"

# Output machine-readable JSON
node skills/shopee-expert-buyer/scripts/roi_calculator.mjs candidates.json --json

# Pipe JSON via stdin
cat candidates.json | node skills/shopee-expert-buyer/scripts/roi_calculator.mjs --json
```

*(Programmatic usage: import `{ calculateTco, evaluateCandidates, formatMarkdownReport }` directly from `./skills/shopee-expert-buyer/scripts/roi_calculator.mjs`.)*

---

## Installation (Antigravity Desktop)

### 1. Clone the Plugin

- **Windows (PowerShell):**
  ```powershell
  git clone https://github.com/luonghb95-cyber/shopee-smart-buyer.git "$env:USERPROFILE\.gemini\config\plugins\shopee-smart-buyer"
  ```
- **macOS / Linux:**
  ```bash
  git clone https://github.com/luonghb95-cyber/shopee-smart-buyer.git ~/.gemini/config/plugins/shopee-smart-buyer
  ```

### 2. Set Up Shopee MCP (One-Time, Free)

This plugin ships pre-wired with [`@bintangtimurlangit/shopee-mcp`](https://www.npmjs.com/package/@bintangtimurlangit/shopee-mcp) configured for `shopee.vn` in [`mcp_config.json`](mcp_config.json). No paid API key is required.

Install Playwright browser binaries and log in to your Shopee VN session once:

- **Windows (PowerShell):**
  ```powershell
  npx -y @bintangtimurlangit/shopee-mcp install
  $env:SHOPEE_DOMAIN="shopee.vn"
  npx -y @bintangtimurlangit/shopee-mcp login
  ```
- **macOS / Linux:**
  ```bash
  npx -y @bintangtimurlangit/shopee-mcp install
  SHOPEE_DOMAIN=shopee.vn npx -y @bintangtimurlangit/shopee-mcp login
  ```

### 3. Enable in Antigravity

Open **Antigravity → Plugins / Customizations** and enable **Shopee Smart Buyer**.

---

## CAPTCHA & Anti-Bot Troubleshooting

Shopee Vietnam uses aggressive anti-bot protection. This plugin **never** attempts to bypass or solve CAPTCHAs programmatically. If `get_product_variants`, `get_product_detail`, or `get_product_reviews` returns a verification challenge or empty response:

1. **Refresh your authenticated session:** Re-run `npx -y @bintangtimurlangit/shopee-mcp login` (with `SHOPEE_DOMAIN=shopee.vn`) and complete any sign-in or verification prompt directly in the visible browser window.
2. **Avoid rapid burst queries:** Keep search limits modest (`8–10` items) and only inspect variants/reviews for your top 3–5 finalists.
3. **Graceful fallback (built into v3.0):** When a live check is blocked by Shopee's verification gate, the workflow explicitly labels stock as unverified due to CAPTCHA and provides direct **Shopee Mall** links plus a `sortBy=sales` fallback URL so you can confirm stock in one click.

---

## Running Tests

```bash
node --test tests/test_roi_calculator.mjs tests/test_sale_hunter.mjs
```

---

## License

Released under the [MIT License](LICENSE) © 2026 Nguyen Thanh Luong.
