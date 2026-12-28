# Shopee Smart Buyer v2.0 — Antigravity Plugin

An evidence-based shopping research plugin for **Google Antigravity** (and MCP-compatible AI agents) that turns an AI assistant into a domain expert for **Shopee Vietnam (`shopee.vn`)**.

### What's New in v2.0
1. **Live Stock & Variant Verification:** Checks `get_product_variants` / `get_product_detail` so out-of-stock listings and bait-and-switch variant prices are caught before recommendation.
2. **Anti-False-Economy Lifetime ROI (TCO) Algorithm + Quality-Floor Gate:** Stops recommending cheap junk that peels, breaks, or degrades in a few months. Ranks products by **Total Cost of Ownership (`TCO/tháng` or `₫/liều hiệu quả`)** and enforces a mandatory **`>= 18/25` Safety/Material/Durability Gate**.
3. **Zero-Guess Exact Variant Picker:** For every Shopee listing with multiple options (A/B/C/D: size, thickness, version, color, pack), explicitly tells you **which exact box to click** and which sibling variants to avoid.

---

## Core 6-Phase Pipeline

1. **Requirement & Quality-Floor Lock** — Define hard constraints and minimum durability/safety standards.
2. **Bottom-Up Market Discovery (`top_sales` First)** — Search generic category keywords sorted by real sales volume instead of old brand lock-in.
3. **Live Stock, Variant & Lifetime ROI (TCO) Audit** — Verify stock, real variant price, and multi-year TCO / cost-per-effective-unit.
4. **Scientific, INCI & Material Verification** — Cross-check real INCI lists, cookware/textile/peripheral materials, and supplement bioavailability against biomedical & technical literature (`PubMed`, `OpenAlex`, `Europe PMC`, `openFDA`).
5. **100-Point Dual Scoring Rubric** — `70 Objective` (with `>= 18/25` Quality-Floor Gate) + `30 Subjective`.
6. **Zero-Guess Checkout Output** — Top Pick + Exact Variant Selection Guide + Rejected Top-Sellers & False-Economy Traps.

---

## Plugin Structure

```text
shopee-smart-buyer/
├── plugin.json                                      # Plugin manifest (v2.0.0)
├── mcp_config.json                                  # Pre-wired @bintangtimurlangit/shopee-mcp (shopee.vn)
├── assets/logo.svg                                  # Plugin icon
├── rules/AGENTS.md                                  # Always-on v2.0 shopping guardrails
├── agents/shopping-auditor.md                       # Parallel product, stock, TCO & INCI auditor subagent
└── skills/shopee-expert-buyer/
    ├── SKILL.md                                     # 6-phase A-to-Z research & scoring workflow (v2.0)
    └── references/scoring-rubric.md                 # TCO ROI algorithm, 100-pt rubric, INCI & material watchlist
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
   *(Windows PowerShell: `$env:SHOPEE_DOMAIN="shopee.vn"; npx -y @bintangtimurlangit/shopee-mcp login`)*
3. Enable **Shopee Smart Buyer** in Antigravity **Plugins / Customizations**.

---

## Scoring Framework Summary (v2.0)

| Dimension | Points | What It Measures |
| :--- | :---: | :--- |
| **1. Safety, Material / INCI Integrity & Durability** | `25` | **Hard Gate `>= 18/25`** — Zero red-flag hazards, proven multi-year durability |
| **2. Scientific Efficacy / Technical Performance** | `15` | Clinical evidence (RCT/Meta-analysis) or verified material/engineering specs |
| **3. True Lifetime ROI (TCO / Cost-per-Unit)** | `15` | Multi-year TCO/month or cost per effective dose/use (anti-false-economy) |
| **4. Market Proof, Live Stock & Seller Trust** | `15` | Confirmed in stock, real units sold, rating `>= 4.8★`, Mall / Official Store |
| **5. Real-World UX & Practicality** | `15` | Texture, humidity stability, ease of cleaning/use, shipping speed |
| **6. User-Fit Score** | `15` | Alignment with user's exact budget, climate, lifestyle, and goals |
| **Total** | **`100`** | **`70 Objective` + `30 Subjective`** |
