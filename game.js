// 달빛 풍물단 — Moonlit Pungmul Rhythm
// Canvas 2D + WebAudio only. No external image or sound assets.
//
// 조작: 떨어지는 노트가 판정선에 닿을 때 4개 레인을 터치·클릭하거나 키보드로 두드립니다(기본 D F J K, 설정에서 변경 가능).
//       곡을 끝까지 치면 정확도에 따라 SSS/SS/S/A/B/C 랭크와 별 1~3개가 주어지고, 클리어하면 다음 곡이 열립니다.
// 키보드: D F J K 레인, Space/Enter 확인, Esc/P 일시정지, Esc 닫기·돌아가기, M 소리, ↑ ↓ 곡 선택, R 결과에서 한 번 더.

import {
  SONGS,
  DIFFICULTIES,
  DIFF_KEYS,
  compileChart,
  getDifficultyNotes,
  songLengthSec,
} from "./songs.js";
import {
  JUDGE_INFO,
  GOOD_WINDOW,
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
} from "./rhythm.js";
import { createAudioEngine } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const ui = {
  hud: $("hud"),
  hudSong: $("hud-song"),
  hudJangdan: $("hud-jangdan"),
  hudAccuracy: $("hud-accuracy"),
  hudScore: $("hud-score"),
  hudProgress: $("hud-progress"),
  muteBtn: $("mute-btn"),
  iconSoundOn: $("icon-sound-on"),
  iconSoundOff: $("icon-sound-off"),
  pauseBtn: $("pause-btn"),
  titleScreen: $("title-screen"),
  titleBest: $("title-best"),
  titleCollected: $("title-collected"),
  titleRankTitle: $("title-rank-title"),
  startBtn: $("start-btn"),
  settingsBtn: $("settings-btn"),
  helpBtn: $("help-btn"),
  learnBtn: $("learn-btn"),
  customBtn: $("custom-btn"),
  updatesBtn: $("updates-btn"),
  selectScreen: $("select-screen"),
  diffBtns: $("diff-btns"),
  sortBtn: $("sort-btn"),
  weeklyChip: $("weekly-chip"),
  selectList: $("select-list"),
  selectDetail: $("select-detail"),
  selectStartBtn: $("select-start-btn"),
  selectStartLabel: $("select-start-label"),
  previewBtn: $("preview-btn"),
  practiceBtn: $("practice-btn"),
  selectSettingsBtn: $("select-settings-btn"),
  coopBtn: $("coop-btn"),
  selectHomeBtn: $("select-home-btn"),
  pauseScreen: $("pause-screen"),
  pauseDesc: $("pause-desc"),
  resumeBtn: $("resume-btn"),
  restartPauseBtn: $("restart-pause-btn"),
  selectPauseBtn: $("select-pause-btn"),
  quitPauseBtn: $("quit-pause-btn"),
  resultsScreen: $("results-screen"),
  resultsEyebrow: $("results-eyebrow"),
  resultsTitle: $("results-title"),
  resultsMeta: $("results-meta"),
  rankBadge: $("rank-badge"),
  finalAccuracy: $("final-accuracy"),
  finalBest: $("final-best"),
  resultStars: $("result-stars"),
  finalScore: $("final-score"),
  recordBadge: $("record-badge"),
  perfectBadge: $("perfect-badge"),
  allPerfectBadge: $("allperfect-badge"),
  statCombo: $("stat-combo"),
  statPerfect: $("stat-perfect"),
  statMiss: $("stat-miss"),
  timingBox: $("timing-box"),
  timingText: $("timing-text"),
  applyOffsetBtn: $("apply-offset-btn"),
  weakBox: $("weak-box"),
  weakText: $("weak-text"),
  practiceWeakBtn: $("practice-weak-btn"),
  unlockNote: $("unlock-note"),
  primaryBtn: $("primary-btn"),
  primaryLabel: $("primary-label"),
  primarySub: $("primary-sub"),
  retryBtn: $("retry-btn"),
  selectResultsBtn: $("select-results-btn"),
  homeResultsBtn: $("home-results-btn"),
  resultsKeyhint: $("results-keyhint"),
  settingsScreen: $("settings-screen"),
  speedBtns: $("speed-btns"),
  offsetSlider: $("offset-slider"),
  offsetValue: $("offset-value"),
  calStart: $("cal-start"),
  calTap: $("cal-tap"),
  calStatus: $("cal-status"),
  offsetReset: $("offset-reset"),
  volMaster: $("vol-master"),
  volMasterVal: $("vol-master-val"),
  volMusic: $("vol-music"),
  volMusicVal: $("vol-music-val"),
  volSfx: $("vol-sfx"),
  volSfxVal: $("vol-sfx-val"),
  keyBtns: $("key-btns"),
  keyStatus: $("key-status"),
  toggleSymbols: $("toggle-symbols"),
  toggleFx: $("toggle-fx"),
  fullscreenBtn: $("fullscreen-btn"),
  exportCsvBtn: $("export-csv-btn"),
  exportJsonBtn: $("export-json-btn"),
  importJsonFile: $("import-json-file"),
  recordIoStatus: $("record-io-status"),
  recordSummary: $("record-summary"),
  resetAllBtn: $("reset-all-btn"),
  settingsCloseBtn: $("settings-close-btn"),
  tutorialScreen: $("tutorial-screen"),
  tutorialCloseBtn: $("tutorial-close-btn"),
  tutorialEyebrow: $("tutorial-eyebrow"),
  tutorialTitle: $("tutorial-title"),
  practiceScreen: $("practice-screen"),
  practiceSongDesc: $("practice-song-desc"),
  practiceRangeChip: $("practice-range-chip"),
  practiceStart: $("practice-start"),
  practiceEnd: $("practice-end"),
  practiceRateBtns: $("practice-rate-btns"),
  practiceHandBtns: $("practice-hand-btns"),
  practiceMetro: $("practice-metro"),
  practiceStartBtn: $("practice-start-btn"),
  practiceCloseBtn: $("practice-close-btn"),
  learnScreen: $("learn-screen"),
  learnList: $("learn-list"),
  learnCloseBtn: $("learn-close-btn"),
  customScreen: $("custom-screen"),
  customName: $("custom-name"),
  customBpm: $("custom-bpm"),
  customGroove: $("custom-groove"),
  customRecordBtn: $("custom-record-btn"),
  customPads: $("custom-pads"),
  customStatus: $("custom-status"),
  customSaveBtn: $("custom-save-btn"),
  customCloseBtn: $("custom-close-btn"),
  customCount: $("custom-count"),
  customList: $("custom-list"),
  customExportBtn: $("custom-export-btn"),
  customImportFile: $("custom-import-file"),
  customIoStatus: $("custom-io-status"),
  updatesScreen: $("updates-screen"),
  updatesCloseBtn: $("updates-close-btn"),
  live: $("live-region"),
};
const starEls = [...ui.resultStars.querySelectorAll(".star-icon")];

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------
const LANE_COLORS = [
  { hex: "#ffd166", rgb: "255, 209, 102", light: "#fff0b8", dark: "#b97e12", name: "꽹과리" },
  { hex: "#9bb8ff", rgb: "155, 184, 255", light: "#e2ebff", dark: "#4f6db8", name: "징" },
  { hex: "#ff8a7a", rgb: "255, 138, 122", light: "#ffd9d2", dark: "#b94a3e", name: "장구" },
  { hex: "#7fe3c0", rgb: "127, 227, 192", light: "#d8fff2", dark: "#2f9478", name: "북" },
];
const LANE_SYMBOLS = ["✦", "●", "▲", "■"];
const DEFAULT_KEYS = ["KeyD", "KeyF", "KeyJ", "KeyK"];
const RESERVED_CODES = new Set([
  "Escape", "KeyP", "KeyM", "Space", "Enter", "NumpadEnter",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Backspace", "Unidentified", "KeyR",
]);
const SPEEDS = {
  slow: { label: "느리게", approach: 1.85 },
  normal: { label: "보통", approach: 1.45 },
  fast: { label: "빠르게", approach: 1.06 },
};
const STORE_KEY = "dalbit-pungmul-save-v1";
const MUTE_KEY = "dalbit-pungmul-muted";
const CAL_BEATS = 8;
const CAL_BEAT = 0.75; // 80 BPM
const FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';

// 칭호와 상모 리본 색 (모은 별 0~45개)
const TITLES = [
  { min: 0, name: "새내기 풍물꾼", ribbon: ["#ffd166", "#ff8a7a"] },
  { min: 6, name: "마을 장단꾼", ribbon: ["#8fe3c4", "#7cc0ff"] },
  { min: 15, name: "신명 나는 풍물패", ribbon: ["#ff8a7a", "#c2a6ff"] },
  { min: 30, name: "달빛 풍물단", ribbon: ["#9bb8ff", "#ffd166"] },
  { min: 45, name: "전설의 풍물대장", ribbon: ["#ffe08a", "#ffffff"] },
];
function titleFor(stars) {
  let tier = TITLES[0];
  for (const x of TITLES) if (stars >= x.min) tier = x;
  return tier;
}

const GROOVE_LABELS = { semachi: "세마치", gutgeori: "굿거리", jajin: "자진모리", hwimori: "휘모리" };
const CUSTOM_BPMS = [84, 96, 108, 120, 132];
const LEARN_CARDS = [
  { key: "semachi", name: "세마치", bpm: 84, desc: "3+3+2로 굴러가는 느긋한 장단. ‘달 뜨는 마당’과 ‘한바탕 대동놀이’ 첫 구간이 이 장단에서 영감을 받았어요." },
  { key: "gutgeori", name: "굿거리", bpm: 96, desc: "통통 튀는 네 박자 장단. ‘신명 나는 저녁’이 이 장단에서 영감을 받았어요." },
  { key: "jajin", name: "자진모리", bpm: 112, desc: "몰아치는 ‘덕-덕’ 장구가 특징. ‘꽹과리 질주’가 이 장단에서 영감을 받았어요." },
  { key: "hwimori", name: "휘모리", bpm: 128, desc: "빠르게 몰아치는 장단. ‘별 쏟아지는 밤’과 ‘한바탕 대동놀이’ 후반이 이 장단에서 영감을 받았어요." },
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (n) => Math.round(n).toLocaleString("ko-KR");
const mod = (a, n) => ((a % n) + n) % n;

function readStore(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* 저장소를 쓸 수 없어도 게임은 동작 */
  }
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rrect(c, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}
function eventPerf(e) {
  const now = performance.now();
  const ts = e.timeStamp;
  return ts > now - 3000 && ts <= now + 60 ? ts : now;
}
function downloadTextFile(filename, text, mime) {
  try {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    return true;
  } catch {
    return false;
  }
}

let prefersReducedMotion = false;
try {
  prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
} catch {
  /* ignore */
}
let isCoarse = false;
try {
  isCoarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
} catch {
  /* ignore */
}

// ---------------------------------------------------------------------------
// Save data (localStorage) — v2: 난이도별 기록 · 설정 확장 · 커스텀 채보 (v1 자동 이관)
// ---------------------------------------------------------------------------
function emptyRec() {
  return { rank: "none", accuracy: 0, score: 0, maxCombo: 0, stars: 0, cleared: false, fullCombo: false, plays: 0 };
}
function defaultSave() {
  return {
    songs: {},
    settings: {
      speed: "normal",
      offsetMs: 0,
      uiDifficulty: "normal",
      keys: DEFAULT_KEYS.slice(),
      volumes: { master: 90, music: 90, sfx: 100 },
      reduceFx: false,
      noteSymbols: false,
      tutorialSeen: false,
    },
    recent: {},
    customCharts: [],
  };
}
function sanitizeRec(r) {
  if (!r || typeof r !== "object") return emptyRec();
  const rank = ["SSS", "SS", "S", "A", "B", "C", "D", "none"].includes(r.rank) ? r.rank : "none";
  return {
    rank,
    accuracy: Number.isFinite(+r.accuracy) ? clamp(Math.round(+r.accuracy * 100) / 100, 0, 100) : 0,
    score: Number.isFinite(+r.score) ? Math.max(0, Math.floor(+r.score)) : 0,
    maxCombo: Number.isFinite(+r.maxCombo) ? Math.max(0, Math.floor(+r.maxCombo)) : 0,
    stars: clamp(Math.floor(+r.stars) || 0, 0, 3),
    cleared: !!r.cleared || (rank !== "D" && rank !== "none"),
    fullCombo: !!r.fullCombo,
    plays: Math.max(0, Math.floor(+r.plays) || 0),
  };
}
function sanitizeKeys(arr) {
  const used = new Set();
  const out = [null, null, null, null];
  if (Array.isArray(arr)) {
    for (let i = 0; i < 4; i++) {
      const k = arr[i];
      if (typeof k === "string" && /^[A-Za-z0-9]+$/.test(k) && !RESERVED_CODES.has(k) && !used.has(k)) {
        out[i] = k;
        used.add(k);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    if (out[i]) continue;
    let k = DEFAULT_KEYS.find((d) => !used.has(d));
    if (!k) {
      const pool = "ABCDEFGHIJKLNOQRSTUVWXYZ0123456789";
      const ch = [...pool].find((c) => !used.has("Key" + c));
      k = "Key" + ch;
    }
    out[i] = k;
    used.add(k);
  }
  return out;
}
function isValidCustomChart(c) {
  return (
    c &&
    typeof c === "object" &&
    typeof c.id === "string" &&
    typeof c.title === "string" &&
    CUSTOM_BPMS.includes(Number(c.bpm)) &&
    !!GROOVE_LABELS[c.groove] &&
    Array.isArray(c.events) &&
    c.events.length > 0 &&
    c.events.every(
      (e) =>
        Array.isArray(e) &&
        e.length === 2 &&
        Number.isInteger(e[0]) &&
        e[0] >= 0 &&
        e[0] < 32 &&
        Number.isInteger(e[1]) &&
        e[1] >= 0 &&
        e[1] <= 3
    )
  );
}
function normalizeCustomChart(c) {
  const seen = new Set();
  const events = [];
  for (const [slot, lane] of c.events) {
    const k = slot + ":" + lane;
    if (seen.has(k)) continue;
    seen.add(k);
    events.push([slot, lane]);
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {
    id: String(c.id).slice(0, 48) || "custom-" + Date.now().toString(36),
    title: String(c.title).trim().slice(0, 18) || "내 장단",
    bpm: Number(c.bpm),
    groove: c.groove,
    events,
    createdAt: Number(c.createdAt) || Date.now(),
  };
}
function sanitizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  if (raw.songs && typeof raw.songs === "object") {
    for (const song of SONGS) {
      const r = raw.songs[song.id];
      if (!r || typeof r !== "object") continue;
      if (r.easy === undefined && r.normal === undefined && r.hard === undefined) {
        // v1 평면 기록 → normal 난이도 기록으로 이관
        base.songs[song.id] = { easy: emptyRec(), normal: sanitizeRec(r), hard: emptyRec() };
      } else {
        base.songs[song.id] = { easy: sanitizeRec(r.easy), normal: sanitizeRec(r.normal), hard: sanitizeRec(r.hard) };
      }
    }
  }
  const s = raw.settings || {};
  base.settings.speed = SPEEDS[s.speed] ? s.speed : "normal";
  const off = Number(s.offsetMs);
  base.settings.offsetMs = Number.isFinite(off) ? clamp(Math.round(off / 5) * 5, -250, 250) : 0;
  base.settings.uiDifficulty = DIFFICULTIES[s.uiDifficulty] ? s.uiDifficulty : "normal";
  base.settings.keys = sanitizeKeys(s.keys);
  const v = s.volumes || {};
  const cv = (x, d) => {
    const n = Number(x);
    return Number.isFinite(n) ? clamp(Math.round(n / 5) * 5, 0, 100) : d;
  };
  base.settings.volumes = { master: cv(v.master, 90), music: cv(v.music, 90), sfx: cv(v.sfx, 100) };
  base.settings.reduceFx = !!s.reduceFx;
  base.settings.noteSymbols = !!s.noteSymbols;
  base.settings.tutorialSeen = !!s.tutorialSeen;
  if (raw.recent && typeof raw.recent === "object") {
    for (const [k, val] of Object.entries(raw.recent)) {
      if (Number.isFinite(+val)) base.recent[k] = +val;
    }
  }
  if (Array.isArray(raw.customCharts)) {
    base.customCharts = raw.customCharts.filter(isValidCustomChart).slice(0, 12).map(normalizeCustomChart);
  }
  return base;
}
let save = sanitizeSave(
  (() => {
    try {
      return JSON.parse(readStore(STORE_KEY, ""));
    } catch {
      return null;
    }
  })()
);
function saveNow() {
  writeStore(STORE_KEY, JSON.stringify(save));
}
const EMPTY_REC = emptyRec();
function songRecord(song, diff) {
  const d = DIFFICULTIES[diff] ? diff : "normal";
  const block = save.songs[song.id];
  return (block && block[d]) || EMPTY_REC;
}
function anyCleared(song) {
  return DIFF_KEYS.some((d) => !!songRecord(song, d).cleared);
}
function isUnlocked(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= SONGS.length) return false;
  if (idx === 0) return true;
  return anyCleared(SONGS[idx - 1]);
}
function highestUnlockedIndex() {
  let idx = 0;
  for (let i = 0; i < SONGS.length; i++) if (isUnlocked(i)) idx = i;
  return idx;
}
function unlockedCount() {
  let n = 0;
  for (let i = 0; i < SONGS.length; i++) if (isUnlocked(i)) n++;
  return n;
}
function maxStars() {
  return SONGS.length * DIFF_KEYS.length * 3;
}
function totalStars() {
  let n = 0;
  for (const song of SONGS) for (const d of DIFF_KEYS) n += songRecord(song, d).stars;
  return n;
}
function weeklyChallenge() {
  const d = new Date();
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  const songIdx = mod(week + date.getUTCFullYear(), SONGS.length);
  const diffs = ["normal", "hard", "easy"];
  return { song: SONGS[songIdx], songIdx, difficulty: diffs[week % 3], week };
}

// 레인 키 매핑 (설정에서 변경 가능)
let keyLanes = {};
let keyLabels = ["D", "F", "J", "K"];
function codeToLabel(code) {
  if (!code) return "?";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return "N" + code.slice(6);
  const map = {
    Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
    BracketLeft: "[", BracketRight: "]", Backslash: "\\", Minus: "-", Equal: "=", Backquote: "`",
  };
  return map[code] || code.slice(0, 3);
}
function rebuildKeys() {
  keyLanes = {};
  save.settings.keys.forEach((code, lane) => {
    keyLanes[code] = lane;
  });
  keyLabels = save.settings.keys.map(codeToLabel);
}
function syncKeyHints() {
  document.querySelectorAll("[data-keyhint]").forEach((el) => {
    const lane = Number(el.dataset.keyhint);
    if (lane >= 0 && lane < 4) el.textContent = keyLabels[lane];
  });
  const titleHint = document.getElementById("title-keys-hint");
  if (titleHint) titleHint.textContent = `레인 터치·클릭 또는 키보드 ${keyLabels.join(" ")}`;
}

// ---------------------------------------------------------------------------
// Audio engine & mute & volumes
// ---------------------------------------------------------------------------
const engine = createAudioEngine();
engine.setMuted(readStore(MUTE_KEY, "0") === "1");
function applyVolumes() {
  const v = save.settings.volumes;
  engine.setVolumes({ master: v.master / 100, music: v.music / 100, sfx: v.sfx / 100 });
}
function syncMuteButton() {
  const m = engine.isMuted();
  ui.muteBtn.setAttribute("aria-pressed", String(m));
  ui.muteBtn.setAttribute("aria-label", m ? "소리 켜기" : "소리 끄기");
  ui.iconSoundOn.hidden = m;
  ui.iconSoundOff.hidden = !m;
}
function toggleMute() {
  engine.ensure();
  engine.toggleMuted();
  writeStore(MUTE_KEY, engine.isMuted() ? "1" : "0");
  syncMuteButton();
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let W = 0;
let H = 0;
let DPR = 1;
let t = 0; // 시각 효과용 시계 (일시정지 중 멈춤)
let last = performance.now();

let scene = "title"; // title | select | playing | paused | results
let modal = null; // null | "settings" | "updates" | "tutorial" | "practice" | "learn" | "custom"
let modalReturn = null;
let play = null;
let selectIndex = 0;
let selectSort = "difficulty"; // difficulty | recent
let selectCoop = false;
let resultAt = 0;
let cal = null;
let keyCaptureLane = null;
let tutorialContinue = false;
let practiceDraft = null; // { songIdx, difficulty }
let customRecState = null;
let customDraftEvents = [];
let guardPushed = false;

let backdropCanvas = null;
let backdropKey = "";
let playField = null;
let attractField = null;
let hudCache = { score: -1, acc: "", progress: -1 };
let results = { mode: "replay", nextSong: null, practice: false, custom: false, recommendOffset: null, weak: null };

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  backdropKey = "";
  computeLayout();
}

function makeField(x, y, w, h, judgeFrac) {
  const laneW = w / 4;
  const judgeY = y + h * judgeFrac;
  const r = clamp(laneW * 0.29, 17, 38);
  const keyY = judgeY + r + 19;
  return { x, y, w, h, laneW, judgeY, r, keyY };
}

function computeLayout() {
  // 플레이 필드
  const short = W > H && H < 600;
  const top = short ? 62 : 92;
  const bottom = short ? 6 : 12;
  const availH = H - top - bottom;
  const fw = clamp(Math.min(W - 16, availH * 0.78, 520), 270, 520);
  playField = makeField(Math.round((W - fw) / 2), top, Math.round(fw), availH, 0.77);

  // 타이틀·곡 선택 뒤의 장식용 필드
  const wide = W > H && W >= 700;
  if (wide) {
    const fw2 = clamp(Math.min(W * 0.34, H * 0.5), 250, 390);
    const fh2 = H * 0.86;
    attractField = makeField(Math.round(W * 0.72 - fw2 / 2), Math.round(H * 0.07), Math.round(fw2), Math.round(fh2), 0.8);
  } else {
    const areaH = H * 0.5;
    const fh2 = areaH * 0.9;
    const fw2 = clamp(Math.min(W - 44, fh2 * 0.95), 220, 360);
    attractField = makeField(Math.round((W - fw2) / 2), Math.round(H * 0.035), Math.round(fw2), Math.round(fh2), 0.8);
  }
}
function laneCenter(field, lane) {
  return field.x + (lane + 0.5) * field.laneW;
}

// ---------------------------------------------------------------------------
// Backdrop — 밤 마당, 보름달, 청사초롱 가랜드, 기와집 (한 번 그려 캐시)
// ---------------------------------------------------------------------------
function ensureBackdrop() {
  const key = `${W}x${H}`;
  if (backdropCanvas && backdropKey === key) return;
  backdropKey = key;
  if (!backdropCanvas) backdropCanvas = document.createElement("canvas");
  backdropCanvas.width = Math.round(W * DPR);
  backdropCanvas.height = Math.round(H * DPR);
  const b = backdropCanvas.getContext("2d");
  b.setTransform(DPR, 0, 0, DPR, 0, 0);
  paintBackdrop(b);
}

function paintPine(c, x, y, h) {
  const w = h * 0.42;
  c.beginPath();
  c.moveTo(x, y - h);
  c.lineTo(x + w * 0.55, y - h * 0.62);
  c.lineTo(x + w * 0.3, y - h * 0.62);
  c.lineTo(x + w * 0.78, y - h * 0.3);
  c.lineTo(x + w * 0.42, y - h * 0.3);
  c.lineTo(x + w, y);
  c.lineTo(x - w, y);
  c.lineTo(x - w * 0.42, y - h * 0.3);
  c.lineTo(x - w * 0.78, y - h * 0.3);
  c.lineTo(x - w * 0.3, y - h * 0.62);
  c.lineTo(x - w * 0.55, y - h * 0.62);
  c.closePath();
  c.fill();
}

function paintHanok(c, x, y, hs) {
  c.save();
  c.translate(x, y);
  c.scale(hs, hs);
  c.fillStyle = "rgba(9, 6, 24, 0.94)";
  c.fillRect(-68, -34, 136, 36);
  c.beginPath();
  c.moveTo(-112, -34);
  c.quadraticCurveTo(-84, -38, -64, -62);
  c.quadraticCurveTo(-22, -76, 0, -76);
  c.quadraticCurveTo(22, -76, 64, -62);
  c.quadraticCurveTo(84, -38, 112, -34);
  c.quadraticCurveTo(84, -30, 62, -30);
  c.lineTo(-62, -30);
  c.quadraticCurveTo(-84, -30, -112, -34);
  c.closePath();
  c.fill();
  c.fillStyle = "rgba(255, 190, 92, 0.82)";
  rrect(c, -44, -25, 21, 18, 3);
  c.fill();
  rrect(c, 23, -25, 21, 18, 3);
  c.fill();
  c.restore();
}

function paintGarland(c) {
  const x0 = -20;
  const x1 = W + 20;
  const y0 = H * 0.07;
  const cy = H * 0.215;
  c.strokeStyle = "rgba(217, 179, 108, 0.8)";
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(W / 2, cy, x1, y0);
  c.stroke();
  const colors = [
    ["#ff6b5e", "#ffd0c9", "#9e2b23"],
    ["#4f8dff", "#cfe0ff", "#1e469e"],
  ];
  for (let i = 0; i < 9; i++) {
    const k = 0.06 + (i / 8) * 0.88;
    const px = x0 + (x1 - x0) * k;
    const py = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * cy + k * k * y0;
    const col = colors[i % 2];
    const g = c.createRadialGradient(px, py + 20, 2, px, py + 20, 44);
    g.addColorStop(0, i % 2 ? "rgba(110, 160, 255, 0.22)" : "rgba(255, 120, 100, 0.22)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py + 20, 44, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(217, 179, 108, 0.7)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px, py + 6);
    c.stroke();
    c.fillStyle = "#e7b85a";
    rrect(c, px - 13, py + 4, 26, 5, 2);
    c.fill();
    rrect(c, px - 12, py + 38, 24, 5, 2);
    c.fill();
    const bg = c.createLinearGradient(px - 12, 0, px + 12, 0);
    bg.addColorStop(0, col[2]);
    bg.addColorStop(0.5, col[0]);
    bg.addColorStop(1, col[1]);
    c.fillStyle = bg;
    rrect(c, px - 11, py + 8, 22, 31, 8);
    c.fill();
    c.strokeStyle = "rgba(255, 255, 255, 0.35)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(px, py + 10);
    c.lineTo(px, py + 37);
    c.stroke();
    c.strokeStyle = "#e7b85a";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(px, py + 43);
    c.lineTo(px, py + 50);
    c.stroke();
    c.fillStyle = col[0];
    rrect(c, px - 3.5, py + 50, 7, 12, 3);
    c.fill();
  }
}

function paintBackdrop(c) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#120e2e");
  sky.addColorStop(0.45, "#1c1447");
  sky.addColorStop(0.78, "#2e1f5a");
  sky.addColorStop(1, "#452868");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  // 보름달
  const mr = clamp(Math.min(W, H) * 0.112, 40, 96);
  const mx = W * (W > H ? 0.85 : 0.79);
  const my = H * (W > H ? 0.17 : 0.11);
  const halo = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
  halo.addColorStop(0, "rgba(255, 232, 168, 0.3)");
  halo.addColorStop(0.4, "rgba(255, 226, 160, 0.1)");
  halo.addColorStop(1, "rgba(255, 226, 160, 0)");
  c.fillStyle = halo;
  c.beginPath();
  c.arc(mx, my, mr * 3.2, 0, Math.PI * 2);
  c.fill();
  const mg = c.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
  mg.addColorStop(0, "#fffdf2");
  mg.addColorStop(0.7, "#ffeec4");
  mg.addColorStop(1, "#f3d38e");
  c.fillStyle = mg;
  c.beginPath();
  c.arc(mx, my, mr, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(208, 160, 88, 0.26)";
  for (const [dx, dy, k] of [
    [-0.32, -0.18, 0.2],
    [0.28, 0.22, 0.26],
    [0.14, -0.42, 0.11],
    [-0.18, 0.4, 0.1],
    [0.48, -0.14, 0.08],
  ]) {
    c.beginPath();
    c.arc(mx + dx * mr, my + dy * mr, k * mr, 0, Math.PI * 2);
    c.fill();
  }

  // 별
  const srng = mulberry32(20261219);
  for (let i = 0; i < 120; i++) {
    const x = srng() * W;
    const y = srng() * H * 0.68;
    const r = 0.4 + srng() * 1.25;
    const a = 0.22 + srng() * 0.55;
    c.fillStyle = `rgba(255, 244, 220, ${a.toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  // 먼 산
  c.fillStyle = "#191241";
  c.beginPath();
  c.moveTo(0, H * 0.76);
  c.quadraticCurveTo(W * 0.2, H * 0.64, W * 0.42, H * 0.74);
  c.quadraticCurveTo(W * 0.62, H * 0.82, W * 0.8, H * 0.7);
  c.quadraticCurveTo(W * 0.92, H * 0.65, W, H * 0.72);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();
  // 가까운 산
  c.fillStyle = "#120d33";
  c.beginPath();
  c.moveTo(0, H * 0.85);
  c.quadraticCurveTo(W * 0.25, H * 0.77, W * 0.5, H * 0.85);
  c.quadraticCurveTo(W * 0.75, H * 0.92, W, H * 0.82);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();
  // 소나무
  c.fillStyle = "#0c0926";
  const prng = mulberry32(77);
  for (let i = 0; i < 8; i++) {
    paintPine(c, W * (0.03 + prng() * 0.94), H * (0.9 + prng() * 0.07), 22 + prng() * 30);
  }
  // 기와집
  paintHanok(c, W * 0.1, H * 0.91, clamp(Math.min(W, H) / 800, 0.68, 1.08));
  // 청사초롱 가랜드
  paintGarland(c);
  // 비네트
  const vg = c.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.8);
  vg.addColorStop(0, "rgba(8, 5, 22, 0)");
  vg.addColorStop(1, "rgba(8, 5, 22, 0.52)");
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
}

const TWINKLES = (() => {
  const rng = mulberry32(555);
  const arr = [];
  for (let i = 0; i < 20; i++) arr.push({ x: rng(), y: rng() * 0.62, r: 0.8 + rng() * 1.2, sp: 1.2 + rng() * 2.4, ph: rng() * 6.28 });
  return arr;
})();
const FIREFLIES = (() => {
  const rng = mulberry32(909);
  const arr = [];
  for (let i = 0; i < 12; i++) {
    arr.push({
      x: 0.05 + rng() * 0.9,
      y: 0.45 + rng() * 0.5,
      ax: 0.012 + rng() * 0.03,
      ay: 0.015 + rng() * 0.035,
      sx: 0.25 + rng() * 0.5,
      sy: 0.3 + rng() * 0.5,
      tw: 1.4 + rng() * 2.2,
      ph: rng() * 6.28,
    });
  }
  return arr;
})();

function drawSkyDynamic() {
  if (save.settings.reduceFx || prefersReducedMotion) return;
  for (const s of TWINKLES) {
    const a = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
    ctx.fillStyle = `rgba(255, 246, 214, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of FIREFLIES) {
    const x = (f.x + Math.sin(t * f.sx + f.ph) * f.ax) * W;
    const y = (f.y + Math.cos(t * f.sy + f.ph * 1.7) * f.ay) * H;
    const a = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * f.tw + f.ph));
    ctx.fillStyle = `rgba(255, 214, 120, ${(a * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 232, 150, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Canvas 그리기 — 악기, 노트, 레인, 콤보·판정
// ---------------------------------------------------------------------------
function drawInstrument(c, lane, cx, cy, r, o = {}) {
  const simple = !!o.simple;
  c.save();
  c.translate(cx, cy);
  if (o.glow && !o.simple) {
    const L = LANE_COLORS[lane];
    const gg = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.7);
    gg.addColorStop(0, `rgba(${L.rgb}, ${(0.45 * o.glow).toFixed(3)})`);
    gg.addColorStop(1, `rgba(${L.rgb}, 0)`);
    c.fillStyle = gg;
    c.beginPath();
    c.arc(0, 0, r * 1.7, 0, Math.PI * 2);
    c.fill();
  }

  if (lane === 2) {
    // 장구: 허리가 잘록한 붉은 북 + 양쪽 북면
    const bw = r * 0.9;
    const hh = r * 0.6;
    const waist = r * 0.262;
    const body = c.createLinearGradient(0, -hh, 0, hh);
    body.addColorStop(0, "#ffb0a2");
    body.addColorStop(0.5, "#f07f6f");
    body.addColorStop(1, "#b94a3e");
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-bw, -hh * 0.82);
    c.quadraticCurveTo(-waist * 1.3, -hh * 0.4, -waist, -hh * 0.34);
    c.lineTo(waist, -hh * 0.34);
    c.quadraticCurveTo(waist * 1.3, -hh * 0.4, bw, -hh * 0.82);
    c.lineTo(bw, hh * 0.82);
    c.quadraticCurveTo(waist * 1.3, hh * 0.4, waist, hh * 0.34);
    c.lineTo(-waist, hh * 0.34);
    c.quadraticCurveTo(-waist * 1.3, hh * 0.4, -bw, hh * 0.82);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(110, 36, 28, 0.5)";
    c.lineWidth = Math.max(1.2, r * 0.06);
    c.stroke();
    for (const sx of [-1, 1]) {
      c.fillStyle = "#fff1d8";
      c.beginPath();
      c.ellipse(sx * bw, 0, r * 0.17, hh * 0.98, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(122, 78, 24, 0.55)";
      c.lineWidth = Math.max(1.1, r * 0.055);
      c.stroke();
    }
    c.fillStyle = "#ffd166";
    c.fillRect(-waist * 0.75, -hh * 0.34, waist * 1.5, hh * 0.68);
  } else if (lane === 3) {
    // 북: 통통한 초록빛 북 + 위쪽 가죽 + 북채
    const rx = r * 0.74;
    const ry = r * 0.62;
    const body = c.createLinearGradient(0, -ry, 0, ry);
    body.addColorStop(0, "#b9f5e2");
    body.addColorStop(0.5, "#63d3b1");
    body.addColorStop(1, "#2a8a70");
    c.fillStyle = body;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(18, 86, 66, 0.5)";
    c.lineWidth = Math.max(1.2, r * 0.065);
    c.stroke();
    c.fillStyle = "#fff3da";
    c.beginPath();
    c.ellipse(0, -ry * 0.52, rx * 0.88, ry * 0.34, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(122, 78, 24, 0.5)";
    c.lineWidth = Math.max(1.1, r * 0.055);
    c.stroke();
    c.fillStyle = "rgba(226, 87, 76, 0.82)";
    for (const dx of [-0.62, -0.3, 0, 0.3, 0.62]) {
      c.beginPath();
      c.arc(dx * rx, -ry * 0.2 + Math.abs(dx) * ry * 0.24, r * 0.055, 0, Math.PI * 2);
      c.fill();
    }
    if (!simple) {
      c.strokeStyle = "#8a5a2b";
      c.lineWidth = Math.max(2, r * 0.11);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(r * 0.35, -r * 0.42);
      c.lineTo(r * 1.02, -r * 0.98);
      c.stroke();
      c.fillStyle = "#ffe6a0";
      c.beginPath();
      c.arc(r * 1.04, -r * 1.0, r * 0.14, 0, Math.PI * 2);
      c.fill();
    }
  } else if (lane === 0) {
    // 꽹과리: 동그란 놋쇠 접시 + 채 + 고리
    const dr = r * 0.74;
    const g = c.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.08, 0, 0, dr * 1.1);
    g.addColorStop(0, "#fff3c4");
    g.addColorStop(0.55, "#ffd166");
    g.addColorStop(1, "#c48a1c");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, dr, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(122, 78, 8, 0.55)";
    c.lineWidth = Math.max(1.2, r * 0.07);
    c.stroke();
    c.strokeStyle = "rgba(255, 248, 214, 0.65)";
    c.lineWidth = Math.max(1, r * 0.04);
    c.beginPath();
    c.arc(0, 0, dr * 0.52, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#fff0b8";
    c.beginPath();
    c.arc(0, 0, dr * 0.16, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#b3771a";
    c.lineWidth = Math.max(1.6, r * 0.09);
    c.lineCap = "round";
    c.beginPath();
    c.arc(0, -dr - r * 0.03, r * 0.16, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    if (!simple) {
      c.strokeStyle = "#8a5a2b";
      c.lineWidth = Math.max(2, r * 0.12);
      c.beginPath();
      c.moveTo(r * 0.46, -r * 0.66);
      c.lineTo(r * 0.98, -r * 0.98);
      c.stroke();
      c.fillStyle = "#ffe6a0";
      c.beginPath();
      c.arc(r * 0.98, -r * 0.98, r * 0.12, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#e2574c";
      c.lineWidth = Math.max(1.6, r * 0.08);
      c.beginPath();
      c.moveTo(-r * 0.2, dr + r * 0.02);
      c.lineTo(-r * 0.3, dr + r * 0.3);
      c.stroke();
      c.beginPath();
      c.moveTo(r * 0.15, dr + r * 0.02);
      c.lineTo(r * 0.24, dr + r * 0.28);
      c.stroke();
    }
  } else {
    // 징: 달빛 청은빛 큰 접시 + 매다는 끈
    const dr = r * 0.84;
    const g = c.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.08, 0, 0, dr * 1.05);
    g.addColorStop(0, "#f0f5ff");
    g.addColorStop(0.5, "#a9c1ff");
    g.addColorStop(1, "#5a76c2");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, dr, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(45, 62, 122, 0.55)";
    c.lineWidth = Math.max(1.2, r * 0.065);
    c.stroke();
    c.strokeStyle = "rgba(255, 255, 255, 0.5)";
    c.lineWidth = Math.max(1, r * 0.035);
    c.beginPath();
    c.arc(0, 0, dr * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#dfe9ff";
    c.beginPath();
    c.arc(0, 0, dr * 0.2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(45, 62, 122, 0.4)";
    c.lineWidth = Math.max(1, r * 0.04);
    c.beginPath();
    c.arc(0, 0, dr * 0.2, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = "#d9b36c";
    c.lineWidth = Math.max(1.6, r * 0.09);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-r * 0.3, -r * 1.0);
    c.lineTo(0, -dr + r * 0.05);
    c.lineTo(r * 0.3, -r * 1.0);
    c.stroke();
    if (!simple) {
      c.fillStyle = "#e2574c";
      c.beginPath();
      c.arc(0, -dr + r * 0.02, r * 0.1, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function drawNotePill(lane, cx, cy, w, h, alpha = 1) {
  const L = LANE_COLORS[lane];
  ctx.save();
  ctx.globalAlpha *= alpha;
  const rad = Math.min(h / 2, 14);
  rrect(ctx, cx - w / 2, cy - h / 2, w, h, rad);
  const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  g.addColorStop(0, L.light);
  g.addColorStop(0.45, L.hex);
  g.addColorStop(1, L.dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
  ctx.lineWidth = 1.7;
  ctx.stroke();
  const sym = save.settings.noteSymbols;
  drawInstrument(ctx, lane, sym ? cx - w * 0.13 : cx, cy + 0.5, h * 0.3, { simple: true });
  if (sym) {
    ctx.fillStyle = "rgba(20, 14, 40, 0.8)";
    ctx.font = `900 ${Math.round(h * 0.44)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(LANE_SYMBOLS[lane], cx + w * 0.25, cy + 0.5);
  }
  ctx.restore();
}

function drawHoldCap(lane, cx, cy, w, h, alpha = 0.95) {
  const L = LANE_COLORS[lane];
  ctx.save();
  ctx.globalAlpha *= alpha;
  rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  g.addColorStop(0, L.light);
  g.addColorStop(1, L.hex);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawHoldRibbon(lane, cx, yTop, yBottom, bw, alpha, holding) {
  if (yBottom - yTop < 2) return;
  const L = LANE_COLORS[lane];
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, `rgba(${L.rgb}, ${holding ? 0.74 : 0.44})`);
  g.addColorStop(1, `rgba(${L.rgb}, ${holding ? 0.62 : 0.28})`);
  rrect(ctx, cx - bw / 2, yTop, bw, yBottom - yTop, Math.min(bw / 2, 12));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 255, 255, ${holding ? 0.82 : 0.45})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 255, 255, ${holding ? 0.52 : 0.24})`;
  rrect(ctx, cx - bw * 0.11, yTop + 6, bw * 0.22, Math.max(0, yBottom - yTop - 12), bw * 0.11);
  ctx.fill();
  ctx.restore();
}

function drawLaneTracks(field) {
  const { x, y, w, judgeY, r } = field;
  const bottom = judgeY + r + 10;
  rrect(ctx, x, y, w, bottom - y, 22);
  ctx.fillStyle = "rgba(11, 8, 32, 0.62)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 레인별 색 기둥
  for (let lane = 0; lane < 4; lane++) {
    const L = LANE_COLORS[lane];
    const lx = x + lane * field.laneW;
    const g = ctx.createLinearGradient(0, y, 0, judgeY);
    g.addColorStop(0, `rgba(${L.rgb}, 0.2)`);
    g.addColorStop(0.55, `rgba(${L.rgb}, 0.06)`);
    g.addColorStop(1, `rgba(${L.rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(lx + 4, y + 5, field.laneW - 8, judgeY - y - 8);
    if (lane > 0) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, y + 12);
      ctx.lineTo(lx, judgeY - 6);
      ctx.stroke();
    }
    // 맨 위 레인 색 표시
    rrect(ctx, lx + field.laneW * 0.24, y + 7, field.laneW * 0.54, 4.5, 2.2);
    ctx.fillStyle = `rgba(${L.rgb}, ${lane === 0 ? 0.85 : 0.75})`;
    ctx.fill();
  }
}

function drawReceptor(field, lane, cx, flash, ring, held, showKey, keyLabel, pressed) {
  const L = LANE_COLORS[lane];
  const r = field.r;
  ctx.save();
  ctx.fillStyle = "rgba(8, 6, 26, 0.82)";
  ctx.beginPath();
  ctx.arc(cx, field.judgeY, r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(${L.rgb}, ${(0.5 + 0.5 * Math.min(1, flash)).toFixed(3)})`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, field.judgeY, r + 8, 0, Math.PI * 2);
  ctx.stroke();
  if (ring < 0.34) {
    const k = ring / 0.34;
    ctx.strokeStyle = `rgba(${L.rgb}, ${((1 - k) * 0.85).toFixed(3)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, field.judgeY, r + 8 + k * 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (held) {
    ctx.strokeStyle = `rgba(${L.rgb}, ${(0.55 + 0.3 * Math.sin(t * 30)).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, field.judgeY, r + 13 + 2.5 * Math.sin(t * 26), 0, Math.PI * 2);
    ctx.stroke();
  }
  const sc = 1 + 0.15 * Math.min(1, flash) + (held ? 0.045 * Math.sin(t * 38) : 0);
  drawInstrument(ctx, lane, cx, field.judgeY, r * sc, { glow: Math.max(Math.min(1, flash), held ? 0.75 : 0) });
  if (save.settings.noteSymbols && showKey) {
    const bx = cx + r * 0.9;
    const by = field.judgeY - r * 0.92;
    const br = Math.max(8, r * 0.36);
    ctx.fillStyle = "rgba(10, 8, 28, 0.88)";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = L.hex;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#fff4df";
    ctx.font = `900 ${Math.round(br * 1.15)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(LANE_SYMBOLS[lane], bx, by + 0.5);
  }
  if (showKey) {
    const kw = 28;
    const kh = 23;
    rrect(ctx, cx - kw / 2, field.keyY - kh / 2, kw, kh, 7);
    ctx.fillStyle = pressed ? L.hex : "rgba(10, 8, 28, 0.82)";
    ctx.fill();
    ctx.strokeStyle = pressed ? "rgba(255, 255, 255, 0.78)" : `rgba(${L.rgb}, 0.5)`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = pressed ? "#241530" : "#fff4df";
    ctx.font = `800 12.5px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(keyLabel, cx, field.keyY + 0.5);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 타이틀·곡 선택 뒤의 장식용 자동 연주
// ---------------------------------------------------------------------------
const ATTRACT = {
  beat: 0.56,
  loop: 4 * 0.56,
  approach: 1.25,
  hits: [
    [0, 0], [0.5, 2], [1, 1], [1.5, 3],
    [2, 2], [2.5, 0], [3, 3], [3.5, 1],
  ],
};

function drawAttract() {
  const f = attractField;
  if (!f) return;
  drawLaneTracks(f);
  const cyc = mod(t, ATTRACT.loop);
  const fallDist = f.judgeY - f.y;
  const pillW = f.laneW * 0.8;
  const pillH = clamp(f.laneW * 0.36, 24, 36);
  const flash = [0, 0, 0, 0];
  ctx.save();
  rrect(ctx, f.x - 6, f.y - 8, f.w + 12, f.judgeY - f.y + 14, 18);
  ctx.clip();
  for (const [beat, lane] of ATTRACT.hits) {
    const hitT = beat * ATTRACT.beat;
    const since = mod(cyc - hitT, ATTRACT.loop);
    const delta = mod(hitT - cyc, ATTRACT.loop);
    flash[lane] = Math.max(flash[lane], Math.max(0, 1 - since / 0.3));
    if (delta <= ATTRACT.approach) {
      const y = f.judgeY - (delta / ATTRACT.approach) * fallDist;
      const alpha = clamp((y - (f.y - 8)) / 26, 0, 1);
      if (alpha > 0.03) drawNotePill(lane, laneCenter(f, lane), y, pillW, pillH, alpha);
    }
  }
  ctx.restore();
  for (let lane = 0; lane < 4; lane++) {
    const fl = flash[lane];
    const ring = fl > 0 ? 0.34 - fl * 0.34 : 9;
    drawReceptor(f, lane, laneCenter(f, lane), fl, ring, false, false, "", false);
  }
}

function drawCountIn() {
  const P = play;
  if (!P) return;
  const heardNow = engine.heardTime();
  const f = playField;
  const cx = f.x + f.w / 2;
  const cy = f.y + (f.judgeY - f.y) * 0.44;
  let big = "";
  let sub = "";
  let pop = 1;
  if (heardNow < P.countStart - 0.0001) {
    big = "준비!";
    sub = "잠시 후 장단이 시작돼요";
    pop = 1;
  } else if (heardNow < P.t0) {
    const remain = Math.ceil((P.t0 - heardNow) / P.beat - 0.0001);
    const frac = mod((heardNow - P.countStart) / P.beat, 1);
    big = String(clamp(remain, 1, 4));
    sub = "박자에 맞춰 두드려요";
    pop = 1 + 0.25 * Math.max(0, 1 - frac * 2.2);
  }
  if (!big) return;
  const boxW = Math.min(f.w - 24, 252);
  ctx.save();
  ctx.fillStyle = "rgba(14, 10, 36, 0.78)";
  rrect(ctx, cx - boxW / 2, cy - 62, boxW, 124, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 222, 140, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(56 * pop)}px ${FONT}`;
  ctx.lineJoin = "round";
  ctx.lineWidth = 9;
  ctx.strokeStyle = "rgba(16, 10, 36, 0.85)";
  ctx.strokeText(big, cx, cy - 8);
  ctx.fillStyle = "#ffe08a";
  ctx.fillText(big, cx, cy - 8);
  ctx.font = `800 13px ${FONT}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(16, 10, 36, 0.75)";
  ctx.strokeText(sub, cx, cy + 40);
  ctx.fillStyle = "#f4e6cc";
  ctx.fillText(sub, cx, cy + 40);
  ctx.restore();
}

function drawComboAndJudge() {
  const P = play;
  if (!P) return;
  const f = playField;
  const cx = f.x + f.w / 2;
  if (P.combo >= 2) {
    const baseSize = clamp(f.laneW * 0.95, 34, 58);
    const pop = 1 + P.comboPop * 0.22;
    const y = f.y + (f.judgeY - f.y) * 0.3;
    const col = P.combo >= 20 ? "#ffe08a" : "#fff4df";
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // 상모 리본: 칭호 색으로, 콤보가 오를수록 빠르고 넓게 원을 그리며 돈다 (연출 줄이기면 생략)
    if (!save.settings.reduceFx) {
      const tier = titleFor(totalStars());
      const spinT = prefersReducedMotion ? 0.4 : 1;
      ctx.save();
      ctx.translate(cx, y);
      ctx.rotate(t * spinT * (2.6 + Math.min(P.combo, 40) * 0.2));
      const rr = baseSize * 1.16;
      ctx.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        const rad = rr + k * baseSize * 0.22;
        const a0 = k * Math.PI + 0.25;
        const a1 = a0 + Math.PI * 0.82;
        ctx.globalAlpha = k === 0 ? 0.66 : 0.58;
        ctx.strokeStyle = tier.ribbon[k];
        ctx.lineWidth = baseSize * 0.1;
        ctx.beginPath();
        ctx.arc(0, 0, rad, a0, a1);
        ctx.stroke();
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = tier.ribbon[k];
        ctx.beginPath();
        ctx.arc(Math.cos(a1) * rad, Math.sin(a1) * rad, baseSize * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.font = `900 ${Math.round(baseSize * pop)}px ${FONT}`;
    ctx.lineJoin = "round";
    ctx.lineWidth = baseSize * 0.18;
    ctx.strokeStyle = "rgba(16, 10, 36, 0.72)";
    ctx.strokeText(String(P.combo), cx, y);
    ctx.fillStyle = col;
    ctx.fillText(String(P.combo), cx, y);
    ctx.font = `800 ${Math.max(11, Math.round(baseSize * 0.24))}px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(16, 10, 36, 0.7)";
    ctx.strokeText("C O M B O", cx, y + baseSize * 0.62);
    ctx.fillStyle = col;
    ctx.fillText("C O M B O", cx, y + baseSize * 0.62);
    ctx.restore();
  }
  const j = P.judge;
  if (j && j.age < 0.48) {
    const info = JUDGE_INFO[j.key];
    const k = j.age / 0.48;
    const alpha = clamp((1 - k) / 0.32, 0, 1) * clamp(k / 0.06, 0.5, 1);
    const scale = 1 + 0.2 * Math.max(0, 1 - k * 6);
    const y = f.judgeY - f.r - 52 - k * 12;
    const size = clamp(f.laneW * 0.42, 22, 30);
    const colors = { perfect: "#ffe08a", great: "#8fe3c4", good: "#c3cdf0", miss: "#ff8a8a" };
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, y);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${Math.round(size)}px ${FONT}`;
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.3;
    ctx.strokeStyle = "rgba(16, 10, 36, 0.78)";
    ctx.strokeText(info.label, 0, 0);
    ctx.fillStyle = colors[j.key] || "#fff4df";
    ctx.fillText(info.label, 0, 0);
    ctx.restore();
  }
}

function drawPlayScene() {
  const P = play;
  const f = playField;
  if (!P || !f) return;
  const live = scene === "playing" || scene === "paused";
  drawLaneTracks(f);
  if (P.coop && live) {
    ctx.save();
    ctx.font = `800 11px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 244, 223, 0.62)";
    ctx.fillText("왼손 · 꽹과리·징", f.x + f.w * 0.25, f.y + 27);
    ctx.fillText("오른손 · 장구·북", f.x + f.w * 0.75, f.y + 27);
    ctx.restore();
  }
  const now = P.now;
  const approach = P.approach;
  const fallDist = f.judgeY - f.y;
  const pillW = f.laneW * 0.8;
  const pillH = clamp(f.laneW * 0.36, 26, 36);
  const ribbonW = f.laneW * 0.42;
  const yFor = (tm) => f.judgeY - ((tm - now) / approach) * fallDist;

  // 노트 (레인 위쪽으로 흘러 들어오도록 클립)
  ctx.save();
  rrect(ctx, f.x - 6, f.y - 8, f.w + 12, f.judgeY - f.y + 14, 18);
  ctx.clip();
  if (live) {
    for (const n of P.notes) {
      if (n.state === "done") continue;
      const cx = laneCenter(f, n.lane);
      if (n.state === "holding") {
        const tailRaw = yFor(n.tail);
        const tailY = Math.max(f.y - 46, tailRaw);
        const top = Math.min(f.judgeY, tailY);
        drawHoldRibbon(n.lane, cx, top, f.judgeY, ribbonW, 1, true);
        if (tailRaw > f.y - 26 && tailRaw < f.judgeY + 12) drawHoldCap(n.lane, cx, tailRaw, pillW * 0.68, pillH * 0.56);
        continue;
      }
      if (n.time - now > approach) continue;
      const headY = yFor(n.time);
      if (n.type === "hold") {
        const tailRaw = yFor(n.tail);
        const top = Math.max(f.y - 46, tailRaw);
        drawHoldRibbon(n.lane, cx, top, headY, ribbonW, 1, false);
        if (tailRaw > f.y - 26 && tailRaw < headY) drawHoldCap(n.lane, cx, tailRaw, pillW * 0.68, pillH * 0.56);
      }
      if (headY > f.y - 46 && headY < f.judgeY + 30) drawNotePill(n.lane, cx, headY, pillW, pillH, 1);
    }
  }
  ctx.restore();

  // 판정선
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f.x + 6, f.judgeY);
  ctx.lineTo(f.x + f.w - 6, f.judgeY);
  ctx.stroke();

  // 리셉터(악기 패드)
  for (let lane = 0; lane < 4; lane++) {
    const flash = P.flash[lane];
    let held = false;
    if (live) for (const n of P.notes) if (n.state === "holding" && n.lane === lane) { held = true; break; }
    const pressed = flash > 0.3 || held;
    drawReceptor(f, lane, laneCenter(f, lane), flash, P.ring[lane], held, !isCoarse, keyLabels[lane], pressed);
  }

  if (!live) return;
  drawComboAndJudge();
  if (now < 0) drawCountIn();
}

// ---------------------------------------------------------------------------
// Scene / overlay
// ---------------------------------------------------------------------------
function syncOverlays() {
  document.body.dataset.scene = scene;
  ui.titleScreen.hidden = !(scene === "title" && !modal);
  ui.selectScreen.hidden = scene !== "select";
  ui.pauseScreen.hidden = scene !== "paused";
  ui.resultsScreen.hidden = scene !== "results";
  ui.settingsScreen.hidden = modal !== "settings";
  ui.updatesScreen.hidden = modal !== "updates";
  ui.tutorialScreen.hidden = modal !== "tutorial";
  ui.practiceScreen.hidden = modal !== "practice";
  ui.learnScreen.hidden = modal !== "learn";
  ui.customScreen.hidden = modal !== "custom";
  ui.hud.setAttribute("aria-hidden", scene === "playing" || scene === "paused" ? "false" : "true");
}

function focusLater(el, check) {
  setTimeout(() => {
    if (check && !check()) return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  }, 40);
}
function isSecondaryFocused(primaryBtn) {
  const el = document.activeElement;
  return !!el && el.tagName === "BUTTON" && el !== primaryBtn;
}
function blurActive() {
  const el = document.activeElement;
  if (el && el.tagName === "BUTTON" && typeof el.blur === "function") el.blur();
}

function updateTitleProgress() {
  let best = null;
  for (const song of SONGS) {
    for (const d of DIFF_KEYS) {
      const r = songRecord(song, d);
      if (r.cleared && (!best || r.accuracy > best.accuracy)) best = { rank: r.rank, accuracy: r.accuracy };
    }
  }
  ui.titleBest.textContent = best ? `${best.rank} · ${formatAccuracy(best.accuracy)}` : "아직 기록이 없어요";
  const stars = totalStars();
  ui.titleCollected.textContent = `해금한 곡 ${unlockedCount()}/${SONGS.length} · 별 ${stars}/${maxStars()}`;
  const tier = titleFor(stars);
  ui.titleRankTitle.textContent = tier.name;
  ui.titleRankTitle.title = `별을 모으면 칭호와 상모 리본 색이 바뀌어요 (현재 별 ${stars}/${maxStars()})`;
}

// ---------------------------------------------------------------------------
// 곡 선택
// ---------------------------------------------------------------------------
function sortedSongIndices() {
  const arr = SONGS.map((s, i) => i);
  if (selectSort === "recent") {
    const rec = save.recent || {};
    arr.sort((a, b) => (rec[SONGS[b].id] || 0) - (rec[SONGS[a].id] || 0) || a - b);
  } else {
    arr.sort((a, b) => SONGS[a].difficulty - SONGS[b].difficulty || a - b);
  }
  return arr;
}

function renderSelect() {
  const diff = save.settings.uiDifficulty;
  const diffLabel = DIFFICULTIES[diff].label;
  ui.diffBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.diff === diff)));
  ui.sortBtn.textContent = selectSort === "recent" ? "최근순" : "난도순";
  ui.sortBtn.setAttribute("aria-label", `곡 정렬 바꾸기 (현재 ${selectSort === "recent" ? "최근순" : "난도순"})`);
  const w = weeklyChallenge();
  ui.weeklyChip.textContent = `이번 주 챌린지 · 「${w.song.title}」 ${DIFFICULTIES[w.difficulty].label}`;
  ui.coopBtn.setAttribute("aria-pressed", String(selectCoop));
  ui.selectList.innerHTML = "";
  ui.selectList.setAttribute("role", "listbox");
  for (const idx of sortedSongIndices()) {
    const song = SONGS[idx];
    const unlocked = isUnlocked(idx);
    const rec = songRecord(song, diff);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-card" + (idx === selectIndex ? " selected" : "") + (unlocked ? "" : " locked");
    btn.dataset.idx = String(idx);
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(idx === selectIndex));
    if (!unlocked) btn.disabled = true;
    const len = formatTime(songLengthSec(song));
    const starsHtml = [0, 1, 2].map((k) => `<span class="${k < rec.stars ? "on" : ""}">★</span>`).join("");
    let rankHtml;
    let bestHtml;
    if (!unlocked) {
      rankHtml = `<span class="song-rank rank-lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg></span>`;
      bestHtml = `<span class="song-best">이전 곡 클리어 후</span>`;
    } else {
      rankHtml = `<span class="song-rank ${rec.cleared ? "rank-" + rec.rank : "rank-none"}" aria-hidden="true">${rec.cleared ? rec.rank : "–"}</span>`;
      bestHtml = rec.cleared
        ? `<span class="song-best${["SSS", "SS", "S", "A"].includes(rec.rank) ? " gold" : ""}">최고 ${formatAccuracy(rec.accuracy)}</span>`
        : `<span class="song-best">아직 클리어 전</span>`;
    }
    const stateText = unlocked
      ? rec.cleared
        ? `${diffLabel} 난이도 최고 랭크 ${rec.rank}, 정확도 ${formatAccuracy(rec.accuracy)}, 별 ${rec.stars}개`
        : `${diffLabel} 난이도, 아직 클리어 전`
      : "잠김. 이전 곡을 클리어하면 열려요";
    btn.setAttribute("aria-label", `${song.title}, 곡 난도 ${song.difficultyLabel}, ${song.bpm} BPM, ${stateText}`);
    const shortJangdan = song.jangdan.replace("에서 영감", "");
    btn.innerHTML = `${rankHtml}
      <span class="song-main">
        <span class="song-title">${song.title}</span>
        <span class="song-meta">${shortJangdan} · ${song.bpm} BPM · ${len} · ${diffLabel} 난이도</span>
      </span>
      <span class="song-side">
        <span class="song-stars" aria-hidden="true">${starsHtml}</span>
        ${bestHtml}
      </span>`;
    ui.selectList.append(btn);
  }
  updateSelectStart();
  updateSelectDetail();
  syncSelectButtons();
}

function updateSelectStart() {
  const song = SONGS[selectIndex];
  const diffLabel = DIFFICULTIES[save.settings.uiDifficulty].label;
  const label = selectCoop ? `「${song.title}」 2인 협동 공연 시작` : `「${song.title}」 ${diffLabel} 난이도 공연 시작`;
  ui.selectStartLabel.textContent = label;
  ui.selectStartBtn.setAttribute("aria-label", label);
}

function updateSelectDetail() {
  const song = SONGS[selectIndex];
  const diff = save.settings.uiDifficulty;
  const diffLabel = DIFFICULTIES[diff].label;
  const unlocked = isUnlocked(selectIndex);
  const rec = songRecord(song, diff);
  let html = "";
  if (!unlocked) {
    html = `<b>잠김</b> — 이전 곡을 아무 난이도로든 C 랭크(정확도 72%) 이상으로 클리어하면 열려요.`;
  } else if (rec.cleared) {
    html = `<b>${diffLabel}</b> 난이도 · 최고 랭크 <b>${rec.rank}</b> · 정확도 <b>${formatAccuracy(rec.accuracy)}</b> · 최고 콤보 <b>×${rec.maxCombo}</b> · 도전 <b>${rec.plays}회</b>${rec.fullCombo ? " · 풀콤보 달성!" : ""}`;
  } else {
    html = `<b>${diffLabel}</b> 난이도 · 아직 클리어 전이에요. C 랭크(정확도 72%) 이상이면 다음 곡이 열려요. · 도전 ${rec.plays}회`;
  }
  if (selectCoop) html += ` · <b>2인 협동</b>: 왼손(${keyLabels[0]}·${keyLabels[1]})은 꽹과리·징, 오른손(${keyLabels[2]}·${keyLabels[3]})은 장구·북!`;
  ui.selectDetail.innerHTML = html;
}

function syncSelectButtons() {
  const info = engine.previewInfo();
  const song = SONGS[selectIndex];
  const on = engine.isPreviewing() && info.id === (song && song.id);
  ui.previewBtn.textContent = on ? "미리듣기 끄기" : "미리듣기";
  ui.previewBtn.setAttribute("aria-pressed", String(on));
}

function selectSong(idx) {
  if (idx < 0 || idx >= SONGS.length || !isUnlocked(idx) || idx === selectIndex) return;
  selectIndex = idx;
  [...ui.selectList.children].forEach((el) => {
    const i = Number(el.dataset.idx);
    el.classList.toggle("selected", i === selectIndex);
    el.setAttribute("aria-selected", String(i === selectIndex));
  });
  if (engine.isPreviewing()) {
    // 미리듣기 중에 곡을 바꾸면 새 곡 미리듣기로 이어서
    const song = SONGS[selectIndex];
    engine.startPreview(song, {
      startBar: Math.min(2, song.bars - 1),
      bars: 4,
      onEnd: () => {
        if (scene === "select" && !modal) engine.startMenu();
        syncSelectButtons();
      },
    });
  }
  updateSelectStart();
  updateSelectDetail();
  syncSelectButtons();
  ui.live.textContent = `${SONGS[idx].title} 선택됨. ${DIFFICULTIES[save.settings.uiDifficulty].label} 난이도. Enter나 공연 시작 버튼으로 시작하세요.`;
}

function moveSelection(dir) {
  // 화면에 보이는 정렬 순서를 따라 다음 열린 곡으로 이동
  const order = sortedSongIndices().filter((i) => isUnlocked(i));
  const pos = order.indexOf(selectIndex);
  if (pos < 0) return;
  selectSong(order[mod(pos + dir, order.length)]);
}

function stopSelectPreview(restartMenu = true) {
  if (engine.isPreviewing()) engine.stopPreview();
  if (restartMenu && scene === "select" && !modal) engine.startMenu();
  syncSelectButtons();
}

function togglePreviewSelected() {
  const idx = selectIndex;
  const song = SONGS[idx];
  if (!isUnlocked(idx)) return;
  const info = engine.previewInfo();
  if (engine.isPreviewing() && info.id === song.id) {
    engine.stopPreview();
    engine.startMenu();
    syncSelectButtons();
    ui.live.textContent = "미리듣기를 멈췄어요.";
    return;
  }
  engine.startPreview(song, {
    startBar: Math.min(2, song.bars - 1),
    bars: 4,
    onEnd: () => {
      if (scene === "select" && !modal) engine.startMenu();
      syncSelectButtons();
    },
  });
  syncSelectButtons();
  ui.live.textContent = `「${song.title}」 미리듣기를 재생합니다.`;
}

function showSelect(preferIdx) {
  modal = null;
  play = null;
  keyCaptureLane = null;
  scene = "select";
  selectIndex = Number.isInteger(preferIdx) && isUnlocked(preferIdx) ? preferIdx : highestUnlockedIndex();
  renderSelect();
  syncOverlays();
  computeLayout();
  engine.startMenu();
  blurActive();
  pushGuard();
  updateTitleProgress();
  focusLater(ui.selectStartBtn, () => scene === "select" && !modal);
  ui.live.textContent = `곡 선택 화면. ${SONGS[selectIndex].title}이 선택되어 있습니다. 난이도는 ${DIFFICULTIES[save.settings.uiDifficulty].label}입니다.`;
}

function startSelectedSong() {
  if (!isUnlocked(selectIndex)) return;
  startSong(SONGS[selectIndex], { difficulty: save.settings.uiDifficulty, coop: selectCoop });
}

function hudSubtitleFor(song, difficulty, practice, coop) {
  if (practice) {
    const hand = practice.oneHand === "left" ? " · 왼손만" : practice.oneHand === "right" ? " · 오른손만" : "";
    const range = practice.startBar === 0 && practice.endBar === song.bars ? "전체" : `${practice.startBar + 1}~${practice.endBar}마디`;
    return `연습 · ${DIFFICULTIES[difficulty].label} · ${practice.rate}x · ${range}${hand}${practice.metronomeOnly ? " · 메트로놈" : ""}`;
  }
  if (song.custom) return `커스텀 채보 · ${GROOVE_LABELS[song.groove] || ""} · ${song.bpm} BPM`;
  return `${song.jangdan} · ${song.bpm} BPM · ${DIFFICULTIES[difficulty].label}${coop ? " · 2인 협동" : ""}`;
}

function startSong(song, opts = {}) {
  modal = null;
  keyCaptureLane = null;
  blurActive();
  engine.resumeAudio();
  const isCustom = !!song.custom;
  const difficulty = isCustom ? "normal" : DIFFICULTIES[opts.difficulty] ? opts.difficulty : "normal";
  const practice = opts.practice ? { ...opts.practice } : null;
  const coop = !practice && !isCustom && !!opts.coop;
  const oneHand = practice ? practice.oneHand || "both" : "both";
  const rangeStart = practice ? clamp(practice.startBar | 0, 0, song.bars - 1) : 0;
  const rangeEnd = practice ? clamp(practice.endBar | 0, rangeStart + 1, song.bars) : song.bars;
  const rate = practice ? clamp(Number(practice.rate) || 1, 0.5, 1.5) : 1;
  const metronomeOnly = practice ? !!practice.metronomeOnly : false;
  const info = engine.beginSong(song, {
    leadInBeats: 4,
    delay: 0.5,
    rate,
    startBar: rangeStart,
    endBar: rangeEnd,
    metronomeOnly,
  });
  if (!info) {
    ui.live.textContent = "오디오를 시작할 수 없어요. 브라우저 설정을 확인해 주세요.";
    return;
  }
  const allNotes = isCustom ? compileChart(song) : getDifficultyNotes(song, difficulty);
  const origBeat = 60 / song.bpm;
  const startSecOrig = rangeStart * 4 * origBeat;
  const endSecOrig = rangeEnd * 4 * origBeat;
  const allowed = oneHand === "left" ? [0, 1] : oneHand === "right" ? [2, 3] : [0, 1, 2, 3];
  const notes = [];
  for (const n of allNotes) {
    if (n.time < startSecOrig - 1e-6 || n.time >= endSecOrig - 1e-6) continue;
    if (!allowed.includes(n.lane)) continue;
    const time = (n.time - startSecOrig) / rate;
    const tail = (n.tail - startSecOrig) / rate;
    notes.push({ ...n, time, tail, dur: tail - time, state: "pending", judge: null, source: null });
  }
  notes.sort((a, b) => a.time - b.time || a.lane - b.lane || (a.type === "hold" ? -1 : 1));
  notes.forEach((n, i) => {
    n.id = i;
  });
  const totalUnits = countUnits(notes);
  const totalSec = (endSecOrig - startSecOrig) / rate;
  const approach = (SPEEDS[save.settings.speed] || SPEEDS.normal).approach;
  play = {
    song,
    idx: SONGS.indexOf(song),
    difficulty,
    practice,
    custom: isCustom,
    coop,
    notes,
    totalUnits,
    totalSec,
    t0: info.t0,
    countStart: info.countStart,
    beat: info.beat,
    barLen: info.barLen,
    rate,
    startBar: rangeStart,
    endBar: rangeEnd,
    oneHand,
    metronomeOnly,
    approach,
    now: engine.heardTime() - info.t0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboPop: 0,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
    weightSum: 0,
    doneUnits: 0,
    biasSum: 0,
    biasCount: 0,
    barStats: {},
    holding: new Map(),
    holdBySource: new Map(),
    flash: [0, 0, 0, 0],
    ring: [9, 9, 9, 9],
    keyHeld: [false, false, false, false],
    judge: null,
    finished: false,
  };
  hudCache = { score: -1, acc: "", progress: -1 };
  ui.hudSong.textContent = song.title;
  ui.hudJangdan.textContent = hudSubtitleFor(song, difficulty, practice, coop);
  scene = "playing";
  syncOverlays();
  computeLayout();
  updateHud(true);
  pushGuard();
  if (practice) {
    ui.live.textContent = `연습 시작! ${song.title} ${rangeStart + 1}~${rangeEnd}마디, 속도 ${rate}배${metronomeOnly ? ", 메트로놈만" : ""}.`;
  } else if (isCustom) {
    ui.live.textContent = `커스텀 채보 「${song.title}」 공연 시작!`;
  } else {
    ui.live.textContent = `${song.title} ${DIFFICULTIES[difficulty].label} 난이도 공연 시작!${coop ? " 2인 협동: 왼손은 꽹과리·징, 오른손은 장구·북." : ""} 잠시 후 네 번의 박자가 울리면 레인을 두드려요.`;
  }
}

function updateHud(force = false) {
  const P = play;
  if (!P) return;
  if (force || P.score !== hudCache.score) {
    ui.hudScore.textContent = fmt(P.score);
    hudCache.score = P.score;
  }
  const acc = P.doneUnits > 0 ? accuracyOf(P.weightSum, P.doneUnits) : 100;
  const accText = `정확도 ${formatAccuracy(acc)}`;
  if (force || accText !== hudCache.acc) {
    ui.hudAccuracy.textContent = accText;
    hudCache.acc = accText;
  }
  const prog = clamp((P.now || 0) / P.totalSec, 0, 1);
  if (force || Math.abs(prog - hudCache.progress) > 0.001) {
    ui.hudProgress.style.transform = `scaleX(${prog.toFixed(4)})`;
    hudCache.progress = prog;
  }
}

function addBarStat(bar, weight, units) {
  const P = play;
  if (!P || bar === undefined || bar === null) return;
  const b = P.barStats[bar] || (P.barStats[bar] = { w: 0, u: 0 });
  b.w += weight;
  b.u += units;
}

function registerHit(key, lane, opts = {}) {
  const P = play;
  const info = JUDGE_INFO[key];
  P.combo += 1;
  if (P.combo > P.maxCombo) P.maxCombo = P.combo;
  P.comboPop = 1;
  P.counts[key] += 1;
  P.weightSum += info.weight;
  P.doneUnits += 1;
  P.score += unitScore(info.base, P.combo);
  addBarStat(opts.bar, info.weight, 1);
  if (opts.diff !== undefined) {
    P.biasSum += opts.diff;
    P.biasCount += 1;
  }
  P.flash[lane] = 1;
  P.ring[lane] = 0;
  P.judge = { key, age: 0 };
  if (P.combo >= 25 && P.combo % 25 === 0) ui.live.textContent = `${P.combo} 콤보 달성!`;
  if (!opts.silent) engine.playHit(lane, key === "perfect" ? 1 : key === "great" ? 0.85 : 0.7);
}

function pressLane(lane, source, perfMs) {
  if (scene !== "playing" || !play || modal) return;
  const P = play;
  const tSong = engine.rawSongTime(perfMs, P.t0) + save.settings.offsetMs / 1000;
  let best = null;
  let bestAbs = Infinity;
  let bestDiff = 0;
  for (const n of P.notes) {
    if (n.state !== "pending" || n.lane !== lane) continue;
    const diff = tSong - n.time;
    const a = Math.abs(diff);
    if (a <= GOOD_WINDOW && a < bestAbs) {
      best = n;
      bestAbs = a;
      bestDiff = diff;
    }
  }
  if (!best) {
    // 빈 타: 악기 소리만 가볍게
    P.flash[lane] = Math.max(P.flash[lane], 0.5);
    engine.playHit(lane, 0.42);
    return;
  }
  const key = judgeTiming(bestDiff);
  registerHit(key, lane, { bar: best.bar, diff: bestDiff });
  if (best.type === "hold") {
    best.state = "holding";
    best.source = source;
    P.holding.set(best.id, source);
    P.holdBySource.set(source, best.id);
  } else {
    best.state = "done";
    best.judge = key;
  }
}

function addMissUnits(count, lane, bar) {
  const P = play;
  P.counts.miss += count;
  P.doneUnits += count;
  P.combo = 0;
  addBarStat(bar, 0, count);
  if (lane >= 0) P.flash[lane] = 0;
}

function completeHold(n) {
  const P = play;
  if (!P || n.state !== "holding") return;
  n.state = "done";
  P.holding.delete(n.id);
  if (n.source !== undefined) P.holdBySource.delete(n.source);
  registerHit("perfect", n.lane, { bar: n.bar });
}

function releaseSource(source, perfMs) {
  const P = play;
  if (!P || !P.holdBySource) return;
  const noteId = P.holdBySource.get(source);
  if (noteId === undefined) return;
  P.holdBySource.delete(source);
  P.holding.delete(noteId);
  const n = P.notes[noteId];
  if (!n || n.state !== "holding") return;
  if (scene !== "playing" || modal) {
    // 일시정지·모달 중에 손을 뗀 경우: 판정 없이 홀드만 정리(남은 유닛은 종료 시 놓침 처리)
    n.state = "done";
    return;
  }
  const tSong = engine.rawSongTime(perfMs, P.t0) + save.settings.offsetMs / 1000;
  if (tSong >= n.tail - 0.12) {
    completeHold(n);
  } else {
    n.state = "done";
    addMissUnits(1, n.lane, n.bar);
    P.judge = { key: "miss", age: 0 };
  }
}

function updatePlaying(dt) {
  const P = play;
  if (!P) return;
  const now = engine.heardTime() - P.t0;
  P.now = now;
  for (let i = 0; i < 4; i++) {
    if (P.flash[i] > 0) P.flash[i] = Math.max(0, P.flash[i] - dt * 6.5);
    P.ring[i] += dt;
  }
  P.comboPop = Math.max(0, P.comboPop - dt * 7);
  if (P.judge) {
    P.judge.age += dt;
    if (P.judge.age > 0.6) P.judge = null;
  }
  if (now >= 0) {
    for (const n of P.notes) {
      if (n.state === "pending" && now > n.time + GOOD_WINDOW + 0.02) {
        n.state = "done";
        if (n.type === "hold") addMissUnits(2, n.lane, n.bar);
        else addMissUnits(1, n.lane, n.bar);
        P.judge = { key: "miss", age: 0 };
      } else if (n.state === "holding" && now >= n.tail - 0.12) {
        completeHold(n);
      }
    }
    if (!P.finished && now >= P.totalSec + 0.9) {
      finishSong();
      return;
    }
  }
  updateHud();
}

/** 가장 취약한 연속 2마디 구간 (정확도 88% 미만일 때만) */
function weakestWindow(P) {
  if (!P || !P.barStats) return null;
  let best = null;
  for (let s = P.startBar; s < P.endBar; s++) {
    let w = 0;
    let u = 0;
    for (let b = s; b < Math.min(s + 2, P.endBar); b++) {
      const st = P.barStats[b];
      if (st) {
        w += st.w;
        u += st.u;
      }
    }
    if (u < 4) continue;
    const acc = (w / u) * 100;
    if (!best || acc < best.acc) best = { start: s, end: Math.min(s + 1, P.endBar - 1), acc, u };
  }
  return best && best.acc < 88 ? best : null;
}

function finishSong() {
  const P = play;
  if (!P || P.finished) return;
  P.finished = true;
  const song = P.song;
  const remaining = P.totalUnits - P.doneUnits;
  if (remaining > 0) P.counts.miss += remaining;
  P.doneUnits = P.totalUnits;
  const accuracy = accuracyOf(P.weightSum, P.totalUnits);
  const rank = rankFor(accuracy);
  const cleared = isClearedRank(rank);
  const misses = P.counts.miss;
  const fullCombo = misses === 0 && P.totalUnits > 0;
  const allPerfect = P.counts.perfect === P.totalUnits && P.totalUnits > 0;
  const stars = starsFor(accuracy, misses, cleared);
  const score = P.score;
  const isPractice = !!P.practice;
  const isCustom = !!P.custom;
  const official = !isPractice && !isCustom && P.idx >= 0;

  let nextRec = { ...EMPTY_REC };
  let nextSong = null;
  let newlyUnlocked = false;
  let nextUnlocked = false;
  let newRecord = false;
  let mode;
  let primaryText;
  let primarySubText = "";

  let nextWasUnlocked = false;
  if (official) {
    const prev = songRecord(song, P.difficulty);
    const wasCleared = !!prev.cleared;
    nextWasUnlocked = P.idx + 1 < SONGS.length && isUnlocked(P.idx + 1);
    newRecord = cleared && (score > prev.score || accuracy > prev.accuracy + 1e-6 || !wasCleared);
    nextRec = cleared
      ? {
          rank: betterRank(rank, prev.rank === "none" ? "D" : prev.rank),
          accuracy: Math.round(Math.max(prev.accuracy, accuracy) * 100) / 100,
          score: Math.max(prev.score, score),
          maxCombo: Math.max(prev.maxCombo, P.maxCombo),
          stars: Math.max(prev.stars, stars),
          cleared: true,
          fullCombo: !!prev.fullCombo || fullCombo,
          plays: (prev.plays || 0) + 1,
        }
      : { ...prev, plays: (prev.plays || 0) + 1 };
    if (!save.songs[song.id]) save.songs[song.id] = { easy: emptyRec(), normal: emptyRec(), hard: emptyRec() };
    save.songs[song.id][P.difficulty] = nextRec;
    if (!save.recent) save.recent = {};
    save.recent[song.id] = Date.now();
    saveNow();
    nextSong = SONGS[P.idx + 1] || null;
    nextUnlocked = !!nextSong && isUnlocked(P.idx + 1);
    newlyUnlocked = cleared && !nextWasUnlocked && nextUnlocked;
    if (nextUnlocked) {
      mode = "next";
      primaryText = "다음 곡 도전";
      primarySubText = `「${nextSong.title}」`;
    } else if (!cleared) {
      mode = "retry";
      primaryText = "다시 도전";
    } else {
      mode = "replay";
      primaryText = "한 번 더";
    }
  } else {
    mode = "replay";
    primaryText = isPractice ? "다시 연습" : "한 번 더";
  }

  const weak = official ? weakestWindow(P) : null;
  let recommendOffset = null;
  if (P.biasCount >= 8) {
    const meanMs = Math.round((P.biasSum / P.biasCount) * 1000);
    const target = clamp(Math.round((save.settings.offsetMs - meanMs) / 5) * 5, -250, 250);
    if (Math.abs(meanMs) >= 12 && target !== save.settings.offsetMs) recommendOffset = target;
  }
  results = { mode, nextSong: mode === "next" ? nextSong : null, practice: isPractice, custom: isCustom, recommendOffset, weak };
  engine.endSong();

  // ---- 결과 화면 ----
  ui.resultsEyebrow.textContent = isPractice ? "연습 완료!" : isCustom ? "커스텀 공연 완료!" : cleared ? "공연 완료!" : "조금만 더!";
  ui.resultsTitle.textContent = song.title;
  ui.resultsMeta.textContent = isPractice
    ? `연습 모드 · ${DIFFICULTIES[P.difficulty].label} · ${P.rate}x · ${P.startBar + 1}~${P.endBar}마디${P.oneHand === "left" ? " · 왼손만" : P.oneHand === "right" ? " · 오른손만" : ""}${P.metronomeOnly ? " · 메트로놈" : ""}`
    : isCustom
      ? `커스텀 채보 · ${GROOVE_LABELS[song.groove] || ""} · ${song.bpm} BPM`
      : `${DIFFICULTIES[P.difficulty].label} 난이도 · ${song.jangdan}${P.coop ? " · 2인 협동" : ""}`;
  ui.rankBadge.dataset.rank = rank;
  ui.rankBadge.textContent = rank;
  ui.rankBadge.setAttribute("aria-label", `랭크 ${rank}`);
  ui.finalAccuracy.textContent = `정확도 ${formatAccuracy(accuracy)}`;
  ui.finalBest.textContent = official
    ? nextRec.cleared
      ? `최고 기록 ${fmt(nextRec.score)}점 · ${formatAccuracy(nextRec.accuracy)}`
      : "아직 클리어 기록이 없어요"
    : isPractice
      ? "연습 결과는 기록에 저장되지 않아요"
      : "커스텀 채보는 기록에 저장되지 않아요";
  ui.finalScore.textContent = fmt(score);
  ui.recordBadge.hidden = !(official && newRecord);
  ui.perfectBadge.hidden = !(official && fullCombo);
  ui.allPerfectBadge.hidden = !(official && allPerfect);
  ui.statCombo.textContent = `×${P.maxCombo}`;
  ui.statPerfect.textContent = `${P.counts.perfect}개`;
  ui.statMiss.textContent = `${misses}개`;

  // 판정 방향 피드백 · 보정 추천
  ui.timingBox.hidden = false;
  if (P.biasCount === 0) {
    ui.timingText.textContent = "판정 데이터가 충분하지 않아요. 다음 판에서 방향을 분석해 드릴게요.";
    ui.applyOffsetBtn.hidden = true;
  } else {
    const meanMs = Math.round((P.biasSum / P.biasCount) * 1000);
    if (Math.abs(meanMs) < 12) {
      ui.timingText.innerHTML = `박자가 아주 안정적이에요! 평균 <b>${Math.abs(meanMs)}ms</b> ${meanMs >= 0 ? "느린" : "빠른"} 편이에요.`;
      ui.applyOffsetBtn.hidden = true;
    } else {
      const dir = meanMs > 0 ? "늦게" : "빠르게";
      let txt = `평균 <b>${Math.abs(meanMs)}ms ${dir}</b> 치고 있어요.`;
      if (recommendOffset !== null) {
        txt += ` 보정을 <b>${formatOffset(recommendOffset)}</b>로 조정해 보세요.`;
        ui.applyOffsetBtn.hidden = false;
        ui.applyOffsetBtn.textContent = `보정 ${formatOffset(recommendOffset)} 적용`;
        ui.applyOffsetBtn.dataset.offset = String(recommendOffset);
      } else {
        txt += " 현재 보정값이 적절해요.";
        ui.applyOffsetBtn.hidden = true;
      }
      ui.timingText.innerHTML = txt;
    }
  }

  // 약점 구간
  if (weak) {
    ui.weakBox.hidden = false;
    ui.weakText.innerHTML = `아쉬운 구간: <b>${weak.start + 1}~${weak.end + 1}마디</b> (정확도 ${weak.acc.toFixed(0)}%) — 이 구간만 따로 연습해 볼까요?`;
  } else {
    ui.weakBox.hidden = true;
  }

  // 기본 버튼 / 보조 버튼
  ui.primaryLabel.textContent = primaryText;
  ui.primarySub.hidden = !primarySubText;
  ui.primarySub.textContent = primarySubText;
  ui.primaryBtn.setAttribute("aria-label", mode === "next" ? `다음 곡 도전: ${nextSong.title}` : primaryText);
  ui.primaryBtn.title = mode === "next" ? `곡 선택을 거치지 않고 바로 ${nextSong.title}에 도전합니다` : "";
  ui.retryBtn.hidden = mode !== "next";
  ui.retryBtn.textContent = cleared ? "한 번 더" : "다시 도전";
  ui.retryBtn.setAttribute("aria-label", cleared ? "이 곡을 한 번 더 공연" : "이 곡에 다시 도전");

  const clearedLast = official && cleared && P.idx === SONGS.length - 1;
  ui.unlockNote.hidden = !(newlyUnlocked || clearedLast);
  ui.unlockNote.classList.toggle("final", clearedLast);
  if (newlyUnlocked) ui.unlockNote.textContent = `다음 곡 「${nextSong.title}」이 열렸어요!`;
  else if (clearedLast) ui.unlockNote.textContent = "5곡을 모두 클리어했어요! 달빛 풍물단의 전설이 되었어요!";
  else if (isPractice) {
    ui.unlockNote.hidden = false;
    ui.unlockNote.textContent = "연습 결과는 기록에 저장되지 않아요. 준비가 되면 곡 선택에서 공연에 도전해 보세요!";
  }
  ui.resultsKeyhint.textContent =
    mode === "next" ? "Enter 다음 곡 도전 · R 한 번 더" : isPractice ? "Enter로 다시 연습" : `Enter로 ${mode === "retry" ? "다시 도전" : "한 번 더"}`;
  ui.resultStars.setAttribute("aria-label", `별 ${stars}개`);
  starEls.forEach((el) => {
    el.classList.remove("filled");
    el.style.animationDelay = "";
  });
  setTimeout(() => {
    starEls.forEach((el, i) => {
      if (i < stars) {
        el.style.animationDelay = `${0.12 + i * 0.2}s`;
        el.classList.add("filled");
      }
    });
  }, 60);
  scene = "results";
  resultAt = performance.now();
  updateTitleProgress();
  syncOverlays();
  focusLater(ui.primaryBtn, () => scene === "results" && !modal);
  ui.live.textContent = `공연 종료. ${song.title}, 정확도 ${formatAccuracy(accuracy)}, 랭크 ${rank}, 점수 ${fmt(score)}점. ${official ? (newRecord ? "새 최고 기록입니다. " : "") : isPractice ? "연습 결과입니다. " : "커스텀 채보 결과입니다. "}${official && newlyUnlocked ? `다음 곡 ${nextSong.title}이 열렸습니다. ` : ""}${mode === "next" ? `다음 곡 도전 버튼으로 ${nextSong.title}에 바로 도전할 수 있습니다.` : ""}`;
}

/** 현재 곡을 같은 설정(난이도·연습·커스텀·협동)으로 다시 시작 */
function replayCurrent() {
  if (!play) return;
  if (play.practice) startSong(play.song, { difficulty: play.difficulty, practice: { ...play.practice } });
  else if (play.custom) startSong(play.song, { custom: true });
  else startSong(play.song, { difficulty: play.difficulty, coop: play.coop });
}

/** 결과 화면의 기본 버튼 동작: 다음 곡이 열려 있으면 다음 곡, 아니면 현재 곡 다시 도전 */
function primaryAction() {
  if (!play) return;
  if (results.mode === "next" && results.nextSong) startSong(results.nextSong, { difficulty: play.difficulty, coop: play.coop });
  else replayCurrent();
}

function pauseGame() {
  if (scene !== "playing" || !play) return;
  engine.suspendAudio();
  play.keyHeld = [false, false, false, false];
  scene = "paused";
  ui.pauseDesc.textContent = `「${play.song.title}」 공연을 잠시 멈췄어요.`;
  syncOverlays();
  focusLater(ui.resumeBtn, () => scene === "paused" && !modal);
  ui.live.textContent = "일시정지. 계속하기를 누르면 이어서 진행합니다.";
}

function resumeGame() {
  if (scene !== "paused") return;
  engine.resumeAudio();
  scene = "playing";
  syncOverlays();
  last = performance.now();
  blurActive();
  ui.live.textContent = "공연을 이어서 진행합니다.";
}

function pauseToSelect() {
  const idx = play && play.idx >= 0 ? play.idx : -1;
  engine.resumeAudio();
  engine.endSong();
  showSelect(idx);
}

function goHome() {
  if (modal) closeModal();
  modal = null;
  keyCaptureLane = null;
  engine.resumeAudio();
  engine.stopPreview();
  engine.stopMenu();
  engine.endSong();
  play = null;
  scene = "title";
  dropGuard();
  computeLayout();
  syncOverlays();
  updateTitleProgress();
  focusLater(ui.startBtn, () => scene === "title" && !modal);
}

// ---------------------------------------------------------------------------
// 설정 · 판정 보정
// ---------------------------------------------------------------------------
function formatOffset(ms) {
  return ms === 0 ? "0ms" : `${ms > 0 ? "+" : ""}${ms}ms`;
}

function renderSettings() {
  const s = save.settings;
  ui.speedBtns.querySelectorAll(".seg-btn").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.speed === s.speed)));
  ui.offsetSlider.value = String(s.offsetMs);
  ui.offsetValue.textContent = formatOffset(s.offsetMs);
  const v = s.volumes;
  ui.volMaster.value = String(v.master);
  ui.volMasterVal.textContent = `${v.master}%`;
  ui.volMusic.value = String(v.music);
  ui.volMusicVal.textContent = `${v.music}%`;
  ui.volSfx.value = String(v.sfx);
  ui.volSfxVal.textContent = `${v.sfx}%`;
  ui.keyBtns.querySelectorAll(".key-btn").forEach((b) => {
    const lane = Number(b.dataset.lane);
    b.textContent = keyCaptureLane === lane ? "키 입력…" : keyLabels[lane];
    b.setAttribute("aria-pressed", String(keyCaptureLane === lane));
  });
  if (keyCaptureLane === null) ui.keyStatus.textContent = "레인 1 꽹과리 · 레인 2 징 · 레인 3 장구 · 레인 4 북";
  ui.toggleSymbols.setAttribute("aria-pressed", String(!!s.noteSymbols));
  ui.toggleFx.setAttribute("aria-pressed", String(!!s.reduceFx));
  syncFullscreenBtn();
  syncKeyHints();
  if (ui.resetAllBtn) { ui.resetAllBtn.dataset.armed = "0"; ui.resetAllBtn.textContent = "전체 기록 초기화"; }
  renderRecordSummary();
  if (!(cal && cal.active)) resetCalUi();
}

function renderRecordSummary() {
  if (!ui.recordSummary) return;
  const diffShort = { easy: "쉬움", normal: "보통", hard: "어려움" };
  let html = "";
  for (const song of SONGS) {
    const cellTexts = [];
    const cells = DIFF_KEYS.map((d) => {
      const r = songRecord(song, d);
      const cls = r.cleared ? " cleared" : "";
      const txt = r.cleared ? `${diffShort[d]} ${r.rank}★${r.stars}` : `${diffShort[d]} –`;
      cellTexts.push(txt);
      return `<span class="record-summary-cell${cls}">${txt}</span>`;
    }).join(" ");
    html += `<div class="record-summary-row" aria-label="${escapeHtml(song.title)}: ${cellTexts.join(", ")}"><strong>${escapeHtml(song.title)}</strong><span class="record-summary-cells">${cells}</span></div>`;
  }
  const cleared = SONGS.reduce((n, song) => n + DIFF_KEYS.filter((d) => songRecord(song, d).cleared).length, 0);
  html += `<p class="record-summary-total">칭호 ${titleFor(totalStars()).name} · 해금 ${unlockedCount()}/${SONGS.length}곡 · 클리어 ${cleared}/${SONGS.length * DIFF_KEYS.length} · 별 ${totalStars()}/${maxStars()}</p>`;
  ui.recordSummary.innerHTML = html;
}

let resetArmTimer = null;
function disarmResetAll() {
  if (!ui.resetAllBtn) return;
  if (resetArmTimer) {
    clearTimeout(resetArmTimer);
    resetArmTimer = null;
  }
  ui.resetAllBtn.dataset.armed = "0";
  ui.resetAllBtn.textContent = "전체 기록 초기화";
}
function handleResetAll() {
  if (ui.resetAllBtn.dataset.armed !== "1") {
    ui.resetAllBtn.dataset.armed = "1";
    ui.resetAllBtn.textContent = "정말 모두 지울까요? 다시 누르세요";
    ui.recordIoStatus.textContent = "기록·설정·커스텀 채보가 모두 지워집니다. 한 번 더 누르면 초기화돼요.";
    if (resetArmTimer) clearTimeout(resetArmTimer);
    resetArmTimer = setTimeout(() => disarmResetAll(), 4000);
    return;
  }
  disarmResetAll();
  save = defaultSave();
  saveNow();
  rebuildKeys();
  applyVolumes();
  updateTitleProgress();
  syncKeyHints();
  syncPadLabels();
  renderSettings();
  renderSelect();
  ui.recordIoStatus.textContent = "모든 기록과 설정을 처음 상태로 되돌렸어요.";
  ui.live.textContent = "모든 기록과 설정을 초기화했습니다.";
}

function syncFullscreenBtn() {
  const on = !!document.fullscreenElement;
  ui.fullscreenBtn.setAttribute("aria-pressed", String(on));
  ui.fullscreenBtn.textContent = on ? "전체 화면 끄기" : "전체 화면";
}

function resetCalUi() {
  ui.calStart.hidden = false;
  ui.calStart.disabled = false;
  ui.calTap.hidden = true;
  ui.calStatus.classList.remove("ok");
  ui.calStatus.textContent = "버튼을 누르면 박자가 8번 울려요. 박자에 맞춰 화면이나 Space를 두드려 주세요.";
}

function openSettings() {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.settingsBtn;
  modal = "settings";
  keyCaptureLane = null;
  engine.ensure();
  engine.stopPreview();
  engine.stopMenu();
  renderSettings();
  syncOverlays();
  focusLater(ui.settingsCloseBtn, () => modal === "settings");
}

function openUpdates() {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.updatesBtn;
  modal = "updates";
  engine.stopPreview();
  engine.stopMenu();
  syncOverlays();
  focusLater(ui.updatesCloseBtn, () => modal === "updates");
}

function openTutorial(opts = {}) {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.helpBtn;
  modal = "tutorial";
  tutorialContinue = !!opts.firstRun;
  engine.stopPreview();
  engine.stopMenu();
  ui.tutorialEyebrow.textContent = tutorialContinue ? "처음 오셨나요?" : "도움말";
  ui.tutorialTitle.textContent = tutorialContinue ? "공연 준비 안내" : "도움말";
  ui.tutorialCloseBtn.textContent = tutorialContinue ? "알겠어요, 곡 고르러 가기!" : "닫기";
  syncKeyHints();
  syncOverlays();
  focusLater(ui.tutorialCloseBtn, () => modal === "tutorial");
}

function startFromTitle() {
  engine.ensure();
  if (!save.settings.tutorialSeen) openTutorial({ firstRun: true });
  else showSelect();
}

function closeModal() {
  if (!modal) return;
  if (cal && cal.active) {
    cal.active = false;
    resetCalUi();
  }
  if (keyCaptureLane !== null) keyCaptureLane = null;
  if (customRecState && customRecState.active) cancelCustomRecord();
  if (modal === "learn" || modal === "custom") {
    if (engine.isPreviewing()) engine.stopPreview();
  }
  const was = modal;
  const firstTutorial = was === "tutorial" && tutorialContinue;
  modal = null;
  cal = null;
  tutorialContinue = false;
  if (firstTutorial) {
    save.settings.tutorialSeen = true;
    saveNow();
  }
  syncOverlays();
  if (firstTutorial && scene === "title") {
    showSelect();
    return;
  }
  if (scene === "select") engine.startMenu();
  const back = modalReturn;
  modalReturn = null;
  if (back && typeof back.focus === "function") focusLater(back, () => !modal);
}

function setOffset(ms) {
  const v = clamp(Math.round(Number(ms) / 5) * 5, -250, 250);
  save.settings.offsetMs = v;
  saveNow();
  ui.offsetSlider.value = String(v);
  ui.offsetValue.textContent = formatOffset(v);
}

function startCalibration() {
  if (cal && cal.active) return;
  if (!engine.ensure()) return;
  engine.stopMenu();
  const now = engine.contextTime();
  const first = now + 0.95;
  const beatTimes = [];
  for (let k = 0; k < CAL_BEATS; k++) {
    const bt = first + k * CAL_BEAT;
    beatTimes.push(bt);
    engine.clickAt(bt, k === 0, 0.095);
  }
  cal = { active: true, beatTimes, taps: [], lastBeat: beatTimes[beatTimes.length - 1], startedPerf: performance.now() };
  ui.calStart.hidden = true;
  ui.calTap.hidden = false;
  ui.calTap.textContent = "여기를 두드려요 (0/8)";
  ui.calStatus.classList.remove("ok");
  ui.calStatus.textContent = "곧 박자가 시작돼요! 박자에 맞춰 아래 버튼이나 Space를 두드려 주세요.";
  focusLater(ui.calTap, () => !!(cal && cal.active));
}

function calTap() {
  if (!cal || !cal.active) return;
  const heard = engine.perfToHeardAc(performance.now());
  let bestD = Infinity;
  for (const bt of cal.beatTimes) {
    const d = heard - bt;
    if (Math.abs(d) < Math.abs(bestD)) bestD = d;
  }
  if (Math.abs(bestD) <= CAL_BEAT / 2) {
    cal.taps.push(bestD);
    ui.calTap.textContent = `여기를 두드려요 (${Math.min(cal.taps.length, CAL_BEATS)}/8)`;
  }
}

function finishCalibration() {
  if (!cal || !cal.active) return;
  cal.active = false;
  const taps = cal.taps.slice().sort((a, b) => a - b);
  ui.calStart.hidden = false;
  ui.calTap.hidden = true;
  if (taps.length >= 3) {
    const median = taps[Math.floor(taps.length / 2)];
    const biasMs = Math.round(median * 1000);
    if (Math.abs(biasMs) < 12) {
      setOffset(0);
      ui.calStatus.textContent = `박자에 아주 잘 맞췄어요! (평균 ${Math.abs(biasMs)}ms 차이) 보정은 0ms로 두었습니다.`;
    } else {
      const next = clamp(-Math.round(biasMs / 5) * 5, -250, 250);
      setOffset(next);
      ui.calStatus.textContent = `평균 ${Math.abs(biasMs)}ms ${biasMs > 0 ? "늦게" : "빠르게"} 두드려진 것으로 측정되어 보정을 ${formatOffset(next)}로 맞췄어요.`;
    }
    ui.calStatus.classList.add("ok");
  } else {
    ui.calStatus.classList.remove("ok");
    ui.calStatus.textContent = `두드린 횟수가 부족해요 (${taps.length}/8). 다시 시도해 주세요.`;
  }
}

// ---------------------------------------------------------------------------
// 연습 모드 · 장단 배우기 · 커스텀 채보 · 기록 관리
// ---------------------------------------------------------------------------
function openPractice(songIdx, opts = {}) {
  if (modal && modal !== "practice") return;
  const idx = clamp(Number.isInteger(songIdx) ? songIdx : selectIndex, 0, SONGS.length - 1);
  const song = SONGS[idx];
  const difficulty = DIFFICULTIES[opts.difficulty] ? opts.difficulty : save.settings.uiDifficulty;
  if (modal !== "practice") {
    modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.practiceBtn;
  }
  modal = "practice";
  practiceDraft = { songIdx: idx, difficulty };
  engine.stopPreview();
  engine.stopMenu();
  ui.practiceSongDesc.textContent = `「${song.title}」 · ${DIFFICULTIES[difficulty].label} 난이도 · ${song.bars}마디 · ${song.bpm} BPM`;
  ui.practiceStart.innerHTML = "";
  ui.practiceEnd.innerHTML = "";
  for (let b = 1; b <= song.bars; b++) {
    const o1 = document.createElement("option");
    o1.value = String(b);
    o1.textContent = `${b}마디`;
    const o2 = document.createElement("option");
    o2.value = String(b);
    o2.textContent = `${b}마디`;
    ui.practiceStart.append(o1);
    ui.practiceEnd.append(o2);
  }
  const sBar = clamp(Number(opts.startBar) || 1, 1, song.bars);
  const eBar = clamp(Number(opts.endBar) || song.bars, sBar, song.bars);
  ui.practiceStart.value = String(sBar);
  ui.practiceEnd.value = String(eBar);
  const rate = [0.6, 0.75, 0.9, 1].includes(Number(opts.rate)) ? Number(opts.rate) : 1;
  ui.practiceRateBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.rate) === rate)));
  const hand = ["both", "left", "right"].includes(opts.oneHand) ? opts.oneHand : "both";
  ui.practiceHandBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hand === hand)));
  ui.practiceMetro.checked = !!opts.metronomeOnly;
  updatePracticeRangeChip();
  syncOverlays();
  focusLater(ui.practiceStartBtn, () => modal === "practice");
}

function updatePracticeRangeChip() {
  if (!practiceDraft) return;
  const song = SONGS[practiceDraft.songIdx];
  const s = Number(ui.practiceStart.value);
  const e = Number(ui.practiceEnd.value);
  ui.practiceRangeChip.textContent = s === 1 && e === song.bars ? "전체" : `${s}~${e}마디`;
}

function startPracticeFromModal() {
  if (!practiceDraft) return;
  const song = SONGS[practiceDraft.songIdx];
  const s = clamp(Number(ui.practiceStart.value) | 0, 1, song.bars);
  const e = clamp(Number(ui.practiceEnd.value) | 0, s, song.bars);
  const rateEl = ui.practiceRateBtns.querySelector('.seg-btn[aria-pressed="true"]');
  const handEl = ui.practiceHandBtns.querySelector('.seg-btn[aria-pressed="true"]');
  const rate = rateEl ? Number(rateEl.dataset.rate) : 1;
  const oneHand = handEl ? handEl.dataset.hand : "both";
  const metronomeOnly = ui.practiceMetro.checked;
  startSong(song, { difficulty: practiceDraft.difficulty, practice: { startBar: s - 1, endBar: e, rate, oneHand, metronomeOnly } });
}

function renderLearn() {
  ui.learnList.innerHTML = "";
  for (const card of LEARN_CARDS) {
    const row = document.createElement("div");
    row.className = "learn-card";
    row.innerHTML = `<div class="learn-card-info"><strong>${card.name}</strong><span>${card.desc}</span></div>
      <button class="mini-btn" type="button" data-groove="${card.key}" data-bpm="${card.bpm}" aria-pressed="false">소리 듣기</button>`;
    ui.learnList.append(row);
  }
  syncLearnButtons();
}

function syncLearnButtons() {
  const info = engine.previewInfo();
  ui.learnList.querySelectorAll("button[data-groove]").forEach((b) => {
    const on = engine.isPreviewing() && info.id === "groove-" + b.dataset.groove;
    b.textContent = on ? "소리 끄기" : "소리 듣기";
    b.setAttribute("aria-pressed", String(on));
  });
}

function openLearn() {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.learnBtn;
  modal = "learn";
  engine.ensure();
  engine.stopPreview();
  engine.stopMenu();
  renderLearn();
  syncOverlays();
  focusLater(ui.learnCloseBtn, () => modal === "learn");
}

const CUSTOM_DEFAULT_STATUS = "녹음 시작을 누르면 4번의 준비 박 뒤 8박 동안 두드릴 수 있어요. (D F J K 또는 아래 패드)";

function openCustom() {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.customBtn;
  modal = "custom";
  engine.ensure();
  engine.stopPreview();
  engine.stopMenu();
  cancelCustomRecord();
  customDraftEvents = [];
  ui.customSaveBtn.disabled = true;
  ui.customStatus.classList.remove("ok");
  ui.customStatus.textContent = CUSTOM_DEFAULT_STATUS;
  ui.customIoStatus.textContent = "";
  renderCustomList();
  syncOverlays();
  focusLater(ui.customCloseBtn, () => modal === "custom");
}

function setCustomInputsDisabled(disabled) {
  ui.customName.disabled = disabled;
  ui.customBpm.disabled = disabled;
  ui.customGroove.disabled = disabled;
}

function cancelCustomRecord() {
  if (customRecState) customRecState.active = false;
  customRecState = null;
  ui.customPads.hidden = true;
  ui.customRecordBtn.disabled = false;
  ui.customRecordBtn.textContent = "녹음 시작 (메트로놈 8박)";
  setCustomInputsDisabled(false);
}

function startCustomRecord() {
  if (!engine.ensure()) return;
  cancelCustomRecord();
  engine.stopPreview();
  engine.stopMenu();
  const bpm = CUSTOM_BPMS.includes(Number(ui.customBpm.value)) ? Number(ui.customBpm.value) : 96;
  const groove = GROOVE_LABELS[ui.customGroove.value] ? ui.customGroove.value : "gutgeori";
  const beat = 60 / bpm;
  const now = engine.contextTime();
  const countStart = now + 0.5;
  for (let k = 0; k < 4; k++) engine.clickAt(countStart + k * beat, k === 0, 0.085);
  const firstBeat = countStart + 4 * beat;
  for (let k = 0; k < 8; k++) engine.clickAt(firstBeat + k * beat, k === 0 || k === 4, 0.08);
  customRecState = {
    active: true,
    beat,
    countStart,
    firstBeat,
    endAt: firstBeat + 8 * beat + 0.25,
    events: [],
    startedPerf: performance.now(),
    bpm,
    groove,
    lastText: "",
    startedText: false,
  };
  customDraftEvents = [];
  ui.customPads.hidden = false;
  ui.customRecordBtn.disabled = true;
  ui.customRecordBtn.textContent = "녹음 중…";
  ui.customSaveBtn.disabled = true;
  ui.customStatus.classList.remove("ok");
  ui.customStatus.textContent = "준비! 4번의 박 뒤에 시작해요.";
  setCustomInputsDisabled(true);
}

function customTap(lane, perfMs) {
  const st = customRecState;
  if (!st || !st.active) return;
  const heard = engine.perfToHeardAc(perfMs);
  if (heard < st.firstBeat - 0.14) return;
  const beatPos = (heard - st.firstBeat) / st.beat;
  if (beatPos > 8.35) return;
  const slot = clamp(Math.round(beatPos * 4), 0, 31);
  if (st.events.some((e) => e[0] === slot && e[1] === lane)) return;
  st.events.push([slot, lane]);
  st.events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  engine.playHit(lane, 0.9);
  const pad = ui.customPads.querySelector(`.pad-btn[data-lane="${lane}"]`);
  if (pad) {
    pad.classList.add("hit");
    setTimeout(() => pad.classList.remove("hit"), 110);
  }
  st.startedText = true;
  ui.customStatus.textContent = `녹음 중! 기록 ${st.events.length}개 · 남은 박 ${Math.max(0, Math.ceil((st.firstBeat + 8 * st.beat - heard) / st.beat))}`;
}

function updateCustomRecord() {
  const st = customRecState;
  if (!st || !st.active) return;
  const heard = engine.perfToHeardAc(performance.now());
  if (heard > st.endAt || performance.now() - st.startedPerf > 20000) {
    finishCustomRecord();
    return;
  }
  let txt = null;
  let key = "";
  if (heard < st.countStart) {
    key = "count";
    txt = "준비! 곧 시작해요.";
  } else if (heard < st.firstBeat) {
    const remain = Math.max(1, Math.ceil((st.firstBeat - heard) / st.beat));
    key = "in" + remain;
    txt = `준비! ${remain}번의 박 뒤에 시작해요.`;
  } else if (!st.startedText) {
    key = "go";
    txt = "녹음 중! D F J K 또는 패드를 두드려요.";
  }
  if (txt && key !== st.lastText) {
    st.lastText = key;
    ui.customStatus.textContent = txt;
  }
}

function finishCustomRecord() {
  const st = customRecState;
  if (!st || !st.active) return;
  st.active = false;
  customDraftEvents = st.events.slice();
  ui.customPads.hidden = true;
  ui.customRecordBtn.disabled = false;
  ui.customRecordBtn.textContent = "다시 녹음";
  ui.customSaveBtn.disabled = customDraftEvents.length === 0;
  setCustomInputsDisabled(false);
  ui.customStatus.classList.remove("ok");
  if (customDraftEvents.length) {
    ui.customStatus.classList.add("ok");
    ui.customStatus.textContent = `${customDraftEvents.length}개 노트가 기록되었어요. '내 채보 저장하고 공연하기'를 눌러요!`;
  } else {
    ui.customStatus.textContent = "기록된 노트가 없어요. 다시 녹음해 주세요.";
  }
}

function buildCustomSong(chart) {
  const bars = 8;
  const tokenBars = [];
  for (let b = 0; b < bars; b++) {
    const src = b % 2;
    const lanesAt = Array.from({ length: 16 }, () => []);
    for (const [slot, lane] of chart.events) {
      const s = mod(slot, 32);
      if (Math.floor(s / 16) === src) lanesAt[s % 16].push(lane);
    }
    tokenBars.push(lanesAt.map((arr) => (arr.length ? [...new Set(arr)].sort().join("") : ".")).join(" "));
  }
  const melody = [
    [],
    [[0, 1, "D5"], [1, 0.5, "E5"], [1.5, 0.5, "G5"], [2, 1, "A5"], [3, 1, "G5"]],
    [],
    [[0, 1, "G5"], [1, 0.5, "E5"], [1.5, 0.5, "D5"], [2, 1.5, "E5"]],
    [],
    [[0, 1, "E5"], [1, 0.5, "G5"], [1.5, 0.5, "A5"], [2, 1, "B5"], [3, 1, "A5"]],
    [],
    [[0, 1, "G5"], [1, 0.5, "A5"], [1.5, 0.5, "G5"], [2, 2, "D5"]],
  ];
  return {
    id: chart.id,
    title: chart.title,
    jangdan: `나만의 채보 · ${GROOVE_LABELS[chart.groove]}`,
    bpm: chart.bpm,
    difficulty: 0,
    difficultyLabel: "커스텀",
    desc: "내가 만든 채보",
    bars,
    chords: ["G", "E", "A", "D", "G", "E", "A", "D"],
    grooves: Array(bars).fill(chart.groove),
    melody,
    chart: tokenBars,
    custom: true,
    groove: chart.groove,
  };
}

function saveCustomDraft() {
  if (!customDraftEvents.length) return;
  const title = (ui.customName.value || "").trim().slice(0, 18) || "내 장단";
  const bpm = CUSTOM_BPMS.includes(Number(ui.customBpm.value)) ? Number(ui.customBpm.value) : 96;
  const groove = GROOVE_LABELS[ui.customGroove.value] ? ui.customGroove.value : "gutgeori";
  const chart = normalizeCustomChart({
    id: "custom-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
    title,
    bpm,
    groove,
    events: customDraftEvents.slice(),
    createdAt: Date.now(),
  });
  save.customCharts = [chart, ...(save.customCharts || [])].slice(0, 12);
  saveNow();
  ui.live.textContent = `커스텀 채보 「${chart.title}」을 저장하고 공연을 시작합니다.`;
  startSong(buildCustomSong(chart), { custom: true });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function renderCustomList() {
  const charts = save.customCharts || [];
  ui.customCount.textContent = `${charts.length}개`;
  ui.customList.innerHTML = "";
  if (!charts.length) {
    ui.customList.innerHTML = '<p class="custom-empty">아직 저장한 채보가 없어요. 첫 채보를 만들어 보세요!</p>';
    return;
  }
  for (const chart of charts) {
    const item = document.createElement("div");
    item.className = "custom-item";
    item.innerHTML = `<div class="custom-item-info"><strong>${escapeHtml(chart.title)}</strong><span>${chart.bpm} BPM · ${GROOVE_LABELS[chart.groove]} · 노트 ${chart.events.length}개</span></div>
      <button class="mini-btn" type="button" data-act="play" data-id="${escapeHtml(chart.id)}">공연</button>
      <button class="mini-btn" type="button" data-act="del" data-id="${escapeHtml(chart.id)}">삭제</button>`;
    ui.customList.append(item);
  }
}

function importCustomChartsFromText(text) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data && Array.isArray(data.charts) ? data.charts : null;
    if (!list) return { ok: false, added: 0 };
    let added = 0;
    const existingIds = new Set((save.customCharts || []).map((c) => c.id));
    for (const raw of list) {
      if (!isValidCustomChart(raw)) continue;
      const c = normalizeCustomChart(raw);
      if (existingIds.has(c.id)) c.id = c.id + "-" + Date.now().toString(36) + Math.floor(Math.random() * 99);
      existingIds.add(c.id);
      save.customCharts = [c, ...(save.customCharts || [])].slice(0, 12);
      added++;
      if (added >= 12) break;
    }
    if (added > 0) saveNow();
    return { ok: added > 0, added };
  } catch {
    return { ok: false, added: 0 };
  }
}

function buildRecordsCsv() {
  const lines = ["곡,난이도,랭크,정확도(%),점수,최고콤보,별,클리어,풀콤보,도전횟수"];
  for (const song of SONGS) {
    for (const d of DIFF_KEYS) {
      const r = songRecord(song, d);
      lines.push(
        [
          song.title,
          DIFFICULTIES[d].label,
          r.cleared ? r.rank : "-",
          r.accuracy.toFixed(1),
          r.score,
          r.maxCombo,
          r.stars,
          r.cleared ? "Y" : "N",
          r.fullCombo ? "Y" : "N",
          r.plays,
        ].join(",")
      );
    }
  }
  lines.push("");
  lines.push(`칭호,${titleFor(totalStars()).name}`);
  lines.push(`모은 별,${totalStars()}/${maxStars()}`);
  return lines.join("\r\n");
}

function buildBackupJson() {
  return JSON.stringify({ app: "dalbit-pungmul", version: 2, exportedAt: new Date().toISOString(), save }, null, 2);
}

function importBackupFromText(text) {
  try {
    const data = JSON.parse(text);
    const rawSave = data && data.save ? data.save : data;
    if (!rawSave || typeof rawSave !== "object" || (!rawSave.songs && !rawSave.settings)) return false;
    save = sanitizeSave(rawSave);
    saveNow();
    rebuildKeys();
    applyVolumes();
    updateTitleProgress();
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Render & main loop
// ---------------------------------------------------------------------------
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ensureBackdrop();
  ctx.drawImage(backdropCanvas, 0, 0, W, H);
  drawSkyDynamic();
  if (scene === "title" || scene === "select") {
    drawAttract();
  } else if (play) {
    drawPlayScene();
  }
}

function frame(nowMs) {
  const dt = Math.min(Math.max((nowMs - last) / 1000, 0), 0.05);
  last = nowMs;
  if (scene !== "paused") t += dt;
  if (scene === "playing") updatePlaying(dt);

  if (modal === "custom") updateCustomRecord();

  // 판정 보정 테스트 종료 확인
  if (cal && cal.active) {
    const heard = engine.perfToHeardAc(performance.now());
    if (heard > cal.lastBeat + 0.75 || performance.now() - cal.startedPerf > 14000) finishCalibration();
  }

  render();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// 입력 — 포인터(터치·마우스)
// ---------------------------------------------------------------------------
canvas.addEventListener("pointerdown", (e) => {
  if (scene !== "playing" || !play || modal) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const f = playField;
  if (!f || e.clientX < f.x || e.clientX > f.x + f.w) return;
  const lane = clamp(Math.floor((e.clientX - f.x) / f.laneW), 0, 3);
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
  pressLane(lane, "p" + e.pointerId, eventPerf(e));
  e.preventDefault();
});
function endPointer(e) {
  if (!play) return;
  releaseSource("p" + e.pointerId, eventPerf(e));
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// ---------------------------------------------------------------------------
// 입력 — 키보드
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 뒤로가기(history) 가드 — 모바일 뒤로가기: 모달 닫기 → 일시정지 → 곡 선택 → 타이틀
// ---------------------------------------------------------------------------
function pushGuard() {
  if (guardPushed) return;
  try {
    history.pushState({ dalbit: "guard" }, "");
    guardPushed = true;
  } catch {
    /* history를 쓸 수 없어도 게임은 동작 */
  }
}
function dropGuard() {
  if (!guardPushed) return;
  guardPushed = false;
  try {
    history.back();
  } catch {
    /* ignore */
  }
}
window.addEventListener("popstate", () => {
  if (!guardPushed) return;
  guardPushed = false;
  if (modal) closeModal();
  else if (scene === "playing") pauseGame();
  else if (scene === "paused") pauseToSelect();
  else if (scene === "results" || scene === "select") goHome();
  if (scene !== "title" || modal) pushGuard();
  else ui.live.textContent = "처음 화면으로 돌아왔어요.";
});

function syncPadLabels() {
  if (!ui.customPads) return;
  ui.customPads.querySelectorAll(".pad-btn").forEach((b) => {
    const lane = Number(b.dataset.lane);
    b.innerHTML = `${LANE_COLORS[lane].name}<br>${escapeHtml(keyLabels[lane])}`;
  });
}

function dateStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.documentElement.webkitRequestFullscreen) {
      document.documentElement.webkitRequestFullscreen();
    }
  } catch {
    /* 지원하지 않는 환경 */
  }
  syncFullscreenBtn();
}

function bindVolumeSlider(input, valEl, key) {
  input.addEventListener("input", () => {
    const v = clamp(Math.round(Number(input.value) / 5) * 5, 0, 100);
    save.settings.volumes[key] = v;
    if (valEl) valEl.textContent = `${v}%`;
    applyVolumes();
    saveNow();
  });
}

// ---------------------------------------------------------------------------
// 입력 — 키보드
// ---------------------------------------------------------------------------
window.addEventListener("keydown", (e) => {
  const c = e.code;

  // 설정: 레인 키 다시 지정
  if (modal === "settings" && keyCaptureLane !== null) {
    e.preventDefault();
    if (e.repeat) return;
    if (c === "Escape") {
      keyCaptureLane = null;
      renderSettings();
      ui.keyStatus.textContent = "키 변경을 취소했어요.";
      return;
    }
    const lane = keyCaptureLane;
    if (RESERVED_CODES.has(c) || !/^[A-Za-z0-9]+$/.test(c)) {
      ui.keyStatus.textContent = "이 키는 쓸 수 없어요. 문자·숫자 키를 눌러 주세요.";
      return;
    }
    const dupLane = save.settings.keys.findIndex((k, i) => i !== lane && k === c);
    if (dupLane >= 0) {
      ui.keyStatus.textContent = `이미 ${dupLane + 1}번 레인(${LANE_COLORS[dupLane].name})에서 쓰는 키예요.`;
      return;
    }
    save.settings.keys[lane] = c;
    save.settings.keys = sanitizeKeys(save.settings.keys);
    rebuildKeys();
    saveNow();
    keyCaptureLane = null;
    syncKeyHints();
    syncPadLabels();
    renderSettings();
    ui.keyStatus.textContent = `레인 ${lane + 1} (${LANE_COLORS[lane].name}) 키를 ${keyLabels[lane]}(으)로 바꿨어요.`;
    ui.live.textContent = `레인 ${lane + 1} ${LANE_COLORS[lane].name} 키가 ${keyLabels[lane]}(으)로 바뀌었습니다.`;
    return;
  }

  // 설정 모달: 보정 중에는 Space/Enter로 두드리기
  if (modal === "settings" && cal && cal.active) {
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      closeModal();
      return;
    }
    if (c === "Space" || c === "Enter" || c === "NumpadEnter") {
      e.preventDefault();
      if (!e.repeat) calTap();
    }
    return;
  }

  // 커스텀 채보 녹음 중 레인 키 입력
  if (modal === "custom" && customRecState && customRecState.active && c !== "Escape") {
    const lane = keyLanes[c];
    if (lane !== undefined) {
      e.preventDefault();
      if (!e.repeat) customTap(lane, eventPerf(e));
      return;
    }
    if (c === "Space" || c === "Enter" || c === "NumpadEnter") {
      e.preventDefault();
      return;
    }
  }

  if (modal) {
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      closeModal();
    }
    return;
  }

  if (c === "KeyM" && !e.repeat) {
    toggleMute();
    return;
  }
  const confirm = c === "Space" || c === "Enter" || c === "NumpadEnter";

  if (scene === "title") {
    if (confirm) {
      if (isSecondaryFocused(ui.startBtn)) return;
      e.preventDefault();
      if (!e.repeat) startFromTitle();
    }
    return;
  }

  if (scene === "select") {
    if (c === "ArrowUp" || c === "ArrowDown") {
      e.preventDefault();
      if (!e.repeat) moveSelection(c === "ArrowUp" ? -1 : 1);
      return;
    }
    if (confirm) {
      if (isSecondaryFocused(ui.selectStartBtn)) return;
      e.preventDefault();
      if (!e.repeat) startSelectedSong();
      return;
    }
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      goHome();
    }
    return;
  }

  if (scene === "playing") {
    if (!play) return;
    if ((c === "Escape" || c === "KeyP") && !e.repeat) {
      e.preventDefault();
      pauseGame();
      return;
    }
    const lane = keyLanes[c];
    if (lane !== undefined) {
      e.preventDefault();
      if (!e.repeat) {
        play.keyHeld[lane] = true;
        pressLane(lane, "k" + lane, eventPerf(e));
      }
      return;
    }
    return;
  }

  if (scene === "paused") {
    if ((c === "Escape" || c === "KeyP") && !e.repeat) {
      e.preventDefault();
      resumeGame();
      return;
    }
    if (confirm && (!document.activeElement || document.activeElement === document.body)) {
      e.preventDefault();
      if (!e.repeat) resumeGame();
    }
    return;
  }

  if (scene === "results") {
    if (confirm) {
      if (isSecondaryFocused(ui.primaryBtn)) return;
      e.preventDefault();
      if (!e.repeat && performance.now() - resultAt > 350) primaryAction();
      return;
    }
    if (c === "KeyR" && !e.repeat) {
      e.preventDefault();
      if (performance.now() - resultAt > 350 && play) replayCurrent();
      return;
    }
    if (c === "Escape" && !e.repeat) {
      const idx = play && play.idx >= 0 ? play.idx : -1;
      e.preventDefault();
      showSelect(idx);
    }
    return;
  }
});

window.addEventListener("keyup", (e) => {
  const lane = keyLanes[e.code];
  if (lane === undefined) return;
  if (play) play.keyHeld[lane] = false;
  releaseSource("k" + lane, eventPerf(e));
});

window.addEventListener("blur", () => {
  if (!play) return;
  for (let lane = 0; lane < 4; lane++) {
    if (play.keyHeld[lane]) {
      play.keyHeld[lane] = false;
      releaseSource("k" + lane, performance.now());
    }
  }
});

// ---------------------------------------------------------------------------
// 버튼 이벤트
// ---------------------------------------------------------------------------
ui.startBtn.addEventListener("click", () => startFromTitle());
ui.settingsBtn.addEventListener("click", () => openSettings());
ui.helpBtn.addEventListener("click", () => openTutorial());
ui.learnBtn.addEventListener("click", () => openLearn());
ui.customBtn.addEventListener("click", () => openCustom());
ui.updatesBtn.addEventListener("click", () => openUpdates());
ui.updatesCloseBtn.addEventListener("click", () => closeModal());
ui.updatesScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.updatesScreen) closeModal();
});

ui.diffBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-diff]");
  if (!btn) return;
  const d = btn.dataset.diff;
  if (!DIFFICULTIES[d] || save.settings.uiDifficulty === d) return;
  save.settings.uiDifficulty = d;
  saveNow();
  renderSelect();
  ui.live.textContent = `난이도가 ${DIFFICULTIES[d].label}(으)로 바뀌었습니다. ${SONGS[selectIndex].title} ${DIFFICULTIES[d].label} 난이도.`;
});
ui.sortBtn.addEventListener("click", () => {
  selectSort = selectSort === "recent" ? "difficulty" : "recent";
  renderSelect();
  ui.live.textContent = selectSort === "recent" ? "최근에 한 곡부터 정렬합니다." : "난도순으로 정렬합니다.";
});
ui.weeklyChip.addEventListener("click", () => {
  const w = weeklyChallenge();
  save.settings.uiDifficulty = w.difficulty;
  saveNow();
  if (isUnlocked(w.songIdx)) selectIndex = w.songIdx;
  renderSelect();
  ui.live.textContent = isUnlocked(w.songIdx)
    ? `이번 주 챌린지 곡 「${w.song.title}」 ${DIFFICULTIES[w.difficulty].label} 난이도를 선택했습니다.`
    : `이번 주 챌린지 곡 「${w.song.title}」은 아직 잠겨 있어요. 이전 곡을 먼저 클리어해 주세요.`;
});
ui.previewBtn.addEventListener("click", () => togglePreviewSelected());
ui.practiceBtn.addEventListener("click", () => openPractice(selectIndex));
ui.coopBtn.addEventListener("click", () => {
  selectCoop = !selectCoop;
  renderSelect();
  ui.live.textContent = selectCoop
    ? "2인 협동 모드를 켰어요. 왼손은 꽹과리·징, 오른손은 장구·북을 맡아요."
    : "2인 협동 모드를 껐어요.";
});
ui.selectStartBtn.addEventListener("click", () => startSelectedSong());
ui.selectSettingsBtn.addEventListener("click", () => openSettings());
ui.selectHomeBtn.addEventListener("click", () => goHome());
ui.selectList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-idx]");
  if (!btn || btn.disabled) return;
  const idx = Number(btn.dataset.idx);
  if (idx === selectIndex) startSelectedSong();
  else selectSong(idx);
});

ui.resumeBtn.addEventListener("click", () => resumeGame());
ui.restartPauseBtn.addEventListener("click", () => replayCurrent());
ui.selectPauseBtn.addEventListener("click", () => pauseToSelect());
ui.quitPauseBtn.addEventListener("click", () => goHome());
ui.primaryBtn.addEventListener("click", () => {
  if (results.mode === "next" && !results.nextSong) return;
  primaryAction();
});
ui.retryBtn.addEventListener("click", () => {
  if (play) replayCurrent();
});
ui.selectResultsBtn.addEventListener("click", () => {
  const idx = play && play.idx >= 0 ? play.idx : -1;
  showSelect(idx);
});
ui.homeResultsBtn.addEventListener("click", () => goHome());
ui.pauseBtn.addEventListener("click", () => pauseGame());
ui.muteBtn.addEventListener("click", () => toggleMute());
ui.applyOffsetBtn.addEventListener("click", () => {
  const v = Number(ui.applyOffsetBtn.dataset.offset);
  if (!Number.isFinite(v)) return;
  setOffset(v);
  ui.applyOffsetBtn.hidden = true;
  ui.timingText.insertAdjacentHTML("beforeend", ` <b>${formatOffset(v)}</b> 보정을 적용했어요!`);
  ui.live.textContent = `판정 보정을 ${formatOffset(v)}로 적용했습니다.`;
});
ui.practiceWeakBtn.addEventListener("click", () => {
  if (!play || !results.weak) return;
  openPractice(play.idx, { difficulty: play.difficulty, startBar: results.weak.start + 1, endBar: results.weak.end + 1 });
});

ui.settingsCloseBtn.addEventListener("click", () => closeModal());
ui.settingsScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.settingsScreen) closeModal();
});
ui.speedBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-speed]");
  if (!btn) return;
  const sp = btn.dataset.speed;
  if (!SPEEDS[sp]) return;
  save.settings.speed = sp;
  saveNow();
  ui.speedBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.speed === sp)));
  ui.live.textContent = `노트 속도를 ${SPEEDS[sp].label}로 설정했습니다.`;
});
ui.offsetSlider.addEventListener("input", () => {
  setOffset(Number(ui.offsetSlider.value));
  ui.calStatus.classList.remove("ok");
  ui.calStatus.textContent = `판정 보정을 ${formatOffset(save.settings.offsetMs)}로 조절했어요.`;
});
ui.calStart.addEventListener("click", () => startCalibration());
ui.calTap.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  calTap();
});
ui.offsetReset.addEventListener("click", () => {
  setOffset(0);
  ui.calStatus.classList.remove("ok");
  ui.calStatus.textContent = "판정 보정을 0ms로 되돌렸어요.";
});
bindVolumeSlider(ui.volMaster, ui.volMasterVal, "master");
bindVolumeSlider(ui.volMusic, ui.volMusicVal, "music");
bindVolumeSlider(ui.volSfx, ui.volSfxVal, "sfx");

ui.keyBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-lane]");
  if (!btn) return;
  const lane = Number(btn.dataset.lane);
  if (!(lane >= 0 && lane < 4)) return;
  if (keyCaptureLane === lane) {
    keyCaptureLane = null;
    renderSettings();
    ui.keyStatus.textContent = "키 변경을 취소했어요.";
    return;
  }
  keyCaptureLane = lane;
  renderSettings();
  ui.keyStatus.textContent = `레인 ${lane + 1} (${LANE_COLORS[lane].name})에 쓸 새 키를 누르세요. (Esc로 취소)`;
  focusLater(ui.keyBtns.querySelector(`button[data-lane="${lane}"]`), () => modal === "settings" && keyCaptureLane === lane);
});
ui.toggleSymbols.addEventListener("click", () => {
  save.settings.noteSymbols = !save.settings.noteSymbols;
  saveNow();
  renderSettings();
  ui.live.textContent = save.settings.noteSymbols ? "색 구분 기호를 켰어요. 노트에 ✦ ● ▲ ■ 도형이 함께 보입니다." : "색 구분 기호를 껐어요.";
});
ui.toggleFx.addEventListener("click", () => {
  save.settings.reduceFx = !save.settings.reduceFx;
  saveNow();
  renderSettings();
  ui.live.textContent = save.settings.reduceFx ? "연출 줄이기를 켰어요. 상모 리본 회전과 배경 반짝임을 줄입니다." : "연출 줄이기를 껐어요.";
});
ui.fullscreenBtn.addEventListener("click", () => toggleFullscreen());
document.addEventListener("fullscreenchange", () => syncFullscreenBtn());

ui.exportCsvBtn.addEventListener("click", () => {
  const ok = downloadTextFile(`dalbit-pungmul-records-${dateStamp()}.csv`, "\uFEFF" + buildRecordsCsv(), "text/csv;charset=utf-8");
  ui.recordIoStatus.textContent = ok ? "기록 CSV 파일을 내보냈어요. (다운로드 폴더 확인)" : "파일을 만들 수 없어요.";
});
ui.exportJsonBtn.addEventListener("click", () => {
  const ok = downloadTextFile(`dalbit-pungmul-backup-${dateStamp()}.json`, buildBackupJson(), "application/json");
  ui.recordIoStatus.textContent = ok ? "백업 JSON 파일을 내보냈어요. 새 기기에서 'JSON 복원'으로 불러올 수 있어요." : "파일을 만들 수 없어요.";
});
ui.importJsonFile.addEventListener("change", async () => {
  const f = ui.importJsonFile.files && ui.importJsonFile.files[0];
  if (!f) return;
  try {
    const text = await f.text();
    const ok = importBackupFromText(text);
    if (ok) {
      renderSettings();
      renderSelect();
      ui.recordIoStatus.textContent = "백업을 복원했어요. 기록·설정·커스텀 채보가 되살아났습니다.";
      ui.live.textContent = "백업을 복원했습니다.";
    } else {
      ui.recordIoStatus.textContent = "복원하지 못했어요. 달빛 풍물단 백업 JSON 파일인지 확인해 주세요.";
    }
  } catch {
    ui.recordIoStatus.textContent = "파일을 읽지 못했어요.";
  } finally {
    ui.importJsonFile.value = "";
  }
});

ui.resetAllBtn.addEventListener("click", () => handleResetAll());
ui.resetAllBtn.addEventListener("blur", () => {
  if (ui.resetAllBtn.dataset.armed === "1") disarmResetAll();
});

ui.tutorialCloseBtn.addEventListener("click", () => closeModal());
ui.tutorialScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.tutorialScreen) closeModal();
});

ui.practiceStart.addEventListener("change", () => {
  if (Number(ui.practiceStart.value) > Number(ui.practiceEnd.value)) ui.practiceEnd.value = ui.practiceStart.value;
  updatePracticeRangeChip();
});
ui.practiceEnd.addEventListener("change", () => {
  if (Number(ui.practiceEnd.value) < Number(ui.practiceStart.value)) ui.practiceStart.value = ui.practiceEnd.value;
  updatePracticeRangeChip();
});
ui.practiceRateBtns.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  ui.practiceRateBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  ui.live.textContent = `연습 속도 ${btn.dataset.rate}배.`;
});
ui.practiceHandBtns.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  ui.practiceHandBtns.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  ui.live.textContent = btn.dataset.hand === "both" ? "양손 연습." : btn.dataset.hand === "left" ? "왼손만 연습합니다. 꽹과리·징 레인만 나와요." : "오른손만 연습합니다. 장구·북 레인만 나와요.";
});
ui.practiceStartBtn.addEventListener("click", () => startPracticeFromModal());
ui.practiceCloseBtn.addEventListener("click", () => closeModal());
ui.practiceScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.practiceScreen) closeModal();
});

ui.learnList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-groove]");
  if (!btn) return;
  const g = btn.dataset.groove;
  const info = engine.previewInfo();
  if (engine.isPreviewing() && info.id === "groove-" + g) {
    engine.stopPreview();
    syncLearnButtons();
    ui.live.textContent = "장단 듣기를 멈췄어요.";
    return;
  }
  engine.ensure();
  engine.playGroovePreview(g, Number(btn.dataset.bpm) || 96, {
    onEnd: () => {
      syncLearnButtons();
    },
  });
  syncLearnButtons();
  const card = btn.closest(".learn-card");
  const name = card ? card.querySelector("strong").textContent : "장단";
  ui.live.textContent = `${name} 장단을 들려 드려요.`;
});
ui.learnCloseBtn.addEventListener("click", () => closeModal());
ui.learnScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.learnScreen) closeModal();
});

ui.customRecordBtn.addEventListener("click", () => {
  engine.ensure();
  startCustomRecord();
});
ui.customPads.addEventListener("pointerdown", (e) => {
  const pad = e.target.closest(".pad-btn");
  if (!pad) return;
  e.preventDefault();
  customTap(Number(pad.dataset.lane), eventPerf(e));
});
ui.customSaveBtn.addEventListener("click", () => saveCustomDraft());
ui.customCloseBtn.addEventListener("click", () => closeModal());
ui.customScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.customScreen) closeModal();
});
ui.customList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const id = btn.dataset.id;
  const chart = (save.customCharts || []).find((c) => c.id === id);
  if (!chart) return;
  if (btn.dataset.act === "play") {
    startSong(buildCustomSong(chart), { custom: true });
  } else if (btn.dataset.act === "del") {
    save.customCharts = (save.customCharts || []).filter((c) => c.id !== id);
    saveNow();
    renderCustomList();
    ui.customIoStatus.textContent = `「${chart.title}」을 삭제했어요.`;
    ui.live.textContent = `커스텀 채보 「${chart.title}」을 삭제했어요.`;
  }
});
ui.customExportBtn.addEventListener("click", () => {
  const charts = save.customCharts || [];
  const payload = JSON.stringify({ app: "dalbit-pungmul", type: "custom-charts", version: 1, exportedAt: new Date().toISOString(), charts }, null, 2);
  const ok = downloadTextFile(`dalbit-pungmul-custom-charts-${dateStamp()}.json`, payload, "application/json");
  ui.customIoStatus.textContent = ok ? `커스텀 채보 ${charts.length}개를 JSON 파일로 내보냈어요.` : "파일을 만들 수 없어요.";
});
ui.customImportFile.addEventListener("change", async () => {
  const f = ui.customImportFile.files && ui.customImportFile.files[0];
  if (!f) return;
  try {
    const text = await f.text();
    const res = importCustomChartsFromText(text);
    if (res.ok) {
      renderCustomList();
      ui.customIoStatus.textContent = `커스텀 채보 ${res.added}개를 불러왔어요.`;
      ui.live.textContent = `커스텀 채보 ${res.added}개를 불러왔습니다.`;
    } else {
      ui.customIoStatus.textContent = "불러오지 못했어요. 내보낸 커스텀 채보 JSON 파일인지 확인해 주세요.";
    }
  } catch {
    ui.customIoStatus.textContent = "파일을 읽지 못했어요.";
  } finally {
    ui.customImportFile.value = "";
  }
});

window.addEventListener("resize", resize);
if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && scene === "playing") pauseGame();
});

// PWA: 오프라인에서도 실행할 수 있도록 서비스 워커 등록
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// ---------------------------------------------------------------------------
// 테스트 훅 & 디버그
// ---------------------------------------------------------------------------
window.__OHMYGAME_PLAYTEST__ = () => {
  const P = play;
  return {
    scene,
    modal,
    song: P ? P.song.id : null,
    difficulty: P ? P.difficulty : null,
    practice: P && P.practice ? { ...P.practice } : null,
    custom: P ? !!P.custom : false,
    coop: P ? !!P.coop : false,
    now: P ? Math.round((P.now || 0) * 100) / 100 : 0,
    score: P ? P.score : 0,
    combo: P ? P.combo : 0,
    maxCombo: P ? P.maxCombo : 0,
    accuracy: P ? Math.round((P.doneUnits > 0 ? accuracyOf(P.weightSum, P.doneUnits) : 100) * 10) / 10 : 0,
    counts: P ? { ...P.counts } : null,
    doneUnits: P ? P.doneUnits : 0,
    totalUnits: P ? P.totalUnits : 0,
    notes: P ? P.notes.length : 0,
    pending: P ? P.notes.reduce((n, x) => n + (x.state === "pending" ? 1 : 0), 0) : 0,
    holding: P ? P.holding.size : 0,
    approach: P ? P.approach : 0,
    offsetMs: save.settings.offsetMs,
    speed: save.settings.speed,
    uiDifficulty: save.settings.uiDifficulty,
    keys: save.settings.keys.slice(),
    keyLabels: keyLabels.slice(),
    volumes: { ...save.settings.volumes },
    noteSymbols: !!save.settings.noteSymbols,
    reduceFx: !!save.settings.reduceFx,
    tutorialSeen: !!save.settings.tutorialSeen,
    selectIndex,
    selectId: SONGS[selectIndex] ? SONGS[selectIndex].id : null,
    sort: selectSort,
    coopSelected: selectCoop,
    previewOn: engine.isPreviewing(),
    previewId: engine.previewInfo().id,
    resultsMode: results.mode,
    resultsNext: results.nextSong ? results.nextSong.id : null,
    resultsPractice: !!results.practice,
    resultsCustom: !!results.custom,
    primaryLabel: ui.primaryLabel.textContent,
    primarySub: ui.primarySub.hidden ? "" : ui.primarySub.textContent,
    retryHidden: ui.retryBtn.hidden,
    retryLabel: ui.retryBtn.textContent,
    rank: ui.rankBadge.textContent,
    finalAccuracy: ui.finalAccuracy.textContent,
    finalBest: ui.finalBest.textContent,
    resultsMeta: ui.resultsMeta.textContent,
    badges: { record: !ui.recordBadge.hidden, perfect: !ui.perfectBadge.hidden, allPerfect: !ui.allPerfectBadge.hidden },
    timing: {
      hidden: ui.timingBox.hidden,
      text: ui.timingText.textContent,
      applyHidden: ui.applyOffsetBtn.hidden,
      applyOffset: !ui.applyOffsetBtn.hidden && ui.applyOffsetBtn.dataset.offset ? Number(ui.applyOffsetBtn.dataset.offset) : null,
    },
    weak: {
      hidden: ui.weakBox.hidden,
      text: ui.weakText.textContent,
      start: results.weak ? results.weak.start : null,
      end: results.weak ? results.weak.end : null,
    },
    unlockNote: ui.unlockNote.hidden ? "" : ui.unlockNote.textContent,
    customCharts: (save.customCharts || []).length,
    customDraft: customRecState && customRecState.active ? customRecState.events.length : customDraftEvents.length,
    recording: !!(customRecState && customRecState.active),
    titleRank: ui.titleRankTitle.textContent,
    titleCollected: ui.titleCollected.textContent,
    stars: totalStars(),
    unlocked: unlockedCount(),
    guardPushed,
    audio: engine.debugState(),
    calActive: !!(cal && cal.active),
    width: W,
    height: H,
    field: playField ? { x: playField.x, y: playField.y, w: playField.w, judgeY: Math.round(playField.judgeY), r: Math.round(playField.r * 10) / 10, laneW: Math.round(playField.laneW * 10) / 10 } : null,
  };
};

if (new URLSearchParams(location.search).has("debug")) {
  window.__DALBIT_DEBUG__ = {
    start: (idx = 0, opts = {}) => {
      selectIndex = clamp(idx | 0, 0, SONGS.length - 1);
      const diff = DIFFICULTIES[opts.difficulty] ? opts.difficulty : save.settings.uiDifficulty;
      if (!opts.practice) save.settings.uiDifficulty = diff;
      startSong(SONGS[selectIndex], { difficulty: diff, coop: !!opts.coop, practice: opts.practice || null });
    },
    select: (idx) => showSelect(idx),
    home: () => goHome(),
    pause: () => pauseGame(),
    resume: () => resumeGame(),
    finish: () => finishSong(),
    // 테스트용: 남은 노트를 '참 잘함'으로 처리한 뒤 곡을 끝냅니다.
    // opts.weakBar(마디 인덱스)를 주면 그 마디 노트를 모두 놓침 처리하고, opts.biasMs만큼 판정 방향을 흉내 냅니다.
    clearNow: (opts = {}) => {
      if (!play) return;
      const P = play;
      const weakBar = Number.isInteger(opts.weakBar) ? opts.weakBar : -1;
      const biasMs = Number(opts.biasMs) || 0;
      for (const n of P.notes) {
        if (n.state === "done") continue;
        const wasHolding = n.state === "holding";
        if (wasHolding) {
          P.holding.delete(n.id);
          if (n.source !== undefined) P.holdBySource.delete(n.source);
        }
        n.state = "done";
        if (weakBar >= 0 && n.bar === weakBar) {
          addMissUnits(wasHolding ? 1 : n.type === "hold" ? 2 : 1, n.lane, n.bar);
          continue;
        }
        if (wasHolding) {
          registerHit("perfect", n.lane, { bar: n.bar, silent: true });
        } else if (n.type === "hold") {
          registerHit("perfect", n.lane, { bar: n.bar, diff: biasMs / 1000, silent: true });
          registerHit("perfect", n.lane, { bar: n.bar, silent: true });
        } else {
          registerHit("perfect", n.lane, { bar: n.bar, diff: biasMs / 1000, silent: true });
        }
      }
      finishSong();
    },
    settings: () => openSettings(),
    closeModal: () => closeModal(),
    tutorial: (firstRun) => openTutorial({ firstRun: !!firstRun }),
    learn: () => openLearn(),
    custom: () => openCustom(),
    startCustomRecord: () => startCustomRecord(),
    customTap: (lane) => customTap(clamp(lane | 0, 0, 3), performance.now()),
    finishCustomRecord: () => finishCustomRecord(),
    saveCustom: () => saveCustomDraft(),
    practice: (idx, opts) => openPractice(idx === undefined ? selectIndex : idx, opts || {}),
    startPractice: () => startPracticeFromModal(),
    setDiff: (d) => {
      if (DIFFICULTIES[d]) {
        save.settings.uiDifficulty = d;
        saveNow();
        if (scene === "select") renderSelect();
      }
    },
    setCoop: (v) => {
      selectCoop = !!v;
      if (scene === "select") renderSelect();
    },
    setSort: (sv) => {
      selectSort = sv === "recent" ? "recent" : "difficulty";
      if (scene === "select") renderSelect();
    },
    preview: () => togglePreviewSelected(),
    weekly: () => {
      const w = weeklyChallenge();
      return { song: w.song.id, songIdx: w.songIdx, difficulty: w.difficulty, week: w.week };
    },
    applyOffset: () => ui.applyOffsetBtn.click(),
    practiceWeak: () => ui.practiceWeakBtn.click(),
    exportCsv: () => ui.exportCsvBtn.click(),
    exportJson: () => ui.exportJsonBtn.click(),
    importSave: (data) => {
      const ok = importBackupFromText(typeof data === "string" ? data : JSON.stringify(data));
      if (ok) {
        if (scene === "select") renderSelect();
        if (modal === "settings") renderSettings();
        syncKeyHints();
        syncPadLabels();
      }
      return ok;
    },
    importCustom: (data) => {
      const res = importCustomChartsFromText(typeof data === "string" ? data : JSON.stringify(data));
      if (modal === "custom") renderCustomList();
      return res;
    },
    csv: () => buildRecordsCsv(),
    backup: () => buildBackupJson(),
    save: () => JSON.parse(JSON.stringify(save)),
    calibration: () => startCalibration(),
    calTap: () => calTap(),
    setOffset: (ms) => setOffset(ms),
    setSpeed: (sp) => {
      if (SPEEDS[sp]) {
        save.settings.speed = sp;
        saveNow();
      }
    },
    unlockAll: () => {
      for (const song of SONGS) {
        if (!save.songs[song.id]) save.songs[song.id] = { easy: emptyRec(), normal: emptyRec(), hard: emptyRec() };
        for (const d of DIFF_KEYS) {
          const r = save.songs[song.id][d];
          if (!r.cleared) {
            save.songs[song.id][d] = { ...r, rank: "C", accuracy: 80, score: 1000, maxCombo: 10, stars: 1, cleared: true, fullCombo: false, plays: Math.max(1, r.plays) };
          }
        }
      }
      saveNow();
      updateTitleProgress();
      if (scene === "select") renderSelect();
    },
    resetSave: () => {
      save = defaultSave();
      saveNow();
      rebuildKeys();
      applyVolumes();
      updateTitleProgress();
      syncKeyHints();
      syncPadLabels();
      if (scene === "select") renderSelect();
    },
    notes: () =>
      play
        ? play.notes.map((n) => ({ id: n.id, lane: n.lane, bar: n.bar, time: Math.round(n.time * 1000) / 1000, type: n.type, tail: Math.round(n.tail * 1000) / 1000, state: n.state }))
        : [],
    audio: () => engine.debugState(),
    // 자동 연주: 실제 pressLane/releaseSource 경로를 그대로 사용해 한 곡을 끝까지 진행
    auto: (opts = {}) => {
      const leadMs = opts.leadMs ?? 0;
      const timer = setInterval(() => {
        if (scene !== "playing" || !play) return;
        const P = play;
        const perf = performance.now() + leadMs;
        const tSong = engine.rawSongTime(perf, P.t0) + save.settings.offsetMs / 1000;
        if (tSong < -0.15) return;
        for (const n of P.notes) {
          if (n.state === "pending" && Math.abs(tSong - n.time) <= 0.011 && tSong - n.time >= -0.03) {
            pressLane(n.lane, "auto" + n.id, perf);
          } else if (n.state === "holding" && tSong >= n.tail - 0.03) {
            releaseSource("auto" + n.id, perf);
          }
        }
      }, 7);
      return () => clearInterval(timer);
    },
  };
}

rebuildKeys();
applyVolumes();
syncMuteButton();
syncKeyHints();
syncPadLabels();
updateTitleProgress();
resize();
syncOverlays();
last = performance.now();
requestAnimationFrame(frame);
