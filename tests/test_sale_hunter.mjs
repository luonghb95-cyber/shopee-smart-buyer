import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  calculateNetPrice,
  checkVoucherEligibility,
  evaluateDeals,
  formatDealReport
} from "../skills/shopee-sale-hunter/scripts/sale_hunter.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.resolve(__dirname, "../skills/shopee-sale-hunter/scripts/sale_hunter.mjs");
const TEMPLATE_PATH = path.resolve(
  __dirname,
  "../skills/shopee-sale-hunter/references/watchlist-template.json"
);

test("1. Voucher + Coins stacking: Shop flat + Platform % cap + Freeship + Coins", () => {
  const res = calculateNetPrice(
    {
      price: 234220,
      priceVerified: true,
      priceSource: "shopee_live_variant",
      baselinePrice: 249000,
      shippingFee: 18000,
      shopVoucher: { type: "flat", value: 10000, minSpend: 200000 }
    },
    {
      platformVoucher: { type: "percent", value: 15, maxDiscount: 50000, minSpend: 150000 },
      freeshipVoucher: { type: "flat", value: 30000, minSpend: 45000 },
      coinsAvailable: 5000
    }
  );

  // afterShop = 224,220; platform 15% = 33,633; afterPlatform = 190,587; coins = 5,000; shipping net = 0
  assert.equal(res.shopVoucherDiscount, 10000);
  assert.equal(res.platformVoucherDiscount, 33633);
  assert.equal(res.freeshipDiscount, 18000);
  assert.equal(res.coinsUsed, 5000);
  assert.equal(res.netPrice, 185587);
  assert.equal(res.realDiscountVsBaselinePct, 25.5);
});

test("2. BUY_NOW trigger when stacked net price <= targetNetPrice", () => {
  const out = evaluateDeals({
    coinsAvailable: 5000,
    platformVoucher: { type: "percent", value: 15, maxDiscount: 50000, minSpend: 150000 },
    freeshipVoucher: { type: "flat", value: 30000, minSpend: 45000 },
    deals: [
      {
        name: "Pad Pygora Control Ridio",
        variant: "450x400x4mm",
        price: 234220,
        priceVerified: true,
        priceSource: "shopee_live_variant",
        baselinePrice: 249000,
        targetNetPrice: 200000,
        shippingFee: 18000,
        inStock: true,
        safetyDurability: 22
      }
    ]
  });

  assert.equal(out.summary.buyNow, 1);
  assert.equal(out.buyNow[0].action, "BUY_NOW");
  assert.ok(out.buyNow[0].netPrice <= 200000);
});

test("3. Fake Sale ('Sale ảo') trap: claimed -50% off but net price barely beats baseline", () => {
  const out = evaluateDeals([
    {
      name: "Bẫy Flash Sale nâng giá gốc rồi giảm 50%",
      variant: "Standard",
      price: 245000,
      priceVerified: true,
      priceSource: "shopee_live_flash",
      baselinePrice: 240000,
      targetNetPrice: 190000,
      claimedDiscountPct: 50,
      inStock: true,
      safetyDurability: 20
    }
  ]);

  assert.equal(out.summary.fakeSales, 1);
  assert.equal(out.fakeSales[0].action, "SKIP_FAKE_SALE");
  assert.equal(out.fakeSales[0].isFakeSale, true);
  assert.ok(out.fakeSales[0].warnings.some((w) => w.startsWith("FAKE_SALE_TRAP")));
});

test("4. Hard Gates enforced in Sale Hunter: PRICE_UNVERIFIED, QUALITY_FLOOR_FAIL, OUT_OF_STOCK", () => {
  const out = evaluateDeals([
    {
      name: "Guessed Price Deal",
      price: 150000,
      priceVerified: false,
      priceSource: "unverified",
      inStock: true,
      safetyDurability: 22
    },
    {
      name: "Cheap Junk 50%-Off Pad",
      price: 39000,
      priceVerified: true,
      priceSource: "shopee_live_flash",
      inStock: true,
      safetyDurability: 11
    },
    {
      name: "Sold-Out Flash Deal",
      price: 180000,
      priceVerified: true,
      priceSource: "shopee_live_flash",
      inStock: false,
      safetyDurability: 23
    }
  ]);

  assert.equal(out.summary.rejected, 3);
  assert.ok(out.rejected[0].failureReasons.some((r) => r.startsWith("PRICE_UNVERIFIED")));
  assert.ok(out.rejected[1].failureReasons.some((r) => r.startsWith("QUALITY_FLOOR_FAIL")));
  assert.ok(out.rejected[2].failureReasons.some((r) => r.startsWith("OUT_OF_STOCK")));
});

test("5. CLI execution on watchlist-template.json in --json and Markdown modes", () => {
  const jsonRaw = execFileSync(process.execPath, [SCRIPT_PATH, TEMPLATE_PATH, "--json"], {
    encoding: "utf8"
  });
  const parsed = JSON.parse(jsonRaw);
  assert.equal(parsed.summary.buyNow, 1);

  const md = execFileSync(
    process.execPath,
    [SCRIPT_PATH, TEMPLATE_PATH, "--title", "Test Sale Report"],
    { encoding: "utf8" }
  );
  assert.ok(md.includes("# Test Sale Report"));
  assert.ok(md.includes("BUY_NOW"));
});

test("6. VOUCHER_NOT_STARTED: Future startsAt voucher is NOT subtracted from netPrice and emits warning", () => {
  const now = "2026-12-28T15:00:00+07:00";
  const futureVoucher = {
    type: "percent",
    value: 20,
    maxDiscount: 50000,
    minSpend: 100000,
    code: "DROP00H",
    startsAt: "2026-12-29T00:00:00+07:00"
  };

  const check = checkVoucherEligibility(futureVoucher, {}, now);
  assert.equal(check.eligible, false);
  assert.ok(check.reasons.some((r) => r.startsWith("VOUCHER_NOT_STARTED")));
  assert.ok(check.warnings.some((w) => w.startsWith("VOUCHER_NOT_STARTED")));

  const out = evaluateDeals(
    {
      now,
      platformVoucher: futureVoucher,
      deals: [
        {
          name: "Scheduled Midnight Deal",
          variant: "Standard",
          price: 200000,
          priceVerified: true,
          priceSource: "shopee_live_variant",
          baselinePrice: 220000,
          targetNetPrice: 170000,
          shippingFee: 0,
          inStock: true,
          safetyDurability: 21
        }
      ]
    },
    { now }
  );

  const deal = out.all[0];
  assert.equal(deal.platformVoucherDiscount, 0);
  assert.equal(deal.netPrice, 200000);
  assert.ok(deal.warnings.some((w) => w.startsWith("VOUCHER_NOT_STARTED")));
});

test("7. VOUCHER_ALMOST_GONE & VOUCHER_EXHAUSTED: usedPct 72 applies with warning; usedPct 100 is blocked", () => {
  const item = {
    price: 200000,
    priceVerified: true,
    priceSource: "shopee_live_variant",
    shippingFee: 0
  };

  const almostGoneVoucher = {
    type: "flat",
    value: 30000,
    minSpend: 100000,
    code: "HOT72",
    usedPct: 72
  };
  const almostGoneCheck = checkVoucherEligibility(almostGoneVoucher, item);
  assert.equal(almostGoneCheck.eligible, true);
  assert.ok(almostGoneCheck.warnings.some((w) => w.startsWith("VOUCHER_ALMOST_GONE")));

  const almostGoneCalc = calculateNetPrice(item, { platformVoucher: almostGoneVoucher });
  assert.equal(almostGoneCalc.platformVoucherDiscount, 30000);
  assert.equal(almostGoneCalc.netPrice, 170000);
  assert.ok(almostGoneCalc.voucherWarnings.some((w) => w.startsWith("VOUCHER_ALMOST_GONE")));

  const exhaustedVoucher = {
    type: "flat",
    value: 30000,
    minSpend: 100000,
    code: "GONE100",
    usedPct: 100
  };
  const exhaustedCheck = checkVoucherEligibility(exhaustedVoucher, item);
  assert.equal(exhaustedCheck.eligible, false);
  assert.ok(exhaustedCheck.reasons.some((r) => r.startsWith("VOUCHER_EXHAUSTED")));

  const exhaustedCalc = calculateNetPrice(item, { platformVoucher: exhaustedVoucher });
  assert.equal(exhaustedCalc.platformVoucherDiscount, 0);
  assert.equal(exhaustedCalc.netPrice, 200000);
  assert.ok(exhaustedCalc.voucherWarnings.some((w) => w.startsWith("VOUCHER_EXHAUSTED")));
});

test("8. Channel / Tag Enforcement: live voucher blocked without hasLiveTag: true, applies cleanly with hasLiveTag: true", () => {
  const liveVoucher = {
    type: "percent",
    value: 20,
    maxDiscount: 50000,
    minSpend: 100000,
    channel: "live",
    code: "LIVE20"
  };

  // Missing hasLiveTag (undefined)
  const missingTagCheck = checkVoucherEligibility(liveVoucher, {});
  assert.equal(missingTagCheck.eligible, false);
  assert.ok(missingTagCheck.reasons.some((r) => r.startsWith("ACTION_ADD_FROM_LIVE")));

  // Explicit hasLiveTag: false
  const blockedOut = evaluateDeals({
    platformVoucher: liveVoucher,
    deals: [
      {
        name: "Shopee Live Deal",
        variant: "Black",
        price: 200000,
        priceVerified: true,
        priceSource: "shopee_live_variant",
        shippingFee: 0,
        hasLiveTag: false,
        inStock: true,
        safetyDurability: 22
      }
    ]
  });
  assert.equal(blockedOut.all[0].platformVoucherDiscount, 0);
  assert.equal(blockedOut.all[0].netPrice, 200000);
  assert.ok(blockedOut.all[0].warnings.some((w) => w.startsWith("ACTION_ADD_FROM_LIVE")));

  // With hasLiveTag: true
  const validCheck = checkVoucherEligibility(liveVoucher, { hasLiveTag: true });
  assert.equal(validCheck.eligible, true);
  assert.equal(validCheck.reasons.length, 0);

  const appliedOut = evaluateDeals({
    platformVoucher: liveVoucher,
    deals: [
      {
        name: "Shopee Live Deal",
        variant: "Black",
        price: 200000,
        priceVerified: true,
        priceSource: "shopee_live_variant",
        shippingFee: 0,
        hasLiveTag: true,
        inStock: true,
        safetyDurability: 22
      }
    ]
  });
  assert.equal(appliedOut.all[0].platformVoucherDiscount, 40000);
  assert.equal(appliedOut.all[0].netPrice, 160000);
  assert.ok(!appliedOut.all[0].warnings.some((w) => w.startsWith("ACTION_ADD_FROM_LIVE")));
});
