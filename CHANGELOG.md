# Changelog

All notable changes to **Shopee Smart Buyer** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.1.0] - 2026-12-28

### Added
- **Shopee Vietnam Sale Mechanics Reference (`skills/shopee-sale-hunter/references/shopee-vn-sale-mechanics.md`):** Practical engineering guide covering the 4-layer Shopee VN stacking model, channel eligibility & Live/Video cart-tag workflow, voucher lifecycle error decoding (`Chưa bắt đầu`, `Hết lượt`, `Không hợp lệ`, `M01/M02/D07`), order-splitting vs order-bundling math, Shopee VN sale calendar & UTC+7 restock windows, and anti-fake-sale pre-drop cart prep.
- **Voucher Lifecycle & Channel/Tag Enforcement (`skills/shopee-sale-hunter/scripts/sale_hunter.mjs`):** Exported `checkVoucherEligibility(voucher, item, now)` supporting optional voucher fields (`channel`, `startsAt`, `expiresAt`, `usedPct`), item tags (`hasLiveTag`, `hasVideoTag`, `isVoucherXtra`, `isMall`), and deterministic `now` override (`options.now` / CLI `--now`):
  - Blocks future vouchers (`VOUCHER_NOT_STARTED`), expired vouchers (`VOUCHER_EXPIRED`), and 100%-claimed vouchers (`VOUCHER_EXHAUSTED`) from being subtracted from current `netPrice`.
  - Warns on high-depletion vouchers (`usedPct >= 70 && usedPct < 100` -> `VOUCHER_ALMOST_GONE`).
  - Enforces channel/tag prerequisites (`ACTION_ADD_FROM_LIVE`, `ACTION_ADD_FROM_VIDEO`, `VOUCHER_CHANNEL_MISMATCH` for Xtra/Mall) and propagates warnings into `evaluateDeals` and `formatDealReport`.
- **Voucher Lifecycle & Channel Unit Tests (`tests/test_sale_hunter.mjs`):** Added tests #6 (`VOUCHER_NOT_STARTED`), #7 (`VOUCHER_ALMOST_GONE` & `VOUCHER_EXHAUSTED`), and #8 (`Channel / Tag Enforcement` for `channel: "live"` + `hasLiveTag`), bringing total automated tests to 14.

### Changed
- **Sale Hunter Skill & Subagent (`skills/shopee-sale-hunter/SKILL.md`, `agents/sale-hunter.md`):** Require loading `references/shopee-vn-sale-mechanics.md`, verifying `startsAt` / `usedPct` / channel tags before promising voucher savings, and explicitly comparing **Buy Now vs Wait for 00:00 Scheduled Voucher**.
- **Manifest & Documentation (`plugin.json`, `README.md`):** Bumped plugin version to `4.1.0` and documented `shopee-vn-sale-mechanics.md` and voucher lifecycle/channel validation.

## [4.0.0] - 2026-12-28

### Added
- **Auto Săn Sale Skill (`skills/shopee-sale-hunter/SKILL.md`):** Dedicated Flash Sale, voucher stacking, fake-sale detection, and scheduled watchlist monitoring workflow (Mode A: Instant Flash Sale & Voucher Sweep; Mode B: Recurring Watchlist Cron Monitor).
- **Deterministic Voucher & Net-Price Engine (`skills/shopee-sale-hunter/scripts/sale_hunter.mjs`):** Zero-dependency Node.js ESM CLI & library (`calculateNetPrice`, `evaluateDeals`, `formatDealReport`) that stacks Shop Voucher + Platform Voucher (% with cap & `minSpend`) + Freeship + Shopee Coins (`Xu`), compares against normal `baselinePrice` to catch **Fake Sales (`FAKE_SALE_TRAP`)**, outputs `BUY_NOW` / `NEAR_TARGET_WATCH` / `WAIT_FOR_FLASH_SALE` / `SKIP_FAKE_SALE` / `REJECT`, and enforces `PRICE_UNVERIFIED`, `OUT_OF_STOCK`, and `QUALITY_FLOOR_FAIL` (`< 18/25`).
- **Sale Hunter Subagent (`agents/sale-hunter.md`):** Specialized deal-hunting subagent with strict **Zero Auto-Payment** boundary (stops at `add_to_cart` + voucher checklist).
- **Watchlist Template (`skills/shopee-sale-hunter/references/watchlist-template.json`):** Ready-to-use JSON schema for automated price-drop & Flash Sale tracking.
- **Sale Hunter Test Suite (`tests/test_sale_hunter.mjs`):** 5 unit & CLI tests covering multi-layer voucher + coins stacking, `BUY_NOW` triggers, `FAKE_SALE_TRAP` detection, all hard gates, and CLI execution.

### Changed
- **Manifest, Rules & Docs (`plugin.json`, `rules/AGENTS.md`, `README.md`):** Bumped to `4.0.0`, added Rule #10 (Auto Săn Sale & Zero-Auto-Payment Guardrail), and updated architecture & usage documentation.

## [3.1.0] - 2026-12-28

### Added
- **Zero-Guessed-Price Hard Gate (`skills/shopee-expert-buyer/scripts/roi_calculator.mjs`):** Added `VALID_PRICE_SOURCES` (`shopee_live_variant`, `shopee_live_search`, `user_screenshot`, `unverified`) and `priceVerified` validation. Candidates with `priceVerified: false` or `priceSource: "unverified"` skip TCO math (`tcoValue: null`, `tcoLabel: "Chưa xác thực"`, `roi: 0`) and are auto-disqualified with `PRICE_UNVERIFIED` — preventing guessed-price recommendations (such as the 150k vs 394k incident).
- **Search-Card Price Mismatch Warning (`BAIT_OR_MISMATCH`):** Emits an explicit warning when `priceSource === "shopee_live_search"` so the exact target variant price is confirmed via `get_product_variants` before checkout.
- **Zero-Guessed-Price Regression Test (`tests/test_roi_calculator.mjs`):** Added test #6 verifying `PRICE_UNVERIFIED` auto-disqualification (for both `priceVerified: false` and `priceSource: "unverified"`) and `BAIT_OR_MISMATCH` warning detection.

### Changed
- **Ironclad Zero-Guessed-Price Rule (`rules/AGENTS.md`, `skills/shopee-expert-buyer/SKILL.md`, `agents/shopping-auditor.md`):** Explicitly forbids estimated/memory prices or price-less `firecrawl_search` snippets; mandates printing `Giá: Chưa xác thực (cần mở link xem)` and skipping TCO when CAPTCHA blocks live pricing.
- **Manifest & Documentation (`plugin.json`, `README.md`):** Bumped plugin version to `3.1.0` and documented the Zero-Guessed-Price Hard Gate.

## [3.0.0] - 2026-12-28

### Added
- **Deterministic Lifetime ROI Calculator (`skills/shopee-expert-buyer/scripts/roi_calculator.mjs`):** Zero-dependency Node.js ESM CLI and importable module (`evaluateCandidates`) that computes Total Cost of Ownership (TCO) across durables (`price / expectedGoodMonths`), consumables (`price / effectiveUses`), and supplements (`price / effectiveDays`), enforces hard quality-floor and stock gates, ranks passing candidates, and outputs Markdown or `--json` reports.
- **7-Category Vietnam Playbooks (`skills/shopee-expert-buyer/references/category-playbooks.md`):** Domain-specific audit playbooks for (1) Skincare & Personal Care, (2) Supplements & Nutrition, (3) Cookware & Food Contact, (4) PC Peripherals & Electronics, (5) Textiles & Apparel, (6) Home & Health Devices, and (7) Sports Gear — detailing quality floors, red-flag traps, realistic lifespans, A/B/C/D variant traps, and Vietnam-specific factors (humidity/nồm, counterfeit hubs).
- **1–3★ Defect Mining Phase:** Dedicated review-mining step using `get_product_reviews` (`filter: "1"` / `"2"` / `"3"`) to surface real failure modes such as delamination, peeling, counterfeit seals, and short expiration dates.
- **Anti-Counterfeit & Bait-Price Rules:** Explicit detection rules for decoy mini-variants, grey-market counterfeit hubs, and unverified third-party resellers in `scoring-rubric.md`.
- **Automated Test Suite (`tests/test_roi_calculator.mjs`):** Zero-dependency `node:test` + `node:assert/strict` unit and CLI integration tests covering false-economy TCO reversals, the `< 18/25` Quality-Floor Gate, the Out-of-Stock Gate, supplement cost-per-effective-day normalization, and CLI execution.
- **Open-Source Packaging:** Added `LICENSE` (MIT) and `CHANGELOG.md`.

### Changed
- **7-Phase Research Pipeline (`skills/shopee-expert-buyer/SKILL.md`):** Expanded from 6 to 7 phases, integrating `category-playbooks.md`, `roi_calculator.mjs`, 1–3★ defect mining, and parallel `shopping-auditor` delegation for multi-item lists.
- **Structured Subagent Audit Contract (`agents/shopping-auditor.md`):** Upgraded to v3.0 with a strict JSON/Markdown output schema aligned with the 7-phase workflow and deterministic ROI calculator.
- **Always-On Guardrails (`rules/AGENTS.md`):** Tightened v3.0 guardrails for bottom-up `top_sales` discovery, live variant/stock verification, Lifetime ROI (TCO) + `>= 18/25` Quality-Floor gating, 1–3★ defect mining, scientific INCI/material verification, and exact variant selection.
- **Manifest & Documentation (`plugin.json`, `README.md`):** Bumped plugin version to `3.0.0` and overhauled `README.md` with v3.0 architecture, 7-phase pipeline, Lifetime ROI TCO guide, CLI usage, installation, Shopee MCP setup, and CAPTCHA troubleshooting.

## [2.0.0] - 2026-12-27

### Added
- **Live Stock & Variant Verification:** Integrated `get_product_variants` and `get_product_detail` checks to eliminate out-of-stock listings and bait-and-switch variant pricing.
- **Anti-False-Economy Lifetime ROI (TCO) Algorithm & Quality-Floor Gate:** Introduced multi-year TCO (`TCO/month`, cost per effective dose/use) and a hard `>= 18/25` Safety/Material/Durability gate.
- **Zero-Guess Exact Variant Picker:** Added explicit instructions for multi-option Shopee listings (which exact box to click and which sibling variants to avoid).

### Changed
- Upgraded `SKILL.md`, `rules/AGENTS.md`, `agents/shopping-auditor.md`, and `references/scoring-rubric.md` to v2.0.

## [1.0.0] - 2026-12-26

### Added
- Initial release of the **Shopee Smart Buyer** Antigravity plugin (`plugin.json`, `mcp_config.json`, `rules/AGENTS.md`, `agents/shopping-auditor.md`, `skills/shopee-expert-buyer/SKILL.md`, `skills/shopee-expert-buyer/references/scoring-rubric.md`).
- Pre-wired `@bintangtimurlangit/shopee-mcp` for `shopee.vn`.
- Bottom-up `top_sales` discovery, INCI/material verification, and 100-point dual scoring rubric (`70 Objective` + `30 Subjective`).
