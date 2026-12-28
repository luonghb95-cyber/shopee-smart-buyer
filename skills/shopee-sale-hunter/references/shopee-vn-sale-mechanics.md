# Shopee Vietnam ("Săn Sale Shopee") — Engineering Reference

Operational reference for Shopee Vietnam (`shopee.vn`, `UTC+7`) voucher stacking, channel tagging, error decoding, order-splitting math, sale drop schedules, and anti-fake-sale ("sale ảo") cart preparation. Aligned with `skills/shopee-sale-hunter/scripts/sale_hunter.mjs` and the `>= 18/25` Quality Floor.

---

## 1. The 4-Layer Shopee VN Stacking Model

Shopee VN allows stacking **one voucher per distinct layer** on a single checkout. You can **never** stack two vouchers from the same layer (e.g., two platform vouchers or two freeship vouchers).

| Layer | Slot in Checkout UI | Exclusivity Rule | Evaluation Base | Notes |
|---|---|---|---|---|
| **Layer 1: Shop Voucher** | `Voucher của Shop` | 1 per shop (or shop-issued Live/Video voucher) | `basePrice` (item subtotal in that shop) | Applied first. Reduces subtotal to `afterShop = basePrice - shopVoucherDiscount`. |
| **Layer 2: Platform Voucher** | `Shopee Voucher` (Discount / Cashback) | **Strict 1-of-5 mutual exclusion:** `Toàn sàn` **OR** `Voucher Xtra` **OR** `Shopee Mall` **OR** `Shopee Live` **OR** `Shopee Video` | `afterShop` (`minSpend` checked *after* Shop Voucher!) | Discount vs. Hoàn Xu (coin cashback) also share this single slot — pick only 1. |
| **Layer 3: Freeship Voucher** | `Shopee Voucher` (Miễn phí vận chuyển) | 1 per checkout (`Freeship` or `Freeship Xtra`) | Item subtotal (varies by promo; check `Điều kiện`) | Offsets shipping only (`netShipping = max(0, shippingFee - freeshipDiscount)`). |
| **Layer 4: Shopee Coins (`Xu`) + Payment Promo** | Toggle `Dùng Shopee Xu` + Payment method (`ShopeePay` / `SPayLater` / Bank card) | Coins stack with Layers 1–3; Payment promo stacks if payment method matches voucher T&Cs | `afterPlatform = afterShop - platformVoucherDiscount` | **25% default cap** in `sale_hunter.mjs` (`floor(afterPlatform * 0.25)`). Official Shopee VN ceiling is up to 50% on eligible physical goods (1% on digital/top-up services) subject to daily/weekly limits; `25%` is the conservative planning floor. |

### Deterministic Net-Price Formula (`sale_hunter.mjs`)
```text
afterShop      = max(0, basePrice - shopVoucherDiscount)
afterPlatform  = max(0, afterShop - platformVoucherDiscount)   // requires afterShop >= platform.minSpend
netShipping    = max(0, shippingFee - min(shippingFee, freeshipDiscount))
coinsUsed      = min(coinsAvailable, maxCoinsCap, afterPlatform) // default maxCoinsCap = floor(afterPlatform * 0.25)
netPrice       = max(0, afterPlatform - coinsUsed + netShipping)
```

> **Critical Trap:** Applying a large Shop Voucher can drop `afterShop` below the Platform Voucher's `minSpend`, greying out a much larger Platform Voucher. Always compare `(Shop + smaller Platform)` vs `(No Shop + larger Platform)`.

---

## 2. Voucher Channel Eligibility & Tag Mechanics

All five Platform Voucher types compete for **Layer 2**, but each has strict eligibility gates:

| Channel Type | Eligibility Requirement | Cart Tag Required? | Typical Strength |
|---|---|---|---|
| **Toàn sàn** | Most physical items across Shopee VN (excludes infant formula `< 12m`, gold/precious metals, digital top-ups/e-vouchers). | No | Broadest fallback; medium % or flat caps. |
| **Voucher Xtra** | **Shop must be enrolled** in Shopee's Voucher Xtra service package (replaced legacy Hoàn Xu Xtra). Look for the `Voucher Xtra` badge on the listing. | No | Direct discount up to ~25% (up to ~27% via Live/Video), high max caps (e.g., 100k–1M+ on big orders). |
| **Shopee Mall** | Item must belong to a red `Mall` official brand store. | No | Strong brand-tier flat/percent discounts on authentic goods. |
| **Shopee Live** | Item **must be added to cart via a Shopee Live basket** and retain the red/orange `Shopee Live` tag in Cart. | **Yes (`Shopee Live`)** | Deepest mid-ticket discounts (often 20%–50%, capped 30k–100k+). |
| **Shopee Video** | Item **must be added to cart via a Shopee Video pinned product card** and retain the `Shopee Video` / `Shop Video` tag in Cart. | **Yes (`Shopee Video`)** | High % off (e.g., 20%–50%) on smaller/mid orders. **Non-refundable** if you cancel after voucher expiry. |

### The 15-Second App Workflow to Attach a Live / Video Tag Cleanly
Adding a product from normal Search **never** attaches a Live or Video tag. To attach one cleanly:
1. **Remove untagged duplicate (if needed):** If the exact variant is already sitting in your Cart without a Live/Video badge, remove it (or watch for duplicate line items so you tick the tagged one).
2. **Enter the channel:** Open **Shopee Live** (any live room featuring the item or the shop's own live) or **Shopee Video** (any video pinning that exact product).
3. **Claim channel vouchers:** Tap the bottom-left **Cart/Basket icon** -> tap **Lưu (Claim)** on all `Chỉ có trên Live` / `Voucher Video` cards.
4. **Add exact variant from the channel basket:** Tap the product inside the Live basket or Video card -> select the **exact verified variant** -> tap **Thêm vào giỏ hàng**.
5. **Verify the badge:** Open your main **Giỏ hàng (Cart)** and confirm the red/orange **`Shopee Live`** or **`Shopee Video`** tag sits directly beneath the product title. Tick that item -> go to Checkout -> select the matching Layer 2 voucher.

---

## 3. Voucher Lifecycle & Error Decoding

Saving a voucher to **Kho Voucher (Voucher Wallet)** only bookmarks it — **it does NOT reserve quota**. Quota is decremented only when a buyer completes `Đặt hàng` (order placement).

| Error Message / Code | Root Cause | Fix / Mitigation |
|---|---|---|
| **`Chưa bắt đầu`** / **`Mã chưa đến thời gian sử dụng`** | 1. Voucher is pre-saved for an upcoming drop (e.g., next-day `00:00`) and clicked early (`23:59:59`).<br>2. Phone system clock drifts ahead of Shopee server time. | Enable **Automatic Date & Time (NTP)** on the device. Stage checkout screen beforehand; wait for the exact `00:00:00` tick, refresh voucher modal, and apply. |
| **`Hết lượt sử dụng`** (`Hết lượt`) | Quota exhausted at checkout even though the voucher sits in `Kho Voucher`. Vouchers with **`usedPct >= 70%`** evaporate within seconds at `00:00`, `12:00`, `20:00`, and `21:00`. | 1. Retry at **back-lượt (unpaid-release) windows**: **`T+05m`, `T+10m`, `T+15m`** (e.g., `00:05`, `00:10`, `00:15`) when failed/cancelled checkouts release quota.<br>2. Immediately fall back to a secondary wallet voucher with lower `usedPct`. |
| **`Không hợp lệ`** / **`Không áp dụng`** / **`Đơn hàng không thỏa mãn điều kiện`** | 1. **Typing pre-claimed wallet codes** manually into the promo text box instead of ticking them in the wallet list.<br>2. `afterShop < minSpend` (Shop Voucher reduced subtotal below Platform `minSpend`).<br>3. Missing `Shopee Live` / `Shopee Video` cart tag, or shop not enrolled in `Voucher Xtra` / `Mall`.<br>4. Payment method mismatch (voucher requires `ShopeePay` / `SPayLater` / bank card, but checkout is on `COD`).<br>5. Product is in an excluded category. | 1. Always **tick** pre-claimed vouchers inside the `Shopee Voucher` modal; never re-type wallet codes.<br>2. Tap **`Điều kiện`** on the greyed voucher to verify `minSpend`, channel tag, and payment method.<br>3. Switch payment to `ShopeePay` (if required) or re-add via Live/Video basket. |
| **Risk / Anti-Abuse Codes (`M01`, `M02`, `D07`)** | Shared Wi-Fi IP with multiple hunters, multi-account login on one device, or frequent rapid order cancellations. | Switch from shared Wi-Fi to personal **4G/5G**, clear Shopee app cache, avoid multi-account switching, and stop rapid cancel-rebook loops. |

---

## 4. Order-Splitting vs. Order-Bundling Math

Use deterministic cap math before checkout — never guess whether 1 big order or 2 small orders wins.

### A. When to **SPLIT** Orders (Maximize Percentage Caps)
A percentage voucher with a cap (`X% max C`) hits its **cap break-even point** at:
```text
capBreakEven = maxDiscount / (percent / 100)
```
- **Example (`-50% max 70,000₫`):** `capBreakEven = 70,000 / 0.50 = 140,000₫`.
  - **1 Bundled Order (`280,000₫`):** Discount caps at `70,000₫` -> **25.0% effective off** (pay `210,000₫`).
  - **2 Split Orders (`140,000₫` each, using 2 separate `-50% max 70k` vouchers — e.g., Live + Video or two drop windows):** Discount = `70,000₫ + 70,000₫ = 140,000₫` -> **50.0% effective off** (pay `140,000₫` + any extra `netShipping`).
- **Decision Rule:** Split if and only if:
  ```text
  extraVoucherSavings > extraNetShipping
  ```
  (Check that you actually hold a second eligible Platform Voucher and a second Freeship Voucher if shipping is non-zero.)

### B. When to **BUNDLE** Orders (Clear `minSpend` & Consolidate Shipping)
Bundle legitimate needed items into a single checkout when:
1. **Clearing `minSpend`:** Your target item is `120,000₫` and the best voucher requires `minSpend: 150,000₫` (e.g., `-30,000₫` off `150k`). Adding a `35,000₫` consumable you actually need makes the extra item effectively `5,000₫`.
2. **Same-shop shipping & Shop Voucher thresholds:** Combining items from the **same shop** shares one shipping fee and unlocks tiered Shop Vouchers (`199k`, `299k`, `499k`).
3. **High-cap flat/Xtra vouchers:** On big-ticket orders (`500k–2M+`), a single high-cap Voucher Xtra (`-15% max 500k`) beats splitting.

> **Warning on "Gộp–Tách đơn" (Dummy-Item Cancel Trick):** Adding a filler item from a *different* shop to clear `minSpend` and immediately cancelling the filler item causes Shopee to **prorate** the voucher discount across the remaining item (you do *not* keep 100% of the cap on the smaller item), and repeated cancellations trigger `M01/M02` voucher shadow-bans. Prefer genuine need-based bundling.

---

## 5. Shopee VN Sale Calendar & Restock Windows (`UTC+7`)

### Monthly Mega-Sale Calendar
| Event Tier | Dates | Characteristics |
|---|---|---|
| **Mega Double Days** | `9.9`, `11.11`, `12.12` (and Tết) | Highest voucher caps of the year, extra sub-drops (`08:00–10:00`, `16:00–20:00`), deepest Mall & Xtra budgets. |
| **Monthly Double Days** | `1.1`, `2.2`, `3.3`, `4.4`, `5.5`, `6.6`, `7.7`, `8.8`, `10.10` | Primary monthly reset of Toàn sàn, Freeship 0Đ, and Live/Video mega vouchers. |
| **Mid-Month Sale (`Sale Giữa Tháng`)** | **15th** of every month | Strong Freeship Xtra & Live/Video voucher restocks; lower competition than Double Days. |
| **Payday Sale (`Sale Lương Về`)** | **25th** of every month | High-ticket Mall & Voucher Xtra push targeting salaried checkout waves. |

### Daily Drop & Restock Windows (`UTC+7`)
| Window | Priority | What Typically Drops / Restocks | Watchlist Prep Trigger |
|---|---|---|---|
| **`00:00`** | **Peak #1** | Deepest Toàn sàn vouchers, Freeship `0Đ`, major Flash Sale rotation. | `23:55` (`T-5m`) |
| **`09:00`** | Medium | Shopee Mall brand vouchers, Fashion/Beauty, Coins cashback. | `08:55` |
| **`12:00`** | **Peak #2** | Midday restock of Toàn sàn & Freeship, đồng giá Flash Deals. | `11:55` |
| **`15:00`** | Low–Med | FMCG, Home & Living, Mom & Baby category vouchers. | `14:55` |
| **`18:00`** | Medium | Top-selling Flash Deals, pre-evening secondary voucher refresh. | `17:55` |
| **`20:00`** | **Peak #3** | **Shopee Live** prime-time vouchers + evening mega restock. | `19:55` |
| **`21:00`** | High | Late-evening Flash Sale + final Live/Video voucher wave. | `20:55` |

- **Back-lượt retry offsets:** Always re-check **`+05m`, `+10m`, `+15m`** after `00:00`, `12:00`, `20:00`, and `21:00` for released unpaid orders.

---

## 6. Anti-Fake-Sale ("Sale Ảo") & Pre-Drop Cart Prep Protocol

### Detecting & Eliminating "Sale Ảo"
Sellers routinely inflate list prices (`MSRP`) 3–7 days before a Double Day so a normal price displays as `-40% OFF`.
1. **Track Verified `baselinePrice`:** Record the normal non-sale price of the **exact variant** from live `top_sales` / `get_product_variants` (never from unverified search-card bait prices).
2. **Deterministic `FAKE_SALE_TRAP` Rule (`sale_hunter.mjs`):**
   - Flag **`FAKE_SALE_TRAP`** whenever `claimedDiscountPct >= 20%` AND true savings vs. baseline `(baselinePrice - netPrice) / baselinePrice < 0.05` (saves `< 5%` or costs `>= baselinePrice`).
3. **Hard `>= 18/25` Quality Floor Gate:**
   - Never panic-buy low-grade junk just because it is `-50%` on Flash Sale (e.g., glued `2mm` desk pads, PFAS-coated pans, `Parfum`/`SLS` skincare traps, or `inStock: false` / `priceVerified: false` listings). A 50% discount on a `< 18/25` product is still a false economy.

### Pre-Drop Cart Prep Protocol (`T-10m` to `T-0m`)
1. **Claim all wallet vouchers early (`T-10m`):** Pull Shop Voucher, Layer 2 Platform Voucher (plus 1 low-`usedPct` backup), and Freeship Voucher into `Kho Voucher`.
2. **Stage exact verified variant (`T-5m`):** Add the exact `modelId` (`inStock: true`) to Cart. If using a Live or Video voucher, attach the `Shopee Live` / `Shopee Video` tag via the 15-second workflow above.
3. **Pre-check `afterShop >= platform.minSpend`:** Confirm the Shop Voucher does not disqualify the Platform Voucher.
4. **Lock checkout defaults:** Pre-select shipping address and required payment method (`ShopeePay` / linked card if voucher-gated; verify balance beforehand).
5. **Sync clock & execute (`T-0m`):** Ensure device NTP time is synced; at `T-0m`, tick in order: **Shop Voucher -> Platform Voucher -> Freeship -> Shopee Xu**.
6. **Zero Auto-Payment Guardrail:** Automated tooling stops strictly at `add_to_cart` (with user consent) and outputs the Checkout Voucher Checklist; the buyer always performs final checkout and payment manually.
