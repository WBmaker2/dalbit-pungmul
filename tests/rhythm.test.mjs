import test from "node:test";
import assert from "node:assert/strict";
import {
  PERFECT_WINDOW,
  GREAT_WINDOW,
  GOOD_WINDOW,
  JUDGE_INFO,
  judgeTiming,
  rankFor,
  isClearedRank,
  starsFor,
  unitScore,
  accuracyOf,
  countUnits,
  betterRank,
  formatTime,
  formatAccuracy,
} from "../rhythm.js";

test("judgeTiming: 창(초) 안쪽은 단계별 판정, 바깥은 miss", () => {
  assert.equal(judgeTiming(0), "perfect");
  assert.equal(judgeTiming(PERFECT_WINDOW), "perfect");
  assert.equal(judgeTiming(-PERFECT_WINDOW), "perfect");
  assert.equal(judgeTiming(PERFECT_WINDOW + 0.001), "great");
  assert.equal(judgeTiming(-(PERFECT_WINDOW + 0.001)), "great");
  assert.equal(judgeTiming(GREAT_WINDOW), "great");
  assert.equal(judgeTiming(GREAT_WINDOW + 0.001), "good");
  assert.equal(judgeTiming(-(GREAT_WINDOW + 0.001)), "good");
  assert.equal(judgeTiming(GOOD_WINDOW), "good");
  assert.equal(judgeTiming(GOOD_WINDOW + 0.001), "miss");
  assert.equal(judgeTiming(-0.5), "miss");
  // 판정 정보 표
  assert.equal(JUDGE_INFO.perfect.weight, 1);
  assert.equal(JUDGE_INFO.miss.weight, 0);
  assert.ok(JUDGE_INFO.great.base > JUDGE_INFO.good.base);
});

test("rankFor / isClearedRank: SSS·SS·S·A·B·C, 72% 미만은 D(미클리어)", () => {
  assert.equal(rankFor(100), "SSS");
  assert.equal(rankFor(99.9), "SSS");
  assert.equal(rankFor(99.89), "SS");
  assert.equal(rankFor(98.5), "SS");
  assert.equal(rankFor(98.49), "S");
  assert.equal(rankFor(96), "S");
  assert.equal(rankFor(95.99), "A");
  assert.equal(rankFor(90), "A");
  assert.equal(rankFor(89.99), "B");
  assert.equal(rankFor(82), "B");
  assert.equal(rankFor(81.99), "C");
  assert.equal(rankFor(72), "C");
  assert.equal(rankFor(71.99), "D");
  assert.equal(rankFor(0), "D");
  assert.equal(isClearedRank("SSS"), true);
  assert.equal(isClearedRank("SS"), true);
  assert.equal(isClearedRank("C"), true);
  assert.equal(isClearedRank("S"), true);
  assert.equal(isClearedRank("D"), false);
  assert.equal(betterRank("A", "B"), "A");
  assert.equal(betterRank("C", "S"), "S");
  assert.equal(betterRank("SS", "S"), "SS");
  assert.equal(betterRank("SSS", "SS"), "SSS");
  assert.equal(betterRank("none", "D"), "D");
});

test("starsFor: 클리어 ★1, 정확도 90% 이상 ★1, 놓침 0 ★1", () => {
  assert.equal(starsFor(0, 10, false), 0);
  assert.equal(starsFor(72, 5, true), 1);
  assert.equal(starsFor(89.9, 3, true), 1);
  assert.equal(starsFor(90, 3, true), 2);
  assert.equal(starsFor(95, 0, true), 3);
  assert.equal(starsFor(100, 0, true), 3);
  assert.equal(starsFor(85, 0, true), 2);
});

test("unitScore: 콤보 보너스 최대 +50%", () => {
  assert.equal(unitScore(100, 1), 101);
  assert.equal(unitScore(100, 10), 110);
  assert.equal(unitScore(100, 50), 150);
  assert.equal(unitScore(100, 999), 150);
  assert.equal(unitScore(70, 0), 70);
  assert.equal(unitScore(0, 40), 0);
});

test("accuracyOf / countUnits / format helpers", () => {
  assert.equal(accuracyOf(0, 0), 100);
  assert.equal(accuracyOf(10, 10), 100);
  assert.equal(Math.round(accuracyOf(7, 10) * 10) / 10, 70);
  const notes = [
    { type: "tap" },
    { type: "hold" },
    { type: "tap" },
    { type: "hold" },
  ];
  assert.equal(countUnits(notes), 6);
  assert.equal(formatTime(65.4), "1:05");
  assert.equal(formatTime(0), "0:00");
  assert.equal(formatAccuracy(96.45), "96.5%");
});
