# Scoring Rubric, Lifetime ROI (TCO), Anti-Counterfeit & Scientific Matrix (v3.0)

> **Core Principle:** Never rank Shopee products by raw search-card sticker price. Every recommendation MUST pass the **Live Stock Gate** and the **Quality-Floor Gate (`>= 18/25`)**, defeat **Bait-Price & Counterfeit traps**, and win on **True Lifetime ROI (TCO / Cost-per-Effective-Unit)**.

---

## 1. Mandatory Pre-Filters (Hard Gates)

Before ranking any candidate, enforce both hard gates. Failing either gate triggers **immediate auto-disqualification** — the item goes straight to the **Rejected** table and can NEVER be recommended as a "Budget Pick".

1. **Quality-Floor Gate (`safetyDurability >= 18/25`):**
   - Evaluates *Safety, Material / INCI Integrity & Durability*.
   - Any candidate scoring **`< 18/25`** is **auto-disqualified**, regardless of how cheap its sticker price or how high its sales volume is.
2. **Live Stock Gate (`inStock !== false`):**
   - Verified via `get_product_variants` (or `get_product_detail`) on the **exact target variant** (not just the parent listing).
   - Any candidate with `inStock: false` is **auto-disqualified**.
   - *CAPTCHA fallback:* If Shopee's anti-bot CAPTCHA blocks automated stock checks, do NOT bypass it; mark `stockStatus: "unverified_captcha"` (keeps `inStock` as `null`/`undefined`, not `false`), cap Market Proof accordingly, and attach a backup Shopee Mall link.

### Classic False-Economy Traps (Always Reject)
- **`30k–80k` unbranded glued mousepads (`2mm` / recycled rubber):** Delaminate or turn muddy in Vietnam humidity within 3–6 months -> higher monthly TCO (`13.8k/mo`) than a `150k` stitched humidity-resistant pad lasting 30 months (`5.0k/mo`).
- **`10k` unrounded black PVC mouse skates:** Abrade cloth pads in 2 weeks -> destroys a `150k+` mousepad.
- **`40k–130k` thin PTFE-coated aluminum pans:** Non-stick coating scratches/degrades in 6–12 months -> higher 5-year TCO and chemical exposure vs uncoated `200k–350k` Tri-ply Inox 304 lasting 10+ years.
- **`"Cotton lạnh"` (Polyester/Spandex) underwear (`100k–150k`):** Traps heat and moisture in humid tropical climates despite tens of thousands of sales.
- **Low-dose / oxide-form supplements:** Cheap `MgO` (Magnesium Oxide, ~4% bioavailability) or `1000 IU` D3 sold at a low bottle price that costs more per effective daily dose than a higher-potency bioavailable bottle.

---

## 2. Explicit Lifetime ROI (TCO) Formulas

Always compute TCO using the **verified price of the exact recommended variant** (after standard shop/platform voucher if applicable, never the search-card bait price).

### A. Durables (`mode: "durable"`)
*Mousepads, cookware, mice, chargers, bottles, sports gear, appliances.*

$$\text{TCO}_{\text{monthly}} = \frac{\text{Variant\_Price} + \text{Annual\_Maintenance\_Cost} \times \frac{\text{Expected\_Good\_Months}}{12}}{\text{Expected\_Good\_Months}}$$

*(When `Annual_Maintenance_Cost = 0`, simplifies to `Variant_Price / Expected_Good_Months`.)*

- **Definition of `Expected_Good_Months`:** Months of **in-spec performance** before coating scratches, cloth turns muddy/peels, battery degrades below 70%, or soleplate separates — NOT "until it literally turns to dust".
- **Example:**
  - Trap pad: `55,000₫ / 4 months = 13,750₫/month`
  - Quality pad (e.g., Fantech Agile MP453): `150,000₫ / 30 months = 5,000₫/month` -> **2.75x lower TCO/month** and superior UX.

### B. Consumables (`mode: "consumable"`)
*PTFE mouse skates, cleansers, toothpaste, sunscreen, water filter cartridges, grip tape.*

$$\text{Effective\_Uses} = \frac{\text{Total\_Units}}{\text{Units\_per\_Use}} \qquad \Longrightarrow \qquad \text{Cost\_per\_Effective\_Use} = \frac{\text{Variant\_Price}}{\text{Effective\_Uses}}$$

- **Example:** 40 virgin PTFE dots at `65,000₫`, using `6 dots/change` -> `6.67 changes` -> **`~9,750₫/change`**.
- **Skincare / Sunscreen example:** 50 ml bottle at `250,000₫` at clinical `1.25 ml/application` (face + neck) -> `40 uses` -> **`6,250₫/use`**.

### C. Supplements (`mode: "supplement"`)
*Vitamin D3/K2, Magnesium, Zinc, Omega-3 (EPA+DHA), Creatine, Whey Protein.*

$$\text{Effective\_Days} = \frac{\text{Total\_Units} \times \text{Unit\_Strength}}{\text{Daily\_Effective\_Target}} \qquad \Longrightarrow \qquad \text{Cost\_per\_Effective\_Day} = \frac{\text{Variant\_Price}}{\text{Effective\_Days}}$$

*(For multi-ingredient or elemental dosing, always use **elemental** or **active** mass — e.g., elemental Mg, elemental Zn, combined EPA+DHA mg, actual protein grams — never raw compound weight.)*

- **Example (Vitamin D3, target `2,000 IU/day`):**
  - Product A: `1,000 IU × 100 softgels` at `120,000₫` -> `50 effective days` -> **`2,400₫/day`**
  - Product B: `2,000 IU × 120 softgels` at `180,000₫` -> `120 effective days` -> **`1,500₫/day`** -> **Product B is 37.5% cheaper per effective day** despite a 50% higher sticker price.

---

## 3. 100-Point Dual Scoring Rubric (v3.0)

Deterministic calculation is implemented in `scripts/roi_calculator.mjs`.

### A. Objective Score (70 Points)

| # | Criterion | Weight | Scoring Anchors |
| :-: | :--- | :-: | :--- |
| **1** | **Safety, Material / INCI Integrity & Durability** *(Hard Gate: >= 18)* | **25** | `22–25`: Verified clean INCI/material, zero red-flag hazards, proven multi-year durability or third-party lab certification.<br>`18–21`: Passes Quality Floor with minor non-critical trade-off.<br>`0–17`: **AUTO-DISQUALIFY** (EDCs/SLS/PFAS, unrounded PVC, glued 2mm pad, fake GaN, oxide-only mineral, delamination/hazard risk). |
| **2** | **Scientific Efficacy / Technical Performance** | **15** | `13–15`: Backed by Grade A/B clinical trials or verified engineering specs (bioavailable salt, clinical dose, low stick-slip, humidity-resistant weave, certified PD/PPS protocol).<br>`8–12`: Adequate performance with documented limitations.<br>`0–7`: Under-dosed, poor sensor tracking, unverified marketing claims. |
| **3** | **True Lifetime ROI (TCO / Cost-per-Effective-Unit)** | **15** | `13–15`: Top-quartile TCO/month or cost/effective-unit among Quality-Floor passers.<br>`8–12`: Fair lifetime cost.<br>`0–7`: Heavy brand tax or poor lifespan-to-price ratio.<br>*(Note: `roi_calculator.mjs` can auto-score this 6–15 proportionally from normalized TCO when omitted.)* |
| **4** | **Market Proof, Live Stock & Seller Authenticity** | **15** | `13–15`: Confirmed **In Stock**, Shopee Mall / Authorized Official Store or `>= 5k` sold, `>= 4.8★`, clean 1–3★ review audit, zero counterfeit signals.<br>`8–12`: Reputable shop (`500–5k` sold, `>= 4.8★`), or stock unverified due to CAPTCHA (with backup Mall link).<br>`0–7`: Out of stock (**auto-disqualified**), low proof, or counterfeit/short-expiry red flags in 1–3★ reviews. |

### B. Subjective Score (30 Points)

| # | Criterion | Weight | Scoring Anchors |
| :-: | :--- | :-: | :--- |
| **5** | **Real-World UX & Practicality** | **15** | `13–15`: Frictionless daily use (non-greasy, quiet, easy to clean, humidity-stable in VN nồm, fast local shipping).<br>`8–12`: Minor manageable friction.<br>`0–7`: Annoying UX (strong rubber VOC odor, muddy in humidity, giant hard-to-swallow pills, noisy). |
| **6** | **User-Fit Score** | **15** | `13–15`: Matches buyer's exact budget, climate, body/setup constraints, and routine.<br>`8–12`: Good fit with minor compromise.<br>`0–7`: Misaligned with stated constraints. |

### C. Verdict Tiers
- **`85–100` (all gates passed):** **Strong Buy** — Best Lifetime ROI + clears all scientific/material/stock gates.
- **`75–84` (all gates passed):** **Recommended** — Solid buy; note exact trade-offs.
- **`< 75` OR `safetyDurability < 18` OR `inStock === false`:** **Reject** — Do not recommend; list in Rejected table with exact failure reason(s).

---

## 4. Anti-Counterfeit & Bait-Price Detection Rules (v3.0)

### A. Bait-and-Switch Price Traps ("Giá mồi")
Shopee search cards display the **cheapest SKU** inside a multi-variant listing. Sellers exploit this by bundling a tiny accessory or sample (`5ml` sachet, `1` spare clip, `200×250mm` mini pad, empty pouch, single screw) alongside the real product.
- **Detection Rule:** Compute `baitPriceRatio = targetVariantPrice / cardMinPrice`.
  - If `baitPriceRatio >= 2.5`, trigger a **`BAIT_PRICE_WARNING`** flag.
  - Always audit and compute ROI strictly on **`targetVariantPrice`** verified via `get_product_variants`, NEVER `cardMinPrice`.

### B. Anti-Counterfeit & Defect Mining Rules (Shopee VN)
High-counterfeit categories (Supplements, Skincare, Branded Mice/Chargers, Sports Boots) require mandatory authenticity checks:
1. **Price-Floor Anomaly:** Listing price `< 55–60%` of Shopee Mall / Official Distributor MSRP without an official platform mega-sale voucher -> **High Counterfeit Risk** (cap Market Proof `<= 5/15` or drop `safetyDurability < 18` for ingestibles/skincare).
2. **1–3★ Review Defect Mining (`get_product_reviews` with `filter: "1"`, `"2"`, `"3"`):**
   - Scan negative reviews for **systemic failure modes** (ignore isolated courier complaints):
     - *Counterfeit signals:* `"hàng giả"`, `"fake"`, `"mùi lạ"`, `"chữ in mờ"`, `"seal rách"`, `"không check được mã"`, `"khác hàng Mall"`.
     - *Freshness / Storage signals:* `"date cận"`, `"hết hạn"`, `"vón cục"`, `"chảy dầu"`, `"oxy hóa"` (critical for Omega-3, Vitamin C, Sunscreen, Whey).
     - *Durability signals:* `"bong viền"`, `"rít sau 1 tháng"`, `"tróc chống dính"`, `"chập chờn"`, `"nóng ran"`.
3. **Store Verification Hierarchy:**
   - **Tier 1 (Preferred):** Shopee Mall / Authorized Brand Official Store / Authorized Pharmacy Chains (e.g., Pharmacity, Long Châu, Guardian, Hasaki, Watsons).
   - **Tier 2 (Acceptable for non-ingestibles):** Preferred / Shop Yêu Thích+ with `>= 4.8★`, `>= 1,000` sold, clean 1–3★ audit, and verifiable warranty/distributor stamp (`tem phụ` / `tem bảo hành`).
   - **Tier 3 (Reject for ingestibles/skincare/power electronics):** Unverified "xách tay không bill" shops, newly created shops cloning Mall thumbnails, or shops with mixed-batch authenticity complaints.

---

## 5. Mandatory Variant Selection Checklist

Whenever a recommended Shopee listing has multiple selectable options (A/B/C/D):
1. **Exact Variant to Click:** State the exact model/version, size/dimensions, thickness/weight, concentration/count, and color.
2. **Sibling Variants to Avoid:** Explicitly name confusing, inferior, or wrong-use variants inside the *same* listing (e.g., `2mm` thin pad vs `4mm` stitched pad; `Air/Pro` foam-backed skates on cloth; `Daily Moisture` scented wash vs `Soothing Relief` fragrance-free; `USB-A only` vs `PD PPS` charger).

---

## 6. Red-Flag INCI, Supplement & Material Watchlist

| Domain | Watchlist / Red Flags | Scientific / Engineering Basis |
| :--- | :--- | :--- |
| **Endocrine Disruptors (EDCs)** | `Parfum / Fragrance` (phthalate carrier), `Parabens` (butyl/propyl), `Triclosan`, `Oxybenzone (BP-3)`, `Octinoxate` | Potential anti-androgenic / weak estrogenic activity; unnecessary chronic dermal load. |
| **Endocrine-Cautious Essential Oils** | `Lavandula angustifolia` (Lavender), `Melaleuca alternifolia` (Tea Tree) | In-vitro & clinical case evidence of weak estrogenic/anti-androgenic activity in leave-on/daily products. |
| **Oral Care Irritants** | `Sodium Lauryl Sulfate (SLS)` | Disrupts oral mucosa; RCTs show SLS-free toothpaste reduces recurrent aphthous ulcers. |
| **Supplements (Low Bioavailability / Adulteration)** | `Magnesium Oxide` (as primary Mg), `Zinc Oxide`, proprietary blends hiding active mg, unverified `"xách tay"` whey/creatine without batch COA | Poor absorption (~4% for MgO), GI distress, amino-spiking or counterfeit risk. Prefer glycinate/citrate/picolinate, IFOS/USP/NSF-verified or official Mall brands. |
| **Cookware & Food Contact** | `PTFE / Teflon / PFAS` non-stick coatings, `BPA / BPS` plastics, polystyrene foam (`hộp xốp`), thin single-ply `Inox 201` (leaches Mn/Ni in acid) | Thermal degradation, coating delamination, and chemical leaching. Prefer uncoated **Tri-ply SUS304** (18/8 or 18/10), **Cast Iron / Carbon Steel**, and **Borosilicate glass**. |
| **Textiles** | `"Cotton lạnh"` (Polyester/Spandex), tight synthetic briefs | Traps scrotal heat and sweat in humid climates; prefer **95–100% Cotton**, Modal, or Bamboo-viscose with breathable weave. |
| **PC Peripherals & Power** | Unbranded glued `2mm` pads, PU leather pads (sensor skip + sweat), unrounded `10k` black PVC skates, uncertified `"100W GaN"` chargers without OCP/OVP/thermal protection | High stick-slip (`μ_s >> μ_k`), hygroscopic muddiness in VN humidity, pad abrasion, fire/ripple damage to laptops & phones. |
