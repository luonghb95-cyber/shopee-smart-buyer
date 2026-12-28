---
name: shopee-expert-buyer
description: End-to-end expert Shopee product researcher and evidence-based auditor. Discovers top-selling products via generic category search, audits prices and cost-per-unit ROI, verifies INCI/material/supplement claims against biomedical and toxicological literature (PubMed, OpenAlex, openFDA), scores finalists on a 100-point objective + subjective rubric, and flags rejected top-sellers. Use whenever the user asks to find, compare, evaluate, or buy products on Shopee.
---

# Shopee Expert Buyer (A-to-Z Evidence-Based Research)

Run a rigorous 6-phase workflow to turn any vague shopping request ("tìm chảo inox", "tìm dầu gội sạch", "mua vitamin D3") into a verified, scored buying decision backed by live Shopee data and scientific evidence.

Load `references/scoring-rubric.md` whenever scoring products or auditing INCI/materials/supplements.

---

## Phase 1: Requirement & Constraint Lock
Extract from the user's prompt (ask only if critically ambiguous; otherwise state assumptions and proceed):
- **Product category & goal:** What problem is the product solving?
- **Hard constraints:** Budget ceiling, skin/health sensitivities (e.g., acne, winter mouth ulcers/SLS-free, EDC-free/testosterone-safe, uncoated cookware), shipping region (e.g., Hanoi/HCM).
- **Usage context:** Daily frequency, storage conditions (room temp vs fridge), portability.

---

## Phase 2: Bottom-Up Market Discovery (`top_sales` First)
**Rule:** Do NOT search only by old or pre-assumed brand names. Discover what is actually selling best on Shopee right now.

1. Query Shopee using `shopee-smart-buyer-shopee` MCP (`search_products`):
   - Use **generic category keywords** (e.g., `"bình giữ nhiệt inox 304"`, `"chảo inox 304 không chống dính"`, `"dầu gội không hương liệu"`, `"vitamin d3 k2"`).
   - Set `sort: "top_sales"`, `minRating: 4`, `limit: 8–10`.
   - Run a second targeted pass with `officialMallOnly: true` if counterfeit risk is high (supplements, skincare, electronics).
2. Capture for every candidate:
   - Title, exact listing price + voucher price, rating (`⭐`), units sold (`đã bán`), seller location, Mall/Star+ badge, `shopId`, `itemId`, and direct URL.
3. If `shopee-smart-buyer-shopee` is not yet signed in, guide the user to run `login` once. If `get_product_detail` hits a Shopee anti-bot check, do NOT attempt to bypass it—use official manufacturer specs, INCI decoders, and biomedical search in Phase 4.

---

## Phase 3: Price, Cost-Per-Unit & Authenticity Audit
Raw listing prices lie. Normalize every candidate:
- **Cost per effective unit:**
  - Liquids/Skincare: `₫ / 100ml` or `₫ / tháng dùng`
  - Supplements: `₫ / liều hiệu quả/ngày` (e.g., cost per `2000 IU` Vitamin D3, cost per `15mg` elemental Zinc, cost per `5g` Creatine)
  - Food/Protein: `₫ / 25g Protein`
  - Durables (cookware, bottles, gear): expected lifespan cost (`₫ / năm`)
- **Seller Trust Filter:**
  - Prefer **Shopee Mall / Official Store**, high historical sales (`>= 500–1,000+` for mass items; `>= 100+` for niche medical/specialty), rating `>= 4.8★`, local shipping hub when possible.
  - Flag suspiciously cheap imported supplements/cosmetics (high counterfeit risk).

---

## Phase 4: Scientific, INCI & Material Verification
For the top 4–8 candidates, verify **real composition**, never marketing copy:

1. **Cosmetics / Personal Care / Oral Care:**
   - Retrieve full **INCI list** from official brand site / INCI database / pharmacy listing.
   - Check against the Red-Flag Toxicology list in `references/scoring-rubric.md` (`Parfum/Fragrance`, `Phthalates`, `Parabens`, `Triclosan`, `Oxybenzone/Octinoxate`, `SLS` for mouth-ulcer-prone users, `Lavender/Tea Tree oil` if endocrine-cautious).
2. **Supplements / Nutraceuticals / Food:**
   - Verify **chemical form & bioavailability** (e.g., Zinc Glycinate/Gluconate vs Oxide; Vitamin K2 MK-7 vs MK-4; Creatine Monohydrate Unflavored vs blends; Potassium salt ratio; heavy metal/additive profile).
   - When claims are uncertain or contested, query biomedical literature (`PubMed`, `OpenAlex`, `Europe PMC`, `openFDA`, or peer-reviewed web sources) to grade clinical evidence (`Grade A: Meta-analysis/RCT` -> `Grade D: Marketing claim only`).
3. **Cookware / Bottles / Textiles / Gear:**
   - Verify exact material grade: **SUS304 / SUS316 uncoated** vs coated aluminum (`PFAS/PTFE`); **Borosilicate glass** vs plastic (`BPA/BPS`); **95–100% Cotton** vs "cotton lạnh" (Polyester/Spandex); **PU leather** vs cheap PVC/rubber.

---

## Phase 5: 100-Point Dual Scoring Rubric (Objective + Subjective)
Score every finalist explicitly using `references/scoring-rubric.md`:

- **Objective Score (70 pts):**
  1. `Safety & Composition / INCI / Material Integrity` — **0–25 pts**
  2. `Scientific Efficacy & Evidence Grade` — **0–15 pts**
  3. `Price-to-Value (Normalized Cost-per-Unit ROI)` — **0–15 pts**
  4. `Market Proof & Seller Authenticity (Sales, Rating, Mall)` — **0–15 pts**
- **Subjective Score (30 pts):**
  5. `Real-World UX & Practicality` (texture, scent, ease of cleaning/use, shelf-stability, shipping speed) — **0–15 pts**
  6. `User-Fit Score` (alignment with user's budget, climate, lifestyle, constraints) — **0–15 pts**

**Hard Disqualification Rule:** Any product failing a user's **Hard Constraint** (e.g., contains `Parfum` when user requested EDC-free, contains `SLS` when user requested ulcer-safe, has Teflon coating when user requested uncoated Inox) is **automatically moved to Rejected Top-Sellers**, regardless of sales volume.

---

## Phase 6: Structured Decision Output
Present the verdict concisely and actionably:
1. **Top Pick (Best Overall)** + **Budget Pick (Best ROI)** with exact score breakdown (`Objective /70` + `Subjective /30` = `Total /100`), live Shopee price, `đã bán`, rating, cost-per-unit, and direct clickable Shopee link.
2. **Comparison Table** of top 3–5 finalists.
3. **Scientific & Material Audit Notes** (key INCI/material findings + clinical evidence citations where relevant).
4. **Rejected Top-Sellers Table** (which popular Shopee items were eliminated and the exact ingredient/material reason why).
5. **Pre-Checkout Checklist** (variant to pick, fake traps to avoid).
