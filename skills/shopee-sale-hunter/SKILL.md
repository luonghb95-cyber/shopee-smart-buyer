---
name: shopee-sale-hunter
description: Automated Shopee deal hunting, Flash Sale scanning, real Shopee VN voucher lifecycle & channel stacking (Toàn sàn/Xtra/Mall/Live/Video + Coins), fake-sale ("sale ảo") detection, Buy Now vs Wait for 00:00 comparison, and scheduled watchlist monitoring (v4.1). Uses shopee-smart-buyer-shopee MCP (get_flash_sale, get_my_vouchers, get_coins, get_cart, add_to_cart, search_products) and scripts/sale_hunter.mjs while strictly enforcing Zero-Guessed-Price, >=18/25 Quality-Floor, and zero auto-payment guardrails. Use whenever the user asks to săn sale, săn flash sale, kiểm tra mã giảm giá, theo dõi giảm giá, or build an auto-sale watchlist on Shopee.
---

# Shopee Auto Săn Sale (v4.1 Deal & Voucher Hunter)

Turn Shopee deal hunting from impulse buying into a deterministic, evidence-backed system that catches **real discounts**, respects **real Shopee VN voucher lifecycle & channel rules**, and eliminates **fake sales ("sale ảo")**.

> **Required Reference:** Always load `references/shopee-vn-sale-mechanics.md` before promising any voucher stack, Shopee Live/Video discount, Voucher Xtra eligibility, or `00:00` scheduled drop.

---

## Hard Safety & Integrity Rules
1. **Zero Auto-Checkout / Zero Auto-Payment:** NEVER click Checkout, place an order, or authorize payment. The furthest automated action allowed (only when explicitly requested by the user) is **`add_to_cart`**, then hand back a ready-to-checkout summary for the user to pay manually.
2. **Inherit All v3.1 Hard Gates:**
   - **Zero-Guessed-Price (`priceVerified`):** Every price MUST come from live Shopee MCP (`shopee_live_flash`, `shopee_live_variant`, `shopee_live_search`) or a user screenshot.
   - **Quality-Floor Gate (`>= 18/25`):** Never chase a 50%-off Flash Sale on cheap junk (e.g., glued `2mm` pads, coated PFAS pans, `Parfum`/`SLS` traps).
   - **Live Stock Gate (`inStock !== false`):** Confirm the target variant is in stock.
   - **Anti-Bot Respect:** If Shopee triggers a CAPTCHA, stop and notify the user—never attempt to bypass it.

---

## Mode A: Instant Flash Sale & Voucher Sweep
Use when the user asks *"hôm nay có kèo sale nào ngon?"*, *"săn flash sale giúp tôi"*, or *"tính giá cuối sau mã cho món X"*:

1. **Pull Live Wallet & Deals** via `shopee-smart-buyer-shopee` MCP:
   - `get_flash_sale` (current window + upcoming sessions)
   - `get_my_vouchers` (claimed Shopee / Freeship / Shop vouchers + `minSpend`, caps, `channel`, `startsAt`, `expiresAt`, `usedPct`)
   - `get_coins` (available Shopee Coins / `Xu`)
   - `get_cart` (items user already plans to buy + Live/Video tag status)
2. **Verify Voucher Lifecycle & Channel Tags (Before Promising Any Discount):**
   - Load `references/shopee-vn-sale-mechanics.md` and pass voucher metadata (`channel`: `"all" | "xtra" | "mall" | "live" | "video"`, `startsAt`, `expiresAt`, `usedPct`) plus item tags (`hasLiveTag`, `hasVideoTag`, `isVoucherXtra`, `isMall`) into `scripts/sale_hunter.mjs`.
   - **Never subtract future (`startsAt > now`), expired (`expiresAt < now`), or exhausted (`usedPct >= 100`) vouchers from current `netPrice`.**
   - Flag `VOUCHER_ALMOST_GONE` when `usedPct >= 70` (high sell-out risk at peak hours `00:00/12:00/20:00/21:00`).
   - Flag `ACTION_ADD_FROM_LIVE` / `ACTION_ADD_FROM_VIDEO` when a Live/Video voucher is paired with an item not yet added via the Live basket or Video cart tag.
   - Flag `VOUCHER_CHANNEL_MISMATCH` when a Voucher Xtra or Shopee Mall voucher does not match the shop.
3. **Cross-Check Baseline & Quality Floor:**
   - For each candidate deal, compare its Flash Sale price against normal `top_sales` market price (`baselinePrice`) and verify it clears the `>= 18/25` Quality Floor from `shopee-expert-buyer/references/category-playbooks.md`.
4. **Run Deterministic Net-Price, Eligibility & Buy-Now-vs-Wait Audit:**
   - Feed candidates + vouchers + coins into `scripts/sale_hunter.mjs`:
     ```bash
     node skills/shopee-sale-hunter/scripts/sale_hunter.mjs <deals.json> --title "Shopee Săn Sale Report"
     ```
   - `sale_hunter.mjs` automatically computes:
     - `checkVoucherEligibility(voucher, item, now)` — enforces `VOUCHER_NOT_STARTED`, `VOUCHER_EXPIRED`, `VOUCHER_EXHAUSTED`, `VOUCHER_ALMOST_GONE`, `ACTION_ADD_FROM_LIVE`, `ACTION_ADD_FROM_VIDEO`, `VOUCHER_CHANNEL_MISMATCH`
     - Stacked **Net Price** (`basePrice - shopVoucher - platformVoucher - coinsUsed + netShipping`) using ONLY currently eligible vouchers
     - **Real Discount % vs Baseline**
     - **`FAKE_SALE_TRAP`** flags (when a listing advertises `>= 20% off` but net price saves `< 5%` vs normal baseline, or costs MORE than baseline!)
     - Action verdict: `BUY_NOW`, `NEAR_TARGET_WATCH`, `WAIT_FOR_FLASH_SALE`, `SKIP_FAKE_SALE`, or `REJECT`.
   - **Buy Now vs Wait for `00:00` Scheduled Voucher Comparison:** Whenever a wallet holds a `VOUCHER_NOT_STARTED` voucher (e.g., `00:00` drop), run `sale_hunter.mjs` at `now` AND simulate at `--now <startsAt>` so the user gets an explicit side-by-side table: **Buy Now Net Price** vs **Wait for `00:00` Net Price** + risk of `usedPct >= 70%` / stock sell-out.
5. **Optional Cart Prep (With User Consent):**
   - If the user asked to auto-add winning `BUY_NOW` deals, call `add_to_cart` with the exact verified `modelId` (from `get_product_variants`), then instruct the user which vouchers to tick at checkout (and whether to re-add via Shopee Live/Video tag first).

---

## Mode B: Scheduled Auto Săn Sale Monitor (Watchlist + Cron)
Use when the user wants recurring automated monitoring (e.g., *"canh sale cho tôi lúc 11h55 và 23h55 mỗi ngày"*):

1. **Build/Update Watchlist JSON** using `references/watchlist-template.json`:
   - Store `name`, `variant`, `avoidVariants`, `url`, `baselinePrice`, `targetNetPrice`, and `safetyDurability`.
2. **Recommended Shopee VN Peak Windows:**
   - Daily Flash Sale prep: **5 minutes before** `00:00`, `09:00`, `12:00`, `15:00`, `18:00`, `21:00` (Vietnam time, `UTC+7`).
   - Monthly Mega-Sale days: Double days (`1.1`–`12.12`), Mid-month (`15th`), Payday (`25th`).
3. **Schedule via Antigravity `schedule` tool (or `/schedule`):**
   - Run a recurring cron check that scans the watchlist with `search_products` / `get_flash_sale` + `get_my_vouchers`, executes `scripts/sale_hunter.mjs`, and notifies the user ONLY when a real `BUY_NOW` deal hits `netPrice <= targetNetPrice` (or reports if CAPTCHA needs user sign-in).

---

## Output Contract
Always return:
1. **Kèo Thơm Chốt Ngay (`BUY_NOW`)** — Product, exact variant to click, base price, exact **currently eligible** vouchers + coins stacked, **Final Net Price**, real % savings vs normal baseline, any `VOUCHER_ALMOST_GONE` warnings, and direct Shopee link.
2. **So Sánh Mua Ngay vs Chờ Mã `00:00` (`Buy Now vs Wait for 00:00 Scheduled Voucher`)** — Whenever a `VOUCHER_NOT_STARTED` voucher exists, show current Net Price vs projected `00:00` Net Price, exact savings delta, and sell-out/stock risk.
3. **Đang Canh Chờ (`WATCH / WAIT_FOR_FLASH_SALE`)** — Current net price vs target price, next Flash Sale window, and any `ACTION_ADD_FROM_LIVE` / `ACTION_ADD_FROM_VIDEO` / `VOUCHER_CHANNEL_MISMATCH` actions needed.
4. **Bẫy Sale Ảo & Bị Loại (`FAKE_SALE_TRAP / REJECT`)** — Deals caught inflating MSRP or failing `>= 18/25` Quality Floor.
5. **Checkout Voucher Checklist** — Exact order to attach Live/Video tag (if needed), then tick Shop Voucher -> Platform Voucher -> Freeship -> Shopee Coins before manual payment.
