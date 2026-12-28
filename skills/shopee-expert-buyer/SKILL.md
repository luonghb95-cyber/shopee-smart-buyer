---
name: shopee-expert-buyer
description: End-to-end expert Shopee product researcher and evidence-based auditor (v2.0). Discovers top-selling products via generic category search, verifies live stock and exact variants, applies an anti-false-economy Lifetime ROI (TCO) and Quality-Floor algorithm, audits INCI/materials/supplements against scientific literature, scores finalists on a 100-point rubric, and tells the buyer exactly which variant box to click. Use whenever the user asks to find, compare, evaluate, or buy products on Shopee.
---

# Shopee Expert Buyer v2.0 (A-to-Z Evidence-Based Research)

Run this 6-phase workflow to turn any shopping request into a verified, in-stock, high-ROI buying decision backed by live Shopee data, material/biomedical science, and exact checkout instructions.

Load `references/scoring-rubric.md` whenever scoring products, calculating Lifetime ROI (TCO), or auditing INCI/materials/supplements.

---

## Phase 1: Requirement, Budget & Quality-Floor Lock
Extract from the user's prompt (ask only if critically ambiguous; otherwise state assumptions and proceed):
- **Product category & goal:** What exact job must the product do?
- **Hard constraints:** Health/safety rules (e.g., EDC-free/0% Parfum, SLS-free, uncoated Inox 304), environment (e.g., Hanoi humidity, concrete wall vs turf, room-temp storage).
- **Functional Quality Floor:** Define the **minimum engineering/material standard** below which a product becomes a false economy (breaks, delaminates, irritates, or underperforms early). Never recommend items below this floor, even on a tight budget.

---

## Phase 2: Bottom-Up Market Discovery (`top_sales` First)
**Rule:** Do NOT search only by pre-assumed brand names. Discover what dominates Shopee right now.

1. Query Shopee using `shopee-smart-buyer-shopee` MCP (`search_products`):
   - Use **generic category keywords** sorted by `sort: "top_sales"`, `minRating: 4`, `limit: 8–10`.
   - Run a second pass with `officialMallOnly: true` for high-counterfeit categories (supplements, skincare, branded peripherals).
2. Capture for every candidate:
   - Title, exact listing price + voucher price, rating (`⭐`), units sold (`đã bán`), seller location, `shopId`, `itemId`, and direct URL.

---

## Phase 3: Live Stock Check, Variant Mapping & Lifetime ROI (TCO) Audit
**Never recommend an out-of-stock listing or a false-economy cheap trap.**

1. **Stock & Variant Verification:**
   - For the top 3–5 finalists, call `get_product_variants` (or `get_product_detail`) to confirm:
     - The listing is active and the **exact target variant is IN STOCK (`in_stock: true`)**.
     - Exact price of the **target variant** (not the bait-and-switch cheapest mini variant shown on the search card!).
   - If Shopee's anti-bot CAPTCHA blocks `get_product_variants` / `get_product_detail`, do NOT bypass it—explicitly label stock as *"chưa xác thực tồn kho tự động do CAPTCHA"* and include a backup Mall link + `sortBy=sales` fallback.
2. **True Lifetime ROI (TCO) Calculation:**
   - **Durables** (mousepads, pans, bottles, gear):
     $$\text{TCO/tháng} = \frac{\text{Giá phân loại đạt chuẩn}}{\text{Số tháng dùng còn tốt (trước khi rít / bung / hỏng)}}$$
     *Example:* A 55k unbranded pad that gets muddy/peels in 4 months costs `13.8k/month` with poor UX; a 150k Fantech Agile MP453 lasting 30 months costs `5k/month` with superior UX -> **the 150k pad has 2.7x better ROI!**
   - **Consumables / Supplements / Food:**
     $$\text{Giá/đơn vị hiệu quả} = \frac{\text{Giá phân loại}}{\text{Số liều hiệu quả / Số lần thay / Số tháng dùng}}$$
     *(e.g., `₫/lần thay feet`, `₫/ngày 2000 IU D3`, `₫/25g protein`, `₫/100ml`).*
   - **Quality-Floor Gate:** Any item that fails basic durability, material integrity, or safety is **disqualified immediately** regardless of how cheap its sticker price is.

---

## Phase 4: Scientific, INCI & Material Verification
Verify **real composition and physical specs**, never Shopee banner claims:
1. **Cosmetics / Personal Care / Oral Care:** Pull full official **INCI** and screen against `references/scoring-rubric.md` (`Parfum/Phthalates`, `Parabens`, `Triclosan`, `Oxybenzone`, `SLS`, `Lavender/Tea Tree`).
2. **Supplements / Food:** Verify **chemical form & bioavailability** and grade clinical evidence (`PubMed`, `OpenAlex`, `Europe PMC`, `openFDA`).
3. **Hardware / Peripherals / Cookware / Textiles:** Verify real engineering specs (e.g., `SUS304` uncoated vs `PTFE/PFAS`, `95–100% Cotton` vs `"cotton lạnh"` polyester, hardened virgin `PTFE` rounded dots vs unrounded PVC, `low-profile stitched` humidity-resistant cloth vs cheap glued pad).

---

## Phase 5: 100-Point Dual Scoring Rubric (v2.0 with Quality-Floor Gate)
Score every finalist explicitly using `references/scoring-rubric.md`:
- **Objective Score (70 pts):**
  1. `Safety, Material / INCI Integrity & Durability` — **0–25 pts** *(Hard Gate: MUST score `>= 18/25` to be recommended!)*
  2. `Scientific Efficacy / Technical Performance` — **0–15 pts**
  3. `True Lifetime ROI (TCO / Cost-per-Effective-Unit)` — **0–15 pts**
  4. `Market Proof, Stock & Seller Authenticity` — **0–15 pts**
- **Subjective Score (30 pts):**
  5. `Real-World UX & Practicality` — **0–15 pts**
  6. `User-Fit Score` — **0–15 pts**

---

## Phase 6: Actionable Decision Output (Zero-Guess Checkout)
Every recommendation MUST include:
1. **Top Pick (Best Lifetime ROI)** + **Value Alternative** (still clearing the Quality Floor — NO junk picks!), showing:
   - Score breakdown (`Objective /70` + `Subjective /30` = `Total /100`)
   - Live stock status (`Còn hàng` / backup link)
   - Exact variant price + **TCO / Cost-per-Effective-Unit**
   - Direct clickable Shopee link
2. **Exact Variant Selection Guide ("Bấm đúng ô phân loại nào"):**
   - For every multi-variant link, explicitly state **which exact option (size, version, color, pack, thickness) to click** AND **which sibling options in the same listing to AVOID** (with 1-line technical reason).
3. **Scientific / Material Audit Summary** (why this product beats cheaper/more expensive alternatives).
4. **Rejected Top-Sellers & False-Economy Traps Table** (popular or ultra-cheap items eliminated + exact reason).
