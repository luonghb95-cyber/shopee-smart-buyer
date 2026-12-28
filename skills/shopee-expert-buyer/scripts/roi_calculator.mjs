#!/usr/bin/env node
/**
 * Shopee Smart Buyer v3.1 — Deterministic Lifetime ROI (TCO) & 100-Point Dual Rubric Calculator
 * Zero-dependency Node.js ESM script (Windows / macOS / Linux compatible).
 *
 * Exported API:
 *   - QUALITY_FLOOR_MIN (18)
 *   - PASS_SCORE_MIN (75)
 *   - STRONG_BUY_MIN (85)
 *   - BAIT_PRICE_RATIO_THRESHOLD (2.5)
 *   - VALID_PRICE_SOURCES
 *   - calculateTco(candidate)
 *   - evaluateCandidates(candidates, options)
 *   - formatMarkdownReport(result, options)
 *
 * CLI Usage:
 *   node skills/shopee-expert-buyer/scripts/roi_calculator.mjs <candidates.json> [--json]
 *   type candidates.json | node skills/shopee-expert-buyer/scripts/roi_calculator.mjs [--json]
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const QUALITY_FLOOR_MIN = 18;
export const PASS_SCORE_MIN = 75;
export const STRONG_BUY_MIN = 85;
export const BAIT_PRICE_RATIO_THRESHOLD = 2.5;
export const VALID_PRICE_SOURCES = [
  "shopee_live_variant",
  "shopee_live_search",
  "user_screenshot",
  "unverified",
];

const SCORE_CAPS = {
  safetyDurability: 25,
  efficacy: 15,
  roi: 15,
  marketProof: 15,
  ux: 15,
  userFit: 15,
};

function round(value, decimals = 2) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formatVnd(amount) {
  if (!Number.isFinite(amount)) return "N/A";
  return `${Math.round(amount).toLocaleString("en-US")}₫`;
}

function detectMode(candidate) {
  if (candidate.mode) {
    const m = String(candidate.mode).toLowerCase().trim();
    if (m === "durable" || m === "consumable" || m === "supplement") return m;
  }
  if (
    candidate.effectiveDays != null ||
    candidate.dailyEffectiveTarget != null ||
    candidate.dailyUnitsRequired != null
  ) {
    return "supplement";
  }
  if (candidate.effectiveUses != null || candidate.unitsPerUse != null) {
    return "consumable";
  }
  if (candidate.expectedGoodMonths != null) {
    return "durable";
  }
  return "durable";
}

/**
 * Calculate Lifetime ROI / normalized TCO for a single candidate.
 *
 * Supported modes:
 * - "durable":    price (+ prorated annualMaintenanceCost) / expectedGoodMonths -> VND/month
 * - "consumable": price / effectiveUses (or totalUnits / unitsPerUse)           -> VND/use
 * - "supplement": price / effectiveDays (or (totalUnits * unitStrength) / dailyEffectiveTarget
 *                 or totalUnits / dailyUnitsRequired)                           -> VND/effective-day
 */
export function calculateTco(candidate) {
  const price = Number(candidate.price);
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`Invalid price for candidate "${candidate.name ?? "unknown"}": ${candidate.price}`);
  }

  const mode = detectMode(candidate);

  if (mode === "durable") {
    const months = Number(candidate.expectedGoodMonths);
    if (!Number.isFinite(months) || months <= 0) {
      throw new Error(
        `Candidate "${candidate.name ?? "unknown"}" (durable) requires positive expectedGoodMonths`
      );
    }
    const annualMaintenance = Number(candidate.annualMaintenanceCost ?? 0);
    const totalLifecycleCost =
      price + (Number.isFinite(annualMaintenance) && annualMaintenance > 0
        ? (annualMaintenance * months) / 12
        : 0);
    const tcoValue = totalLifecycleCost / months;
    return {
      mode,
      tcoValue: round(tcoValue, 2),
      tcoUnit: "VND/month",
      tcoLabel: `${formatVnd(tcoValue)}/mo`,
      effectiveUnits: round(months, 2),
      effectiveUnitsLabel: `${round(months, 1)} months`,
      totalLifecycleCost: round(totalLifecycleCost, 2),
    };
  }

  if (mode === "consumable") {
    let effectiveUses = Number(candidate.effectiveUses);
    if (!Number.isFinite(effectiveUses) || effectiveUses <= 0) {
      const totalUnits = Number(candidate.totalUnits);
      const unitsPerUse = Number(candidate.unitsPerUse ?? 1);
      if (Number.isFinite(totalUnits) && totalUnits > 0 && Number.isFinite(unitsPerUse) && unitsPerUse > 0) {
        effectiveUses = totalUnits / unitsPerUse;
      }
    }
    if (!Number.isFinite(effectiveUses) || effectiveUses <= 0) {
      throw new Error(
        `Candidate "${candidate.name ?? "unknown"}" (consumable) requires positive effectiveUses or (totalUnits & unitsPerUse)`
      );
    }
    const unitName = candidate.unitName ? String(candidate.unitName).trim() : "use";
    const tcoValue = price / effectiveUses;
    return {
      mode,
      tcoValue: round(tcoValue, 2),
      tcoUnit: `VND/${unitName}`,
      tcoLabel: `${formatVnd(tcoValue)}/${unitName}`,
      effectiveUnits: round(effectiveUses, 2),
      effectiveUnitsLabel: `${round(effectiveUses, 2)} ${unitName}s`,
      totalLifecycleCost: round(price, 2),
    };
  }

  // supplement mode
  let effectiveDays = Number(candidate.effectiveDays);
  if (!Number.isFinite(effectiveDays) || effectiveDays <= 0) {
    const totalUnits = Number(candidate.totalUnits);
    const unitStrength = Number(candidate.unitStrength);
    const dailyEffectiveTarget = Number(candidate.dailyEffectiveTarget);
    const dailyUnitsRequired = Number(candidate.dailyUnitsRequired);

    if (
      Number.isFinite(totalUnits) &&
      totalUnits > 0 &&
      Number.isFinite(unitStrength) &&
      unitStrength > 0 &&
      Number.isFinite(dailyEffectiveTarget) &&
      dailyEffectiveTarget > 0
    ) {
      effectiveDays = (totalUnits * unitStrength) / dailyEffectiveTarget;
    } else if (
      Number.isFinite(totalUnits) &&
      totalUnits > 0 &&
      Number.isFinite(dailyUnitsRequired) &&
      dailyUnitsRequired > 0
    ) {
      effectiveDays = totalUnits / dailyUnitsRequired;
    }
  }

  if (!Number.isFinite(effectiveDays) || effectiveDays <= 0) {
    throw new Error(
      `Candidate "${candidate.name ?? "unknown"}" (supplement) requires positive effectiveDays, (totalUnits + unitStrength + dailyEffectiveTarget), or (totalUnits + dailyUnitsRequired)`
    );
  }

  const tcoValue = price / effectiveDays;
  return {
    mode: "supplement",
    tcoValue: round(tcoValue, 2),
    tcoUnit: "VND/effective-day",
    tcoLabel: `${formatVnd(tcoValue)}/day`,
    effectiveUnits: round(effectiveDays, 2),
    effectiveUnitsLabel: `${round(effectiveDays, 1)} effective days`,
    totalLifecycleCost: round(price, 2),
  };
}

function getScoreValue(candidate, key) {
  const scores = candidate.scores ?? {};
  const raw = scores[key] !== undefined ? scores[key] : candidate[key];
  if (raw === undefined || raw === null) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? clamp(num, 0, SCORE_CAPS[key]) : null;
}

/**
 * Compute automatic ROI score (6..15) based on relative TCO within the same mode.
 * Lower TCO gets 15; highest TCO in the comparison pool gets 6.
 */
function computeAutoRoiScore(tcoValue, minTco, maxTco) {
  if (!Number.isFinite(tcoValue) || !Number.isFinite(minTco) || !Number.isFinite(maxTco)) {
    return 10;
  }
  if (maxTco <= minTco) {
    return 15;
  }
  const ratio = (maxTco - tcoValue) / (maxTco - minTco);
  return round(clamp(6 + ratio * 9, 0, 15), 1);
}

/**
 * Evaluate, gate, score, and rank an array of Shopee product candidates.
 *
 * @param {Array<Object>|{candidates: Array<Object>}} input
 * @param {Object} [options]
 * @param {number} [options.qualityFloorMin=18]
 * @param {number} [options.passScoreMin=75]
 * @param {number} [options.strongBuyMin=85]
 * @returns {{
 *   ranked: Array<Object>,
 *   rejected: Array<Object>,
 *   all: Array<Object>,
 *   summary: {
 *     total: number,
 *     passed: number,
 *     rejected: number,
 *     topPick: Object|null,
 *     bestTcoPasser: Object|null
 *   }
 * }}
 */
export function evaluateCandidates(input, options = {}) {
  const candidates = Array.isArray(input) ? input : input?.candidates;
  if (!Array.isArray(candidates)) {
    throw new Error("evaluateCandidates expects an array of candidate objects or { candidates: [...] }");
  }

  const qualityFloorMin = options.qualityFloorMin ?? QUALITY_FLOOR_MIN;
  const passScoreMin = options.passScoreMin ?? PASS_SCORE_MIN;
  const strongBuyMin = options.strongBuyMin ?? STRONG_BUY_MIN;

  // Step 1: Compute TCO and pre-check hard gates
  const prepped = candidates.map((raw, index) => {
    const rawPriceSource =
      raw.priceSource != null ? String(raw.priceSource).trim().toLowerCase() : null;
    const priceSource =
      rawPriceSource ?? (raw.priceVerified === false ? "unverified" : "shopee_live_variant");
    const priceVerified = raw.priceVerified !== false && priceSource !== "unverified";

    const tco = priceVerified
      ? calculateTco(raw)
      : {
          mode: detectMode(raw),
          tcoValue: null,
          tcoUnit: "unverified",
          tcoLabel: "Chưa xác thực",
          effectiveUnits: null,
          effectiveUnitsLabel: "N/A",
          totalLifecycleCost: null,
        };

    const safetyDurability = getScoreValue(raw, "safetyDurability") ?? 0;
    const efficacy = getScoreValue(raw, "efficacy") ?? 0;
    const explicitRoi = getScoreValue(raw, "roi");
    const marketProof = getScoreValue(raw, "marketProof") ?? 0;
    const ux = getScoreValue(raw, "ux") ?? 0;
    const userFit = getScoreValue(raw, "userFit") ?? 0;

    const inStock = raw.inStock !== false;
    const passesQualityFloor = safetyDurability >= qualityFloorMin;
    const passesHardGates = priceVerified && inStock && passesQualityFloor;

    const warnings = [];
    if (priceSource === "shopee_live_search") {
      warnings.push(
        "BAIT_OR_MISMATCH: Price sourced from shopee_live_search card; verify exact target variant price via get_product_variants before checkout"
      );
    }
    const cardMinPrice = Number(raw.cardMinPrice);
    if (priceVerified && Number.isFinite(cardMinPrice) && cardMinPrice > 0) {
      const baitRatio = Number(raw.price) / cardMinPrice;
      if (baitRatio >= BAIT_PRICE_RATIO_THRESHOLD) {
        warnings.push(
          `BAIT_PRICE_WARNING: Target variant (${formatVnd(Number(raw.price))}) is ${round(baitRatio, 1)}x the search-card min price (${formatVnd(cardMinPrice)})`
        );
      }
    }
    if (raw.stockStatus === "unverified_captcha") {
      warnings.push("STOCK_UNVERIFIED_CAPTCHA: Live stock blocked by CAPTCHA; verify via backup Mall link");
    }

    return {
      index,
      raw,
      tco,
      priceVerified,
      priceSource,
      inStock,
      passesQualityFloor,
      passesHardGates,
      warnings,
      scores: {
        safetyDurability,
        efficacy,
        roi: explicitRoi,
        marketProof,
        ux,
        userFit,
      },
    };
  });

  // Step 2: Determine TCO min/max per mode for auto-ROI scoring (prefer hard-gate passers; fallback to verified items in mode)
  const modeBounds = new Map();
  for (const mode of ["durable", "consumable", "supplement"]) {
    const inMode = prepped.filter(
      (item) => item.tco.mode === mode && Number.isFinite(item.tco.tcoValue)
    );
    if (inMode.length === 0) continue;
    const gatePassers = inMode.filter((item) => item.passesHardGates);
    const pool = gatePassers.length >= 2 ? gatePassers : inMode;
    const values = pool.map((item) => item.tco.tcoValue);
    modeBounds.set(mode, {
      min: Math.min(...values),
      max: Math.max(...values),
    });
  }

  // Step 3: Finalize scores, failure reasons, and verdicts
  const evaluated = prepped.map((item) => {
    const bounds = modeBounds.get(item.tco.mode);
    const roiAutoScored = item.scores.roi === null;
    const roiScore = !item.priceVerified
      ? 0
      : roiAutoScored
        ? computeAutoRoiScore(item.tco.tcoValue, bounds?.min, bounds?.max)
        : item.scores.roi;

    const scores = {
      safetyDurability: item.scores.safetyDurability,
      efficacy: item.scores.efficacy,
      roi: roiScore,
      marketProof: item.scores.marketProof,
      ux: item.scores.ux,
      userFit: item.scores.userFit,
    };

    const objectiveScore = round(
      scores.safetyDurability + scores.efficacy + scores.roi + scores.marketProof,
      1
    );
    const subjectiveScore = round(scores.ux + scores.userFit, 1);
    const totalScore = round(objectiveScore + subjectiveScore, 1);

    const failureReasons = [];
    if (!item.priceVerified) {
      failureReasons.push(
        "PRICE_UNVERIFIED: Never compute ROI or recommend using guessed/estimated prices"
      );
    }
    if (!item.inStock) {
      failureReasons.push("OUT_OF_STOCK: Target variant is out of stock (inStock === false)");
    }
    if (!item.passesQualityFloor) {
      failureReasons.push(
        `QUALITY_FLOOR_FAIL: Safety/Material/Durability ${scores.safetyDurability}/25 < ${qualityFloorMin}/25 hard gate`
      );
    }
    if (totalScore < passScoreMin) {
      failureReasons.push(
        `SCORE_BELOW_THRESHOLD: Total score ${totalScore}/100 < ${passScoreMin}/100 minimum`
      );
    }

    const passed = failureReasons.length === 0;
    let verdict = "Reject";
    if (passed) {
      verdict = totalScore >= strongBuyMin ? "Strong Buy" : "Recommended";
    }

    const numericPrice =
      item.raw.price != null && Number.isFinite(Number(item.raw.price))
        ? Number(item.raw.price)
        : null;

    return {
      id: item.raw.id ?? `cand-${item.index + 1}`,
      name: item.raw.name ?? `Candidate ${item.index + 1}`,
      variant: item.raw.variant ?? "Default",
      avoidVariants: item.raw.avoidVariants ?? [],
      price: numericPrice,
      priceVerified: item.priceVerified,
      priceSource: item.priceSource,
      cardMinPrice: item.raw.cardMinPrice != null ? Number(item.raw.cardMinPrice) : null,
      inStock: item.inStock,
      stockStatus: item.raw.stockStatus ?? (item.inStock ? "in_stock" : "out_of_stock"),
      url: item.raw.url ?? null,
      shopName: item.raw.shopName ?? null,
      tco: item.tco,
      scores,
      roiAutoScored,
      objectiveScore,
      subjectiveScore,
      totalScore,
      passed,
      verdict,
      failureReasons,
      warnings: item.warnings,
    };
  });

  const ranked = evaluated
    .filter((item) => item.passed)
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (a.tco.tcoValue !== b.tco.tcoValue) return a.tco.tcoValue - b.tco.tcoValue;
      return b.objectiveScore - a.objectiveScore;
    })
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const rejected = evaluated
    .filter((item) => !item.passed)
    .sort((a, b) => b.totalScore - a.totalScore)
    .map((item) => ({ ...item, rank: null }));

  let bestTcoPasser = null;
  if (ranked.length > 0) {
    bestTcoPasser = [...ranked].sort((a, b) => a.tco.tcoValue - b.tco.tcoValue)[0];
  }

  return {
    ranked,
    rejected,
    all: [...ranked, ...rejected],
    summary: {
      total: evaluated.length,
      passed: ranked.length,
      rejected: rejected.length,
      topPick: ranked[0] ?? null,
      bestTcoPasser,
    },
  };
}

/**
 * Format evaluation results into a clean Markdown report.
 */
export function formatMarkdownReport(result, options = {}) {
  const title = options.title ?? "Shopee Smart Buyer v3.1 — Lifetime ROI & Dual-Rubric Report";
  const lines = [];

  lines.push(`# ${title}`);
  lines.push("");
  lines.push(
    `**Evaluated:** ${result.summary.total} | **Passed:** ${result.summary.passed} | **Rejected:** ${result.summary.rejected} | **Hard Gates:** \`priceVerified !== false\`, Safety/Durability \`>= ${QUALITY_FLOOR_MIN}/25\`, \`inStock !== false\`, Total \`>= ${PASS_SCORE_MIN}/100\``
  );
  lines.push("");

  lines.push("## Ranked Recommendations (Quality-Floor & Stock Passers)");
  lines.push("");

  if (result.ranked.length === 0) {
    lines.push("_No candidates cleared all mandatory gates._");
  } else {
    lines.push(
      "| Rank | Product & Exact Variant | Price | Lifetime TCO | Basis | Obj (/70) | Subj (/30) | Total (/100) | Verdict |"
    );
    lines.push("| :---: | :--- | :---: | :---: | :--- | :---: | :---: | :---: | :---: |");
    for (const item of result.ranked) {
      const label = item.url
        ? `[${item.name}](${item.url}) — \`${item.variant}\``
        : `${item.name} — \`${item.variant}\``;
      lines.push(
        `| #${item.rank} | ${label} | ${formatVnd(item.price)} | **${item.tco.tcoLabel}** | ${item.tco.effectiveUnitsLabel} | ${item.objectiveScore} | ${item.subjectiveScore} | **${item.totalScore}** | **${item.verdict}** |`
      );
    }

    lines.push("");
    lines.push("### Score Breakdown & Flags");
    for (const item of result.ranked) {
      const s = item.scores;
      const roiTag = item.roiAutoScored ? " (auto)" : "";
      lines.push(
        `- **#${item.rank} ${item.name}** (\`${item.variant}\`): Safety \`${s.safetyDurability}/25\`, Efficacy \`${s.efficacy}/15\`, ROI \`${s.roi}/15\`${roiTag}, Market \`${s.marketProof}/15\` | UX \`${s.ux}/15\`, User-Fit \`${s.userFit}/15\`.`
      );
      if (item.avoidVariants && item.avoidVariants.length > 0) {
        lines.push(`  - **Avoid sibling variants:** ${item.avoidVariants.join(", ")}`);
      }
      for (const w of item.warnings) {
        lines.push(`  - **Warning:** ${w}`);
      }
    }
  }

  lines.push("");
  lines.push("## Rejected Candidates & False-Economy Traps");
  lines.push("");

  if (result.rejected.length === 0) {
    lines.push("_No candidates rejected._");
  } else {
    lines.push("| Product & Variant | Price | Lifetime TCO | Safety (/25) | Total (/100) | Exact Failure Reason(s) |");
    lines.push("| :--- | :---: | :---: | :---: | :---: | :--- |");
    for (const item of result.rejected) {
      const priceLabel = item.priceVerified ? formatVnd(item.price) : "Chưa xác thực";
      lines.push(
        `| ${item.name} (\`${item.variant}\`) | ${priceLabel} | ${item.tco.tcoLabel} | ${item.scores.safetyDurability}/25 | ${item.totalScore}/100 | ${item.failureReasons.join("; ")} |`
      );
    }
  }

  lines.push("");
  return lines.join("\n");
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function printHelp() {
  console.log(`Shopee Smart Buyer v3.1 — ROI & Dual-Rubric Calculator

Usage:
  node roi_calculator.mjs <path/to/candidates.json> [--json] [--title "Custom Title"]
  <stdin JSON> | node roi_calculator.mjs [--json]

Options:
  --json           Output structured JSON instead of Markdown
  --title <text>   Custom Markdown report title
  -h, --help       Show this help message
`);
}

async function runCli() {
  const args = process.argv.slice(2);
  let jsonOutput = false;
  let filePath = null;
  let title = undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    } else if (arg === "--json") {
      jsonOutput = true;
    } else if (arg === "--title" && i + 1 < args.length) {
      title = args[++i];
    } else if (!arg.startsWith("-") && !filePath) {
      filePath = arg;
    } else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }

  let rawText = "";
  if (filePath) {
    rawText = fs.readFileSync(path.resolve(filePath), "utf8");
  } else if (!process.stdin.isTTY) {
    rawText = await readStdin();
  } else {
    printHelp();
    process.exit(1);
  }

  const cleanText = rawText.replace(/^\uFEFF/, "");
  if (!cleanText.trim()) {
    console.error("Error: Empty JSON input.");
    process.exit(1);
  }

  const parsed = JSON.parse(cleanText);
  const result = evaluateCandidates(parsed);

  if (jsonOutput) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatMarkdownReport(result, { title }));
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) {
  runCli().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
