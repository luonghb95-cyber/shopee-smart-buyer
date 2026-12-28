#!/usr/bin/env node
/**
 * Shopee Smart Buyer v4.1 — Auto Săn Sale & Voucher Stacking Engine
 * Zero-dependency Node.js ESM CLI & library.
 *
 * Computes true net checkout price after Shop Voucher, Platform Voucher,
 * Freeship Voucher, and Shopee Coins (Xu), enforces real Shopee VN voucher
 * lifecycle & channel/tag eligibility, detects Fake Sales ("Sale ảo"),
 * and enforces v3.1 Hard Gates (priceVerified, inStock, safetyDurability >= 18).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const QUALITY_FLOOR_MIN = 18;
export const FAKE_SALE_REAL_DISCOUNT_MIN = 0.05; // < 5% below normal baseline is not a real sale
export const VALID_PRICE_SOURCES = new Set([
  "shopee_live_variant",
  "shopee_live_flash",
  "shopee_live_search",
  "user_screenshot",
  "unverified"
]);

function roundVnd(n) {
  return Math.round(Number(n) || 0);
}

export function formatVnd(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "Chưa xác thực";
  return `${roundVnd(n).toLocaleString("en-US")}₫`;
}

function resolveNow(now) {
  if (now instanceof Date) {
    return Number.isNaN(now.getTime()) ? new Date() : now;
  }
  if (now !== undefined && now !== null && now !== "") {
    const parsed = new Date(now);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

/**
 * Check real Shopee VN voucher lifecycle & channel eligibility.
 * Supports optional voucher fields:
 * - channel: "all" | "xtra" | "mall" | "live" | "video"
 * - startsAt: ISO string
 * - expiresAt: ISO string
 * - usedPct: 0-100
 * Supports optional item fields:
 * - hasLiveTag, hasVideoTag, isVoucherXtra, isMall
 */
export function checkVoucherEligibility(voucher, item = {}, now = new Date()) {
  if (!voucher) {
    return { eligible: false, reasons: [], warnings: [] };
  }

  const nowDate = resolveNow(now);
  const reasons = [];
  const warnings = [];
  const label = voucher.code ? ` (${voucher.code})` : "";

  if (voucher.startsAt !== undefined && voucher.startsAt !== null && voucher.startsAt !== "") {
    const startDate = new Date(voucher.startsAt);
    if (!Number.isNaN(startDate.getTime()) && startDate > nowDate) {
      const msg = `VOUCHER_NOT_STARTED: Voucher${label} starts at ${voucher.startsAt} — wait for scheduled drop (e.g. 00:00) before applying`;
      reasons.push(msg);
      warnings.push(msg);
    }
  }

  if (voucher.expiresAt !== undefined && voucher.expiresAt !== null && voucher.expiresAt !== "") {
    const expireDate = new Date(voucher.expiresAt);
    if (!Number.isNaN(expireDate.getTime()) && expireDate < nowDate) {
      reasons.push(`VOUCHER_EXPIRED: Voucher${label} expired at ${voucher.expiresAt}`);
    }
  }

  if (voucher.usedPct !== undefined && voucher.usedPct !== null && !Number.isNaN(Number(voucher.usedPct))) {
    const usedPct = Number(voucher.usedPct);
    if (usedPct >= 100) {
      reasons.push(`VOUCHER_EXHAUSTED: Voucher${label} is 100% used (hết lượt)`);
    } else if (usedPct >= 70 && usedPct < 100) {
      warnings.push(
        `VOUCHER_ALMOST_GONE: Voucher${label} is ${usedPct}% used — high risk of selling out at peak hours`
      );
    }
  }

  const channel = typeof voucher.channel === "string" ? voucher.channel.toLowerCase() : "all";
  if (channel === "live" && item?.hasLiveTag !== true) {
    reasons.push("ACTION_ADD_FROM_LIVE: Must add item via Shopee Live basket to apply this voucher");
  } else if (channel === "video" && item?.hasVideoTag !== true) {
    reasons.push("ACTION_ADD_FROM_VIDEO: Must add item via Shopee Video cart tag to apply this voucher");
  } else if (channel === "xtra" && item?.isVoucherXtra === false) {
    reasons.push("VOUCHER_CHANNEL_MISMATCH: Shop is not enrolled in Voucher Xtra");
  } else if (channel === "mall" && item?.isMall === false) {
    reasons.push("VOUCHER_CHANNEL_MISMATCH: Voucher applies to Shopee Mall only");
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    warnings
  };
}

/**
 * Compute discount from a single voucher object:
 * { type: "flat" | "percent", value: number, maxDiscount?: number, minSpend?: number, code?: string }
 */
export function computeVoucherDiscount(subtotal, voucher) {
  if (!voucher || subtotal <= 0) return 0;
  const minSpend = Number(voucher.minSpend ?? 0);
  if (subtotal < minSpend) return 0;

  if (voucher.type === "percent") {
    const raw = (subtotal * Number(voucher.value || 0)) / 100;
    const cap = voucher.maxDiscount !== undefined ? Number(voucher.maxDiscount) : Infinity;
    return roundVnd(Math.min(raw, cap, subtotal));
  }
  return roundVnd(Math.min(Number(voucher.value || 0), subtotal));
}

/**
 * Calculate true final net price after stacking vouchers & coins.
 */
export function calculateNetPrice(item, globalContext = {}) {
  const priceSource = item.priceSource ?? (item.priceVerified === false ? "unverified" : "shopee_live_variant");
  const priceVerified =
    item.priceVerified !== false &&
    priceSource !== "unverified" &&
    VALID_PRICE_SOURCES.has(priceSource) &&
    Number(item.price) > 0;

  if (!priceVerified) {
    return {
      priceVerified: false,
      priceSource,
      basePrice: null,
      shopVoucherDiscount: 0,
      platformVoucherDiscount: 0,
      freeshipDiscount: 0,
      coinsUsed: 0,
      shippingFee: Number(item.shippingFee ?? 0),
      netPrice: null,
      totalSavings: 0,
      realDiscountVsBaselinePct: null,
      voucherChecks: null,
      voucherWarnings: []
    };
  }

  const now = resolveNow(globalContext.now ?? item.now);
  const basePrice = roundVnd(item.price);
  const shippingFee = roundVnd(item.shippingFee ?? 0);

  const shopVoucher = item.shopVoucher ?? null;
  const platformVoucher = item.platformVoucher ?? globalContext.platformVoucher ?? null;
  const freeshipVoucher = item.freeshipVoucher ?? globalContext.freeshipVoucher ?? null;

  const shopCheck = shopVoucher
    ? checkVoucherEligibility(shopVoucher, item, now)
    : { eligible: false, reasons: [], warnings: [] };
  const platformCheck = platformVoucher
    ? checkVoucherEligibility(platformVoucher, item, now)
    : { eligible: false, reasons: [], warnings: [] };
  const freeshipCheck = freeshipVoucher
    ? checkVoucherEligibility(freeshipVoucher, item, now)
    : { eligible: false, reasons: [], warnings: [] };

  const voucherWarnings = [];
  for (const check of [shopCheck, platformCheck, freeshipCheck]) {
    for (const msg of [...check.reasons, ...check.warnings]) {
      if (!voucherWarnings.includes(msg)) {
        voucherWarnings.push(msg);
      }
    }
  }

  const shopVoucherDiscount = shopCheck.eligible ? computeVoucherDiscount(basePrice, shopVoucher) : 0;
  const afterShop = Math.max(0, basePrice - shopVoucherDiscount);

  const platformVoucherDiscount = platformCheck.eligible
    ? computeVoucherDiscount(afterShop, platformVoucher)
    : 0;
  const afterPlatform = Math.max(0, afterShop - platformVoucherDiscount);

  const freeshipDiscount =
    shippingFee > 0 && freeshipCheck.eligible
      ? Math.min(shippingFee, computeVoucherDiscount(basePrice, freeshipVoucher))
      : 0;
  const netShipping = Math.max(0, shippingFee - freeshipDiscount);

  // Shopee Vietnam typically allows redeeming Coins up to 25% of order subtotal (or explicit cap)
  const coinsAvailable = roundVnd(item.coinsAvailable ?? globalContext.coinsAvailable ?? 0);
  const maxCoinsCap = roundVnd(item.maxCoinsCap ?? Math.floor(afterPlatform * 0.25));
  const coinsUsed = Math.min(coinsAvailable, maxCoinsCap, afterPlatform);

  const netPrice = Math.max(0, afterPlatform - coinsUsed + netShipping);
  const totalSavings = basePrice + shippingFee - netPrice;

  const baselinePrice = Number(item.baselinePrice) > 0 ? roundVnd(item.baselinePrice) : null;
  const realDiscountVsBaselinePct =
    baselinePrice !== null ? Number((((baselinePrice - netPrice) / baselinePrice) * 100).toFixed(1)) : null;

  return {
    priceVerified: true,
    priceSource,
    basePrice,
    shopVoucherDiscount,
    platformVoucherDiscount,
    freeshipDiscount,
    coinsUsed,
    shippingFee,
    netPrice,
    totalSavings,
    realDiscountVsBaselinePct,
    voucherChecks: {
      shop: shopCheck,
      platform: platformCheck,
      freeship: freeshipCheck
    },
    voucherWarnings
  };
}

/**
 * Evaluate a list of sale candidates against Hard Gates, Fake Sale detection, and Target Price.
 */
export function evaluateDeals(input, options = {}) {
  const items = Array.isArray(input) ? input : input?.deals || input?.candidates || [];
  const globalContext = Array.isArray(input) ? options : { ...input, ...options };

  const evaluated = items.map((item, idx) => {
    const id = item.id ?? `deal-${idx + 1}`;
    const inStock = item.inStock !== false;
    const safetyDurability = item.safetyDurability ?? item.scores?.safetyDurability ?? null;
    const calc = calculateNetPrice(item, globalContext);

    const failureReasons = [];
    const warnings = [];

    if (!calc.priceVerified) {
      failureReasons.push("PRICE_UNVERIFIED: Never hunt or claim a sale on guessed/estimated prices");
    }
    if (!inStock) {
      failureReasons.push("OUT_OF_STOCK: Variant is currently out of stock");
    }
    if (safetyDurability !== null && Number(safetyDurability) < QUALITY_FLOOR_MIN) {
      failureReasons.push(
        `QUALITY_FLOOR_FAIL: Safety/Material/Durability ${safetyDurability}/25 < ${QUALITY_FLOOR_MIN}/25 hard gate (never chase cheap junk on sale)`
      );
    }

    if (calc.priceSource === "shopee_live_search") {
      warnings.push("BAIT_OR_MISMATCH: Price from search card; verify exact variant price before checkout");
    }

    for (const vw of calc.voucherWarnings ?? []) {
      if (!warnings.includes(vw)) {
        warnings.push(vw);
      }
    }

    // Fake Sale ("Sale ảo") detection
    const claimedDiscountPct = Number(item.claimedDiscountPct ?? 0);
    const baselinePrice = Number(item.baselinePrice) > 0 ? roundVnd(item.baselinePrice) : null;
    let isFakeSale = false;

    if (calc.priceVerified && baselinePrice !== null) {
      const realRatio = (baselinePrice - calc.netPrice) / baselinePrice;
      if (claimedDiscountPct >= 20 && realRatio < FAKE_SALE_REAL_DISCOUNT_MIN) {
        isFakeSale = true;
        warnings.push(
          `FAKE_SALE_TRAP: Claimed -${claimedDiscountPct}% off, but net price (${formatVnd(calc.netPrice)}) saves only ${calc.realDiscountVsBaselinePct}% vs normal baseline (${formatVnd(baselinePrice)})`
        );
      } else if (calc.netPrice > baselinePrice) {
        isFakeSale = true;
        warnings.push(
          `FAKE_SALE_TRAP: Net price (${formatVnd(calc.netPrice)}) is HIGHER than normal baseline (${formatVnd(baselinePrice)})`
        );
      }
    }

    const targetNetPrice = Number(item.targetNetPrice) > 0 ? roundVnd(item.targetNetPrice) : null;
    let action = "REJECT";

    if (failureReasons.length > 0) {
      action = "REJECT";
    } else if (isFakeSale) {
      action = "SKIP_FAKE_SALE";
    } else if (targetNetPrice !== null && calc.netPrice <= targetNetPrice) {
      action = "BUY_NOW";
    } else if (targetNetPrice !== null && calc.netPrice <= targetNetPrice * 1.08) {
      action = "NEAR_TARGET_WATCH";
    } else {
      action = "WAIT_FOR_FLASH_SALE";
    }

    return {
      id,
      name: item.name,
      variant: item.variant ?? "Chưa chỉ rõ phân loại",
      avoidVariants: item.avoidVariants ?? [],
      url: item.url ?? "",
      shopName: item.shopName ?? "",
      flashWindow: item.flashWindow ?? null,
      inStock,
      safetyDurability,
      targetNetPrice,
      baselinePrice,
      claimedDiscountPct,
      ...calc,
      isFakeSale,
      action,
      failureReasons,
      warnings
    };
  });

  const priorityOrder = {
    BUY_NOW: 1,
    NEAR_TARGET_WATCH: 2,
    WAIT_FOR_FLASH_SALE: 3,
    SKIP_FAKE_SALE: 4,
    REJECT: 5
  };

  const sorted = [...evaluated].sort((a, b) => {
    const pa = priorityOrder[a.action] ?? 9;
    const pb = priorityOrder[b.action] ?? 9;
    if (pa !== pb) return pa - pb;
    const da = a.realDiscountVsBaselinePct ?? -999;
    const db = b.realDiscountVsBaselinePct ?? -999;
    return db - da;
  });

  return {
    buyNow: sorted.filter((x) => x.action === "BUY_NOW"),
    watch: sorted.filter((x) => x.action === "NEAR_TARGET_WATCH" || x.action === "WAIT_FOR_FLASH_SALE"),
    fakeSales: sorted.filter((x) => x.action === "SKIP_FAKE_SALE"),
    rejected: sorted.filter((x) => x.action === "REJECT"),
    all: sorted,
    summary: {
      total: sorted.length,
      buyNow: sorted.filter((x) => x.action === "BUY_NOW").length,
      watch: sorted.filter((x) => x.action === "NEAR_TARGET_WATCH" || x.action === "WAIT_FOR_FLASH_SALE").length,
      fakeSales: sorted.filter((x) => x.action === "SKIP_FAKE_SALE").length,
      rejected: sorted.filter((x) => x.action === "REJECT").length
    }
  };
}

export function formatDealReport(result, options = {}) {
  const title = options.title || "Shopee Auto Săn Sale — Voucher & Deal Audit";
  const lines = [];
  lines.push(`# ${title}`);
  lines.push("");
  lines.push(
    `**Scanned:** ${result.summary.total} | **BUY_NOW:** ${result.summary.buyNow} | **Watch:** ${result.summary.watch} | **Fake Sale Traps:** ${result.summary.fakeSales} | **Rejected:** ${result.summary.rejected}`
  );
  lines.push("");

  if (result.buyNow.length > 0) {
    lines.push("## Kèo Thơm Chốt Ngay (`BUY_NOW`)");
    lines.push("");
    lines.push("| Sản phẩm & Phân loại | Giá niêm yết | Giảm Voucher + Xu | Giá cuối (Net) | Mục tiêu | Giảm thật vs giá thường |");
    lines.push("| :--- | :---: | :---: | :---: | :---: | :---: |");
    for (const d of result.buyNow) {
      const disc = d.realDiscountVsBaselinePct !== null ? `-${d.realDiscountVsBaselinePct}%` : "N/A";
      lines.push(
        `| **${d.name}** — \`${d.variant}\` | ${formatVnd(d.basePrice)} | -${formatVnd(d.totalSavings)} | **${formatVnd(d.netPrice)}** | ${formatVnd(d.targetNetPrice)} | **${disc}** |`
      );
    }
    lines.push("");
  }

  if (result.watch.length > 0) {
    lines.push("## Đang Theo Dõi Chờ Flash Sale (`WATCH`)");
    lines.push("");
    lines.push("| Sản phẩm & Phân loại | Giá cuối (Net) | Giá mục tiêu | Trạng thái | Cảnh báo Voucher |");
    lines.push("| :--- | :---: | :---: | :---: | :--- |");
    for (const d of result.watch) {
      const warnText = d.warnings.length > 0 ? d.warnings.join("; ") : "—";
      lines.push(
        `| ${d.name} (\`${d.variant}\`) | ${formatVnd(d.netPrice)} | ${formatVnd(d.targetNetPrice)} | ${d.action} | ${warnText} |`
      );
    }
    lines.push("");
  }

  const activeVoucherWarnings = [...result.buyNow, ...result.watch].filter((d) => d.warnings.length > 0);
  if (activeVoucherWarnings.length > 0) {
    lines.push("## Lưu Ý Voucher & Điều Kiện Áp Mã (`VOUCHER_WARNINGS`)");
    lines.push("");
    for (const d of activeVoucherWarnings) {
      lines.push(`- **${d.name}** (\`${d.variant}\`): ${d.warnings.join("; ")}`);
    }
    lines.push("");
  }

  if (result.fakeSales.length > 0 || result.rejected.length > 0) {
    lines.push("## Bẫy Sale Ảo & Bị Loại (`FAKE_SALE / REJECT`)");
    lines.push("");
    lines.push("| Sản phẩm | Giá cuối | Lý do loại / Cảnh báo |");
    lines.push("| :--- | :---: | :--- |");
    for (const d of [...result.fakeSales, ...result.rejected]) {
      const reason = [...d.failureReasons, ...d.warnings].join("; ");
      lines.push(`| ${d.name} | ${formatVnd(d.netPrice)} | ${reason} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function readInput(filePath) {
  const raw = filePath ? fs.readFileSync(filePath, "utf8") : fs.readFileSync(0, "utf8");
  return JSON.parse(raw.replace(/^\uFEFF/, ""));
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const args = process.argv.slice(2);
  let jsonOut = false;
  let title = undefined;
  let now = undefined;
  let filePath = undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json") {
      jsonOut = true;
    } else if (args[i] === "--title" && args[i + 1]) {
      title = args[++i];
    } else if (args[i] === "--now" && args[i + 1]) {
      now = args[++i];
    } else if (!args[i].startsWith("--")) {
      filePath = args[i];
    }
  }

  try {
    const data = readInput(filePath);
    const result = evaluateDeals(data, now ? { now } : {});
    if (jsonOut) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatDealReport(result, { title }));
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
