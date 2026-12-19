// 달빛 풍물단 — 박자 판정·점수·랭크·별 계산 (DOM/Audio 없이 동작하는 순수 모듈)
// game.js(브라우저)와 tests/(Node)가 함께 사용합니다.

export const PERFECT_WINDOW = 0.055; // 초
export const GREAT_WINDOW = 0.115;
export const GOOD_WINDOW = 0.185;
export const COMBO_BONUS_CAP = 50; // 콤보 보너스 최대 +50%

export const JUDGE_INFO = {
  perfect: { key: "perfect", label: "참 잘함", weight: 1, base: 100 },
  great: { key: "great", label: "잘함", weight: 0.7, base: 70 },
  good: { key: "good", label: "아쉬움", weight: 0.3, base: 30 },
  miss: { key: "miss", label: "놓침", weight: 0, base: 0 },
};

/**
 * 입력 시각과 노트 시각의 차이(초)로 판정을 고릅니다.
 * diff = (플레이어가 누른 노래 시각) - (노트 시각). 음수면 빠름, 양수면 느림.
 */
export function judgeTiming(diffSec) {
  const a = Math.abs(diffSec);
  if (a <= PERFECT_WINDOW) return "perfect";
  if (a <= GREAT_WINDOW) return "great";
  if (a <= GOOD_WINDOW) return "good";
  return "miss";
}

// 정확도 기준 랭크. C(72% 이상)부터 클리어.
export const RANKS = [
  { key: "SSS", min: 99.9 },
  { key: "SS", min: 98.5 },
  { key: "S", min: 96 },
  { key: "A", min: 90 },
  { key: "B", min: 82 },
  { key: "C", min: 72 },
];
export const RANK_ORDER = { SSS: 7, SS: 6, S: 5, A: 4, B: 3, C: 2, D: 1, none: 0 };

export function rankFor(accuracy) {
  for (const r of RANKS) if (accuracy >= r.min) return r.key;
  return "D";
}

export function isClearedRank(rank) {
  return rank === "SSS" || rank === "SS" || rank === "S" || rank === "A" || rank === "B" || rank === "C";
}

/** 별 1~3개: 클리어 ★1, 정확도 90% 이상 ★1, 놓침 0(풀콤보) ★1 */
export function starsFor(accuracy, misses, cleared) {
  if (!cleared) return 0;
  let stars = 1;
  if (accuracy >= 90) stars++;
  if (misses === 0) stars++;
  return stars;
}

/** 유닛 하나의 점수: 기본 점수 × (1 + 콤보 보너스, 최대 +50%) */
export function unitScore(base, comboAfter) {
  return Math.round(base * (1 + Math.min(Math.max(comboAfter, 0), COMBO_BONUS_CAP) * 0.01));
}

/** 정확도(%) = 가중치 합 / 판정 유닛 수 × 100 */
export function accuracyOf(weightSum, units) {
  if (!units) return 100;
  return (weightSum / units) * 100;
}

/** 홀드 노트는 머리·꼬리 2유닛, 일반 노트는 1유닛 */
export function countUnits(notes) {
  let n = 0;
  for (const note of notes) n += note.type === "hold" ? 2 : 1;
  return n;
}

/** 두 랭크 중 더 높은 쪽 (S > A > B > C > D). 'none'은 기록 없음. */
export function betterRank(a, b) {
  return (RANK_ORDER[a] || 0) >= (RANK_ORDER[b] || 0) ? a : b;
}

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function formatAccuracy(acc) {
  const v = Math.round(Number(acc) * 10 + 1e-9) / 10;
  return `${v.toFixed(1)}%`;
}
