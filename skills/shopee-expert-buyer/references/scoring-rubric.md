# Scoring Rubric, Lifetime ROI (TCO) & Scientific Reference Matrix (v2.0)

## 1. Anti-False-Economy Lifetime ROI (TCO) Algorithm

Never rank products by raw Shopee listing price. Always evaluate **True Lifetime ROI**:

1. **Quality-Floor Gate (Mandatory Pre-Filter):**
   - Before scoring ROI, check whether the product clears the category's **minimum durability, safety, and functional floor**.
   - **Rule:** A product scoring **`< 18/25`** on *Safety, Material Integrity & Durability* is **automatically disqualified** — it can NEVER be recommended as a "Budget Pick".
   - **False-Economy Trap Examples (Always Reject):**
     - `30k–80k` unbranded glued mousepads (`2mm` / recycled rubber): delaminate or turn muddy in 3–6 months -> higher yearly TCO than a `140k–160k` stitched humidity-resistant pad lasting 24–36 months.
     - `10k` unrounded black PVC mouse feet: scratch cloth pads in 2 weeks -> destroys a `150k+` pad.
     - `40k–130k` coated aluminum frying pans: PTFE coating scratches/leaches within 6–12 months -> higher 5-year TCO and health hazard vs uncoated `180k–330k` Tri-ply Inox 304 lasting 10+ years.
     - `"Cotton lạnh"` polyester underwear (`150k`): traps scrotal heat despite high sales.

2. **TCO / Normalized Unit Formulas:**
   - **Durables:** `TCO_monthly = Variant_Price / Expected_Good_Lifespan_Months`
   - **Consumables:** `Cost_per_Use = Variant_Price / Effective_Uses` (e.g., 40 PTFE dots at 65k, 6 dots/change -> ~6.6 changes -> `~9.8k/change`).
   - **Supplements:** `Cost_per_Effective_Day = Variant_Price / (Total_Units / Daily_Effective_Units)` (e.g., 2000 IU D3/day, 15mg elemental Zinc/day).
   - **Bait-and-Switch Guard:** Always use the price of the **exact recommended variant** (verified via `get_product_variants`), NOT the search-card minimum price (which is often a tiny sample or accessory).

---

## 2. 100-Point Dual Scoring Rubric (v2.0)

### A. Objective Score (70 Points)

| Criterion | Weight | Scoring Anchors |
| :--- | :---: | :--- |
| **1. Safety, Material / INCI Integrity & Durability** *(Hard Gate: >= 18)* | **25** | `22–25`: Verified clean INCI/material, zero red-flag hazards, proven multi-year durability.<br>`18–21`: Passes Quality Floor with minor non-critical compromise.<br>`0–17`: **AUTO-DISQUALIFY** (contains EDCs/SLS/PFAS, poor durability, high delamination/failure risk). |
| **2. Scientific Efficacy / Technical Performance** | **15** | `13–15`: Backed by Grade A/B clinical trials or verified engineering specs (e.g., low stick-slip, humidity-resistant weave, bioavailable salt form).<br>`8–12`: Adequate performance with minor limitations.<br>`0–7`: Under-dosed, poor sensor tracking, or unsupported marketing hype. |
| **3. True Lifetime ROI (TCO / Cost-per-Unit)** | **15** | `13–15`: Top-quartile TCO/month or cost/effective dose among Quality-Floor passers.<br>`8–12`: Fair lifetime cost.<br>`0–7`: Brand-taxed or poor lifespan-to-price ratio. |
| **4. Market Proof, Live Stock & Seller Authenticity** | **15** | `13–15`: Confirmed **In Stock**, Shopee Mall / Official Store or `>= 5k+` sold, `>= 4.8★`, low fake risk.<br>`8–12`: Reputable shop (`500–5k` sold, `>= 4.8★`) or stock unverified due to anti-bot (backup provided).<br>`0–7`: Out of stock, low sales, or high counterfeit risk. |

### B. Subjective Score (30 Points)

| Criterion | Weight | Scoring Anchors |
| :--- | :---: | :--- |
| **5. Real-World UX & Practicality** | **15** | `13–15`: Great daily usability (non-greasy, quiet, easy to clean, humidity-stable, fast local shipping).<br>`8–12`: Minor friction.<br>`0–7`: Annoying UX (strong rubber VOC odor, sticky in humidity, cold-chain only). |
| **6. User-Fit Score** | **15** | `13–15`: Matches user's exact budget, climate, lifestyle, and use case.<br>`8–12`: Good fit with minor trade-offs.<br>`0–7`: Misaligned with user's routine. |

### C. Verdict Tiers
- **`85–100`**: **Strong Buy** — Best Lifetime ROI + clears all scientific/material gates.
- **`75–84`**: **Recommended / Conditional** — Solid buy; note specific trade-offs.
- **`< 75` or `< 18/25` on Safety/Durability or Out of Stock**: **Reject / Do Not Recommend**.

---

## 3. Mandatory Variant Selection Checklist
Whenever a Shopee listing contains multiple selectable options (A/B/C/D), always specify:
1. **Exact Variant to Click:** Model/version + Size/Dimensions + Thickness/Weight + Color/Pack count.
2. **Sibling Variants to Avoid:** Explicitly name confusing/overpriced/wrong-use variants inside the same link (e.g., `Air`/`Pro` foam skates on cloth pads, `900x400mm` desk mats when user asked for compact mouse pad, `2mm` thin pads, `Lavender/Tea Tree` soap variants, `Daily Moisture` scented wash vs `Soothing Relief` fragrance-free).

---

## 4. Red-Flag INCI & Material Watchlist

| Category | Watchlist / Red Flags | Scientific / Engineering Basis |
| :--- | :--- | :--- |
| **Endocrine Disruptors (EDCs)** | `Parfum / Fragrance` (phthalate carrier), `Parabens`, `Triclosan`, `Oxybenzone`, `Octinoxate` | Potential anti-androgenic / weak estrogenic activity; unnecessary chronic dermal load. |
| **Endocrine-Cautious Essential Oils** | `Lavandula angustifolia` (Lavender), `Melaleuca alternifolia` (Tea Tree) | In-vitro & clinical case evidence of weak estrogenic/anti-androgenic activity. |
| **Oral Care Irritants** | `Sodium Lauryl Sulfate (SLS)` | Disrupts oral mucosa; RCTs show SLS-free toothpaste reduces recurrent aphthous ulcers. |
| **Cookware & Food Contact** | `PTFE / Teflon / PFAS` coatings, `BPA / BPS` plastics, polystyrene foam (`hộp xốp`) | Thermal degradation & chemical leaching; use uncoated **SUS304** and **Borosilicate glass**. |
| **Textiles** | `"Cotton lạnh"` (Polyester/Spandex), tight synthetic briefs | Higher scrotal thermal insulation; prefer **95–100% Cotton**. |
| **PC Peripherals (Pads & Skates)** | Unbranded glued `2mm` pads, PU leather pads (sensor skip + sweat), unrounded `10k` black PVC skates | High stick-slip (`μ_s >> μ_k`), hygroscopic muddiness in humid climates, edge delamination, and cloth pad abrasion. |
