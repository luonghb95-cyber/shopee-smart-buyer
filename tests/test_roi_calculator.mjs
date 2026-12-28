import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  QUALITY_FLOOR_MIN,
  calculateTco,
  evaluateCandidates,
} from "../skills/shopee-expert-buyer/scripts/roi_calculator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, "..");
const CLI_SCRIPT = path.join(
  PLUGIN_ROOT,
  "skills",
  "shopee-expert-buyer",
  "scripts",
  "roi_calculator.mjs"
);

test("1. False-economy TCO reversal: 150k Fantech Agile MP453 (30 mo) beats 55k pad (4 mo) on TCO and score", () => {
  const candidates = [
    {
      id: "cheap-pad",
      name: "Unbranded 2mm Glued Mousepad",
      variant: "80x30cm 2mm",
      mode: "durable",
      price: 55000,
      expectedGoodMonths: 4,
      inStock: true,
      scores: {
        safetyDurability: 18, // barely clears floor so both compete on TCO & total score
        efficacy: 11,
        marketProof: 13,
        ux: 10,
        userFit: 11,
      },
    },
    {
      id: "fantech-mp453",
      name: "Fantech Agile MP453",
      variant: "MP453 45x40cm 3mm",
      mode: "durable",
      price: 150000,
      expectedGoodMonths: 30,
      inStock: true,
      scores: {
        safetyDurability: 23,
        efficacy: 14,
        marketProof: 14,
        ux: 14,
        userFit: 14,
      },
    },
  ];

  const result = evaluateCandidates(candidates);

  assert.equal(result.summary.topPick.id, "fantech-mp453");
  assert.equal(result.summary.bestTcoPasser.id, "fantech-mp453");

  const fantech = result.all.find((c) => c.id === "fantech-mp453");
  const cheap = result.all.find((c) => c.id === "cheap-pad");

  assert.equal(fantech.tco.tcoValue, 5000);
  assert.equal(cheap.tco.tcoValue, 13750);
  assert.ok(fantech.tco.tcoValue < cheap.tco.tcoValue, "150k durable pad must have lower monthly TCO");
  assert.ok(fantech.scores.roi > cheap.scores.roi, "150k durable pad must earn higher auto-ROI score");
  assert.ok(fantech.totalScore > cheap.totalScore, "150k durable pad must win on total score");
  assert.equal(fantech.rank, 1);
  assert.equal(fantech.verdict, "Strong Buy");
});

test("2. Quality-Floor Gate: < 18/25 safety/durability auto-disqualifies even ultra-cheap items", () => {
  const candidates = [
    {
      id: "ultra-cheap-junk",
      name: "Ultra-Cheap Peeling Pad",
      variant: "Default",
      mode: "durable",
      price: 15000,
      expectedGoodMonths: 24, // unrealistically low TCO
      inStock: true,
      scores: {
        safetyDurability: QUALITY_FLOOR_MIN - 1, // 17/25 -> MUST fail
        efficacy: 15,
        roi: 15,
        marketProof: 15,
        ux: 15,
        userFit: 15,
      },
    },
    {
      id: "solid-pick",
      name: "Verified Durable Pad",
      variant: "45x40cm Stitched",
      mode: "durable",
      price: 160000,
      expectedGoodMonths: 30,
      inStock: true,
      scores: {
        safetyDurability: 22,
        efficacy: 13,
        marketProof: 14,
        ux: 13,
        userFit: 13,
      },
    },
  ];

  const result = evaluateCandidates(candidates);

  assert.equal(result.ranked.length, 1);
  assert.equal(result.ranked[0].id, "solid-pick");
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].id, "ultra-cheap-junk");
  assert.equal(result.rejected[0].passed, false);
  assert.equal(result.rejected[0].verdict, "Reject");
  assert.ok(
    result.rejected[0].failureReasons.some((r) => r.startsWith("QUALITY_FLOOR_FAIL")),
    "Expected QUALITY_FLOOR_FAIL reason"
  );
});

test("3. Out-of-Stock Gate: inStock: false auto-disqualifies even top-scoring items", () => {
  const candidates = [
    {
      id: "oos-champion",
      name: "Sold-Out Flagship Bottle",
      variant: "SUS304 750ml",
      mode: "durable",
      price: 250000,
      expectedGoodMonths: 60,
      inStock: false,
      scores: {
        safetyDurability: 25,
        efficacy: 15,
        roi: 15,
        marketProof: 15,
        ux: 15,
        userFit: 15,
      },
    },
    {
      id: "in-stock-runner",
      name: "In-Stock SUS304 Bottle",
      variant: "SUS304 700ml",
      mode: "durable",
      price: 280000,
      expectedGoodMonths: 60,
      inStock: true,
      scores: {
        safetyDurability: 23,
        efficacy: 14,
        marketProof: 14,
        ux: 13,
        userFit: 13,
      },
    },
  ];

  const result = evaluateCandidates(candidates);

  assert.equal(result.ranked.length, 1);
  assert.equal(result.ranked[0].id, "in-stock-runner");
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].id, "oos-champion");
  assert.equal(result.rejected[0].passed, false);
  assert.ok(
    result.rejected[0].failureReasons.some((r) => r.startsWith("OUT_OF_STOCK")),
    "Expected OUT_OF_STOCK failure reason"
  );
});

test("4. Supplement cost-per-effective-day normalization: 1000 IU vs 2000 IU for 2000 IU daily target", () => {
  const d3_1000 = {
    id: "d3-1000iu",
    name: "Vitamin D3 1000 IU (60 softgels)",
    variant: "60 softgels",
    mode: "supplement",
    price: 120000,
    totalUnits: 60,
    unitStrength: 1000,
    dailyEffectiveTarget: 2000,
    inStock: true,
    scores: {
      safetyDurability: 22,
      efficacy: 13,
      marketProof: 13,
      ux: 12,
      userFit: 13,
    },
  };

  const d3_2000 = {
    id: "d3-2000iu",
    name: "Vitamin D3 2000 IU (60 softgels)",
    variant: "60 softgels",
    mode: "supplement",
    price: 180000,
    totalUnits: 60,
    unitStrength: 2000,
    dailyEffectiveTarget: 2000,
    inStock: true,
    scores: {
      safetyDurability: 22,
      efficacy: 13,
      marketProof: 13,
      ux: 12,
      userFit: 13,
    },
  };

  const tco1000 = calculateTco(d3_1000);
  const tco2000 = calculateTco(d3_2000);

  assert.equal(tco1000.mode, "supplement");
  assert.equal(tco1000.tcoUnit, "VND/effective-day");
  assert.equal(tco1000.effectiveUnits, 30);
  assert.equal(tco1000.tcoValue, 4000);

  assert.equal(tco2000.effectiveUnits, 60);
  assert.equal(tco2000.tcoValue, 3000);

  const result = evaluateCandidates([d3_1000, d3_2000]);
  assert.equal(result.summary.bestTcoPasser.id, "d3-2000iu");
  assert.equal(result.summary.topPick.id, "d3-2000iu");
});

test("5. CLI execution test: roi_calculator.mjs runs cleanly in --json and Markdown modes", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "shopee-roi-test-"));
  const inputPath = path.join(tmpDir, "candidates.json");

  const payload = [
    {
      id: "mp453",
      name: "Fantech Agile MP453",
      variant: "45x40cm 3mm",
      mode: "durable",
      price: 150000,
      expectedGoodMonths: 30,
      inStock: true,
      scores: {
        safetyDurability: 23,
        efficacy: 14,
        marketProof: 14,
        ux: 14,
        userFit: 14,
      },
    },
    {
      id: "trap",
      name: "Cheap Glued Pad",
      variant: "80x30cm 2mm",
      mode: "durable",
      price: 55000,
      expectedGoodMonths: 4,
      inStock: true,
      scores: {
        safetyDurability: 12,
        efficacy: 8,
        marketProof: 12,
        ux: 8,
        userFit: 8,
      },
    },
  ];

  fs.writeFileSync(inputPath, JSON.stringify(payload, null, 2), "utf8");

  try {
    const jsonStdout = execFileSync(process.execPath, [CLI_SCRIPT, inputPath, "--json"], {
      cwd: PLUGIN_ROOT,
      encoding: "utf8",
    });

    const parsed = JSON.parse(jsonStdout);
    assert.equal(parsed.summary.total, 2);
    assert.equal(parsed.summary.passed, 1);
    assert.equal(parsed.summary.rejected, 1);
    assert.equal(parsed.summary.topPick.id, "mp453");
    assert.equal(parsed.rejected[0].id, "trap");

    const mdStdout = execFileSync(
      process.execPath,
      [CLI_SCRIPT, inputPath, "--title", "CLI Smoke Test Report"],
      {
        cwd: PLUGIN_ROOT,
        encoding: "utf8",
      }
    );

    assert.match(mdStdout, /# CLI Smoke Test Report/);
    assert.match(mdStdout, /Fantech Agile MP453/);
    assert.match(mdStdout, /QUALITY_FLOOR_FAIL/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("6. Zero-Guessed-Price Gate: priceVerified: false or priceSource: 'unverified' auto-disqualifies with PRICE_UNVERIFIED", () => {
  const candidates = [
    {
      id: "guessed-150k-pad",
      name: "Fantech Agile MP453 (Guessed 150k vs Actual 394k)",
      variant: "MP453 45x40cm 3mm",
      mode: "durable",
      price: 150000,
      priceVerified: false,
      expectedGoodMonths: 30,
      inStock: true,
      scores: {
        safetyDurability: 24,
        efficacy: 15,
        marketProof: 15,
        ux: 15,
        userFit: 15,
      },
    },
    {
      id: "unverified-source-pad",
      name: "Unverified Snippet Pad",
      variant: "45x40cm",
      mode: "durable",
      price: 120000,
      priceSource: "unverified",
      expectedGoodMonths: 24,
      inStock: true,
      scores: {
        safetyDurability: 23,
        efficacy: 14,
        marketProof: 14,
        ux: 14,
        userFit: 14,
      },
    },
    {
      id: "verified-live-pad",
      name: "Verified Live-Variant Pad",
      variant: "45x40cm Stitched",
      mode: "durable",
      price: 394000,
      priceVerified: true,
      priceSource: "shopee_live_variant",
      expectedGoodMonths: 36,
      inStock: true,
      scores: {
        safetyDurability: 23,
        efficacy: 14,
        marketProof: 14,
        ux: 13,
        userFit: 13,
      },
    },
    {
      id: "search-card-pad",
      name: "Search-Card Priced Pad",
      variant: "45x40cm",
      mode: "durable",
      price: 350000,
      priceVerified: true,
      priceSource: "shopee_live_search",
      expectedGoodMonths: 30,
      inStock: true,
      scores: {
        safetyDurability: 22,
        efficacy: 13,
        marketProof: 13,
        ux: 12,
        userFit: 12,
      },
    },
  ];

  const result = evaluateCandidates(candidates);

  assert.equal(result.ranked.length, 2);
  assert.equal(result.summary.topPick.id, "verified-live-pad");
  assert.equal(result.rejected.length, 2);

  for (const rejectedId of ["guessed-150k-pad", "unverified-source-pad"]) {
    const rejected = result.rejected.find((c) => c.id === rejectedId);
    assert.ok(rejected, `Expected ${rejectedId} to be rejected`);
    assert.equal(rejected.passed, false);
    assert.equal(rejected.verdict, "Reject");
    assert.equal(rejected.priceVerified, false);
    assert.equal(rejected.priceSource, "unverified");
    assert.equal(rejected.tco.tcoValue, null);
    assert.equal(rejected.tco.tcoLabel, "Chưa xác thực");
    assert.equal(rejected.scores.roi, 0);
    assert.ok(
      rejected.failureReasons.some((r) => r.startsWith("PRICE_UNVERIFIED")),
      `Expected PRICE_UNVERIFIED failure reason for ${rejectedId}`
    );
  }

  const searchCardCandidate = result.ranked.find((c) => c.id === "search-card-pad");
  assert.ok(searchCardCandidate, "Expected search-card candidate to pass with warning");
  assert.ok(
    searchCardCandidate.warnings.some((w) => w.startsWith("BAIT_OR_MISMATCH")),
    "Expected BAIT_OR_MISMATCH warning when priceSource is shopee_live_search"
  );
});
