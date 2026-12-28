---
name: shopee-expert-buyer
description: End-to-end expert Shopee product researcher and evidence-based auditor (v3.1). Runs a 7-phase workflow combining bottom-up top-sales discovery, ironclad Zero-Guessed-Price & live stock/variant verification, 1-3 star review defect mining, scientific INCI/material auditing, deterministic Lifetime ROI (TCO) & 100-point scoring via scripts/roi_calculator.mjs with priceVerified and >=18/25 Quality-Floor Hard Gates, parallel shopping-auditor delegation for multi-item lists, and Zero-Guess Checkout variant instructions. Use whenever the user asks to find, compare, evaluate, or buy products on Shopee.
---

# Shopee Expert Buyer v3.1 (7-Phase Evidence-Based Pipeline)

Run this 7-phase workflow to turn any single-item or multi-item shopping request into a verified, in-stock, high-ROI buying decision backed by live Shopee data, 1–3★ defect mining, material/biomedical science, deterministic TCO math, and zero-guesswork checkout instructions.

**Core References & Tooling (Load as needed):**
- `references/scoring-rubric.md` — v3.0 100-point Dual Rubric, Quality-Floor Gate (`>= 18/25`), TCO formulas, anti-counterfeit & bait-price rules.
- `references/category-playbooks.md` — 7 Vietnam-calibrated category playbooks (Skincare/Personal Care, Supplements/Nutrition, Cookware/Food Contact, PC Peripherals/Electronics, Textiles/Apparel, Home/Health Devices, Sports Gear) with quality floors, red-flag traps, variant traps, and climate/humidity (`nồm`) factors.
- `scripts/roi_calculator.mjs` — Zero-dependency Node.js ESM script for deterministic TCO calculation, hard-gate enforcement, and 100-point ranking.

---

## Phase 1: Requirement, Category Playbook & Quality-Floor Lock
Extract from the user's prompt (ask only if critically ambiguous; otherwise state assumptions and proceed):
1. **Category & Job-to-Be-Done:** Map the request to its playbook in `references/category-playbooks.md`.
2. **Hard Constraints:** Health/safety rules (e.g., EDC-free / `0% Parfum`, `SLS-free`, uncoated `SUS304`), local environment (e.g., Northern Vietnam humidity/`nồm`, hard water, room-temp storage), and realistic budget.
3. **Functional Quality Floor:** Lock the minimum engineering/material standard below which a product becomes a false economy (`< 18/25` auto-disqualifies, even on a tight budget).
4. **Parallel Delegation for Multi-Item Shopping Lists:**
   - If the user requests **2 or more distinct product categories** (e.g., a full desk setup, skincare routine, or nutrition stack), spawn one `shopping-auditor` subagent per category **in parallel**.
   - Pass each `shopping-auditor` its category constraints, budget share, and Vietnam climate/use context. Wait for all structured audit reports, then synthesize them into a single unified Zero-Guess Checkout plan in Phase 7.

---

## Phase 2: Bottom-Up Market Discovery (`top_sales` First)
**Rule:** Never lock into pre-assumed brand names. Discover what actually dominates Shopee right now.

1. Query `shopee-smart-buyer-shopee` MCP (`search_products`):
   - Pass 1: Generic Vietnamese/English category keywords sorted by `sort: "top_sales"`, `minRating: 4`, `limit: 8–10`.
   - Pass 2 (mandatory for high-counterfeit categories: skincare, supplements, branded peripherals/electronics): Repeat with `officialMallOnly: true`.
2. Record for every candidate:
   - Listing title, search-card price, rating (`⭐`), units sold (`đã bán`), seller location, Mall/Preferred badge, `shopId`, `itemId`, and direct Shopee URL.

---

## Phase 3: Live Stock, Exact Variant & Zero-Guessed-Price Verification
**Never recommend an out-of-stock listing, never score a product using its search-card bait price, and NEVER guess or estimate a price.**

1. **Ironclad Zero-Guessed-Price Rule:**
   - NEVER estimate, extrapolate, or recall prices from memory or from price-less search snippets (e.g., `firecrawl_search` snippets without an explicit `₫` figure on a live listing).
   - Tag every candidate's price provenance using `priceSource`:
     - `"shopee_live_variant"` — exact target variant price verified via `get_product_variants` / `get_product_detail` (preferred).
     - `"shopee_live_search"` — search-card price only (triggers `BAIT_OR_MISMATCH` warning; must verify exact variant before checkout).
     - `"user_screenshot"` — price explicitly provided/confirmed by the user from a live screenshot.
     - `"unverified"` — live price could not be observed (sets `priceVerified: false`, auto-disqualified from ROI/TCO).
2. For the top 3–5 finalists, call `get_product_variants` (and `get_product_detail` when full specs/description are needed) to confirm:
   - The listing is active and the **exact target variant is IN STOCK (`in_stock: true`)**.
   - The **real price of the exact target variant** (defeating bait-and-switch cards that display a 15k mini sample, carrying pouch, or wrong-size option).
   - Every sibling variant (A/B/C/D: size, thickness, version, pack count, scent/color) so you can flag traps inside the same listing.
3. **Anti-Bot / CAPTCHA Boundary:** If Shopee triggers a CAPTCHA or login wall, never attempt to bypass it. Print **`Giá: Chưa xác thực (cần mở link xem)`**, label stock explicitly as *"chưa xác thực tồn kho tự động do CAPTCHA"*, NEVER fabricate a price or run TCO on a guessed price, ask the user to open/verify in browser, and provide a backup Shopee Mall link.

---

## Phase 4: 1–3★ Review Defect Mining (Real-World Failure Audit)
Inflated `4.9★` ratings routinely hide systemic failure modes from 5★ "giao hàng nhanh, chưa dùng" reviews.

1. For every finalist that passes Phase 3, call `get_product_reviews` filtered specifically to negative/critical tiers:
   - `filter: "1"` (1★ critical failures)
   - `filter: "2"` (2★ recurring defects)
   - `filter: "3"` (3★ practical trade-offs & early wear)
2. Mine and classify concrete defect patterns:
   - **Durability / Material Failure:** edge delamination, unstitched fraying, non-stick coating peeling, rubber cracking, sensor spin-out, coil whine, DOA units.
   - **Authenticity / Freshness:** fake or tampered seals, missing Vietnamese sub-labels (`tem phụ`), mismatched batch codes, short expiry dates (`date cận` < 6 months), oxidized/separated serums or oils.
   - **Fulfillment / Variant Traps:** shop shipping wrong variant/size, misleading dimensions/weight, refused warranty.
3. Feed findings directly into the rubric: deduct from *Safety/Material/Durability* or *Market Proof/Authenticity*, or **immediately disqualify** listings showing systemic counterfeit or structural failure reports.

---

## Phase 5: Scientific, INCI & Material Verification
Verify **real composition and physical specs**, never Shopee banner claims:
1. **Skincare / Personal Care / Oral Care:** Pull the full official **INCI** list and screen against `references/scoring-rubric.md` and `references/category-playbooks.md` (`Parfum/Phthalates`, `Parabens`, `Triclosan`, `Oxybenzone`, `SLS`, `Lavender/Tea Tree`).
2. **Supplements / Nutrition:** Verify **chemical form, elemental dosage, and bioavailability** (e.g., Magnesium Glycinate/Citrate vs Oxide, K2 MK-7 vs MK-4, D3 IU per drop/softgel) and cross-check clinical evidence via `PubMed`, `OpenAlex`, `Europe PMC`, or `openFDA`.
3. **Hardware / Cookware / Textiles / Sports Gear:** Verify true engineering specs (`SUS304` uncoated tri-ply vs `PTFE/PFAS`, `95–100% Cotton` vs `"cotton lạnh"` polyester, rounded virgin `PTFE` dots vs unrounded PVC, humidity-resistant stitched cloth vs glued `2mm` pad, GaN thermal/safety certifications).

---

## Phase 6: Deterministic Lifetime ROI (TCO) & 100-Point Scoring
Do NOT do mental arithmetic for final rankings. Use `scripts/roi_calculator.mjs` to enforce deterministic TCO math and hard gates.

1. Prepare a JSON array of finalists using each finalist's **verified exact-variant price** (with `priceVerified` and `priceSource`), expected lifespan or effective units, live stock status, and criterion scores from `references/scoring-rubric.md`:
   - **Hard Gate (`priceVerified`):** NEVER run TCO on a guessed/estimated price. If live price could not be fetched, set `priceVerified: false` and `priceSource: "unverified"` (or omit from TCO and display `Giá: Chưa xác thực (cần mở link xem)`). If `priceSource === "shopee_live_search"`, the script emits a `BAIT_OR_MISMATCH` warning reminding you to verify the exact variant price.
   - **Objective Score (70 pts):**
     1. `Safety, Material / INCI Integrity & Durability` — **0–25 pts** *(Hard Gate: MUST be `>= 18/25`)*
     2. `Scientific Efficacy / Technical Performance` — **0–15 pts**
     3. `True Lifetime ROI (TCO / Cost-per-Effective-Unit)` — **0–15 pts**
     4. `Market Proof, Live Stock & Seller Authenticity` — **0–15 pts**
   - **Subjective Score (30 pts):**
     5. `Real-World UX & Practicality` — **0–15 pts**
     6. `User-Fit Score` — **0–15 pts**
2. Run the calculator:
   ```bash
   node skills/shopee-expert-buyer/scripts/roi_calculator.mjs candidates.json
   # or machine-readable JSON output:
   node skills/shopee-expert-buyer/scripts/roi_calculator.mjs candidates.json --json
   ```
3. Verify the script's hard-gate outputs:
   - Any item with `priceVerified === false` / `priceSource === "unverified"`, `safetyDurability < 18`, or `inStock === false` is automatically moved to **Rejected** with its exact failure reason (`PRICE_UNVERIFIED`, `QUALITY_FLOOR_FAIL`, `OUT_OF_STOCK`).
   - Verdict Tiers: `85–100` (**Strong Buy**), `75–84` (**Recommended / Conditional**), `< 75` or gate failure (**Reject**).

---

## Phase 7: Zero-Guess Checkout Output
Present the final recommendation using this exact structure so the buyer can click and check out with zero ambiguity:

```markdown
### 1. Top Pick (Best Lifetime ROI) — [Product Name]
- **Score:** `XX/100` (`Objective XX/70` + `Subjective XX/30`) — **[Strong Buy / Recommended]**
- **Live Stock:** `Còn hàng` *(or `Chưa xác thực do CAPTCHA` + Backup Mall Link)*
- **Exact Variant Price & TCO:** `XXX,000₫` (`priceSource`: `shopee_live_variant`) → **`X,XXX₫ / tháng`** *(or `/ ngày hiệu quả` / `/ lần dùng`; if live price is blocked by CAPTCHA, print **`Giá: Chưa xác thực (cần mở link xem)`** and DO NOT compute TCO or guess a number)*
- **Shopee Link:** [Shop Name (Mall/Preferred)](https://shopee.vn/...)
- **Zero-Guess Variant Selection ("Bấm đúng ô phân loại nào"):**
  - **Bấm đúng ô:** `[Exact variant name: model + size/thickness/pack + color]` (`XXX,000₫`)
  - **Tránh các ô cùng link:**
    - `[Sibling variant A]` — *[1-line technical reason, e.g., thin 2mm glued base peels in 4 months]*
    - `[Sibling variant B]` — *[1-line technical reason, e.g., scented version contains Parfum]*
- **1–3★ Review Defect Check:** *[Summary of critical reviews inspected: real failure modes or confirmation of no systemic defects]*
- **Scientific / Material Audit:** *[Why this beats cheaper traps and pricier brand-taxed options]*

### 2. Value Alternative (Still >= 18/25 Quality Floor) — [Product Name]
*(Same fields as Top Pick — NEVER recommend sub-floor junk just to hit a lower sticker price.)*

### 3. Rejected Top-Sellers & False-Economy Traps
| Product (Shopee Top-Seller / Cheap Trap) | Card vs. Real Price | Gate / Metric Failed | Exact Scientific, TCO, or 1–3★ Defect Reason |
| :--- | :--- | :--- | :--- |
| [Item A] | `55k` | Quality Floor (`12/25`) & TCO (`13.8k/mo`) | Glued 2mm pad delaminates in 4 months; 1–3★ reviews confirm curling edges & muddy glide in humidity |
| [Item B] | `89k` (bait `29k`) | Bait Price & 1–3★ Defects | 29k card is mini travel size; 1★ reviews report broken seal & short expiry (`date cận`) |
```
