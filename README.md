# Shopee Smart Buyer — Antigravity Plugin

An evidence-based shopping research plugin for **Google Antigravity** (and MCP-compatible AI agents) that turns an AI assistant into a domain expert for **Shopee Vietnam (`shopee.vn`)**:

1. **Bottom-Up Market Discovery (`top_sales` First):** Searches generic category keywords sorted by real sales volume instead of locking into old brand names.
2. **Real Price & Cost-per-Unit ROI Audit:** Normalizes prices (`₫/100ml`, `₫/day`, `₫/25g protein`, `₫/year`) and checks Shopee Mall / seller authenticity.
3. **Scientific, INCI & Material Verification:** Audits real INCI ingredient lists, cookware/textile materials, and supplement bioavailability against biomedical & toxicological evidence (EDCs, `Parfum/Phthalates`, `Parabens`, `SLS`, `PFAS/Teflon`, PubMed/OpenAlex).
4. **100-Point Dual Scoring Rubric:** Separates **Objective Score (70 pts)** from **Subjective Score (30 pts)** and explicitly reports **Rejected Top-Sellers** so you avoid popular traps.

---

## Plugin Structure

```text
shopee-smart-buyer/
├── plugin.json                                      # Plugin manifest
├── mcp_config.json                                  # Pre-wired @bintangtimurlangit/shopee-mcp (shopee.vn)
├── assets/logo.svg                                  # Plugin icon
├── rules/AGENTS.md                                  # Always-on evidence-based shopping rules
├── agents/shopping-auditor.md                       # Parallel product & INCI auditor subagent
└── skills/shopee-expert-buyer/
    ├── SKILL.md                                     # 6-phase A-to-Z research & scoring workflow
    └── references/scoring-rubric.md                 # 100-point rubric, INCI red-flag watchlist, bioavailability guide
```

---

## Installation (Antigravity Desktop)

1. Clone this repository into your Antigravity plugins folder:
   - **Windows (PowerShell):**
     ```powershell
     git clone https://github.com/luonghb95-cyber/shopee-smart-buyer.git "$env:USERPROFILE\.gemini\config\plugins\shopee-smart-buyer"
     ```
   - **macOS / Linux:**
     ```bash
     git clone https://github.com/luonghb95-cyber/shopee-smart-buyer.git ~/.gemini/config/plugins/shopee-smart-buyer
     ```
2. One-time Shopee browser setup (free, no paid API key required):
   ```bash
   npx -y @bintangtimurlangit/shopee-mcp install
   SHOPEE_DOMAIN=shopee.vn npx -y @bintangtimurlangit/shopee-mcp login
   ```
   *(On Windows PowerShell: `$env:SHOPEE_DOMAIN="shopee.vn"; npx -y @bintangtimurlangit/shopee-mcp login`)*
3. Enable **Shopee Smart Buyer** in Antigravity **Plugins / Customizations**.

---

## Example Prompts

- *"Tìm và chấm điểm top 5 bình giữ nhiệt Inox 304 bán chạy nhất trên Shopee dưới 250k"*
- *"Nghiên cứu sữa tắm gội sạch nội tiết (0% Parfum/Paraben/Sulfate) bán chạy trên Shopee và chấm điểm 100"*
- *"So sánh và đánh giá khoa học các loại Vitamin D3 K2 phổ biến trên Shopee theo chi phí mỗi ngày dùng"*

---

## Scoring Framework Summary

| Dimension | Points | What It Measures |
| :--- | :---: | :--- |
| **1. Safety, INCI & Material Integrity** | `25` | Zero red-flag EDCs/SLS/PFAS, verified real material grade |
| **2. Scientific Efficacy & Evidence Grade** | `15` | Clinical evidence (RCT/Meta-analysis), effective dose & bioavailability |
| **3. Price-to-Value (Cost-per-Unit ROI)** | `15` | Normalized cost per 100ml / day / serving / year |
| **4. Market Proof & Seller Trust** | `15` | Real units sold, rating `>= 4.8★`, Mall / Official Store |
| **5. Real-World UX & Practicality** | `15` | Texture, scent, storage, shipping speed, ease of daily use |
| **6. User-Fit Score** | `15` | Fit with user's budget, climate, lifestyle, and health goals |
| **Total** | **`100`** | **`70 Objective` + `30 Subjective`** |
