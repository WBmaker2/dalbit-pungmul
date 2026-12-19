// 달빛 풍물단 — Moonlit Pungmul Rhythm
// Canvas 2D + WebAudio only. No external image or sound assets.
//
// 조작: 떨어지는 노트가 판정선에 닿을 때 4개 레인을 터치·클릭하거나 키보드 D F J K로 두드립니다.
//       곡을 끝까지 치면 정확도에 따라 S/A/B/C 랭크와 별 1~3개가 주어지고, 클리어하면 다음 곡이 열립니다.
// 키보드: D F J K 레인, Space/Enter 확인, Esc/P 일시정지, Esc 닫기·돌아가기, M 소리, ↑ ↓ 곡 선택.

import { SONGS, compileChart, songLengthSec } from "./songs.js";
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
  startBtn: $("start-btn"),
  settingsBtn: $("settings-btn"),
  updatesBtn: $("updates-btn"),
  selectScreen: $("select-screen"),
  selectList: $("select-list"),
  selectStartBtn: $("select-start-btn"),
  selectStartLabel: $("select-start-label"),
  selectSettingsBtn: $("select-settings-btn"),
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
  rankBadge: $("rank-badge"),
  finalAccuracy: $("final-accuracy"),
  finalBest: $("final-best"),
  resultStars: $("result-stars"),
  finalScore: $("final-score"),
  recordBadge: $("record-badge"),
  statCombo: $("stat-combo"),
  statPerfect: $("stat-perfect"),
  statMiss: $("stat-miss"),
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
  settingsCloseBtn: $("settings-close-btn"),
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
const KEY_LANES = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
const KEY_LABELS = ["D", "F", "J", "K"];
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
// Save data (localStorage)
// ---------------------------------------------------------------------------
function defaultSave() {
  return { songs: {}, settings: { speed: "normal", offsetMs: 0 } };
}
function sanitizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  if (raw.songs && typeof raw.songs === "object") {
    for (const song of SONGS) {
      const r = raw.songs[song.id];
      if (!r || typeof r !== "object") continue;
      const rank = ["S", "A", "B", "C", "D", "none"].includes(r.rank) ? r.rank : "none";
      base.songs[song.id] = {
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
  }
  const s = raw.settings || {};
  base.settings.speed = SPEEDS[s.speed] ? s.speed : "normal";
  const off = Number(s.offsetMs);
  base.settings.offsetMs = Number.isFinite(off) ? clamp(Math.round(off / 5) * 5, -250, 250) : 0;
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
const EMPTY_REC = { rank: "none", accuracy: 0, score: 0, maxCombo: 0, stars: 0, cleared: false, fullCombo: false, plays: 0 };
function songRecord(song) {
  return save.songs[song.id] || EMPTY_REC;
}
function isUnlocked(idx) {
  return idx === 0 || songRecord(SONGS[idx - 1]).cleared;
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
function totalStars() {
  return SONGS.reduce((s, song) => s + songRecord(song).stars, 0);
}

// 미리 채보를 컴파일해 둡니다 (곡 데이터는 불변).
const SONG_NOTES = new Map(SONGS.map((song) => [song.id, compileChart(song)]));

// ---------------------------------------------------------------------------
// Audio engine & mute
// ---------------------------------------------------------------------------
const engine = createAudioEngine();
engine.setMuted(readStore(MUTE_KEY, "0") === "1");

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
let modal = null; // null | "settings" | "updates"
let modalReturn = null;
let play = null;
let selectIndex = 0;
let resultAt = 0;
let cal = null;

let backdropCanvas = null;
let backdropKey = "";
let playField = null;
let attractField = null;
let hudCache = { score: -1, acc: "", progress: -1 };
let results = { mode: "replay", nextSong: null }; // 결과 화면 기본 동작: "next" | "retry" | "replay"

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
  drawInstrument(ctx, lane, cx, cy + 0.5, h * 0.3, { simple: true });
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
    // 상모 리본: 콤보가 오를수록 빠르고 넓게 원을 그리며 돈다
    ctx.save();
    ctx.translate(cx, y);
    const spinT = prefersReducedMotion ? 0.4 : 1;
    ctx.rotate(t * spinT * (2.6 + Math.min(P.combo, 40) * 0.2));
    const rr = baseSize * 1.16;
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const rad = rr + k * baseSize * 0.22;
      const a0 = k * Math.PI + 0.25;
      const a1 = a0 + Math.PI * 0.82;
      ctx.strokeStyle = k === 0 ? "rgba(255, 209, 102, 0.62)" : "rgba(255, 138, 122, 0.55)";
      ctx.lineWidth = baseSize * 0.1;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a0, a1);
      ctx.stroke();
      ctx.fillStyle = k === 0 ? "rgba(255, 224, 138, 0.86)" : "rgba(255, 160, 140, 0.82)";
      ctx.beginPath();
      ctx.arc(Math.cos(a1) * rad, Math.sin(a1) * rad, baseSize * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
    drawReceptor(f, lane, laneCenter(f, lane), flash, P.ring[lane], held, !isCoarse, KEY_LABELS[lane], pressed);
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
    const r = songRecord(song);
    if (r.cleared && (!best || r.accuracy > best.accuracy)) best = { rank: r.rank, accuracy: r.accuracy };
  }
  ui.titleBest.textContent = best ? `${best.rank} · ${formatAccuracy(best.accuracy)}` : "아직 기록이 없어요";
  ui.titleCollected.textContent = `해금한 곡 ${unlockedCount()}/${SONGS.length} · 별 ${totalStars()}/${SONGS.length * 3}`;
}

// ---------------------------------------------------------------------------
// 곡 선택
// ---------------------------------------------------------------------------
function renderSelect() {
  ui.selectList.innerHTML = "";
  SONGS.forEach((song, idx) => {
    const unlocked = isUnlocked(idx);
    const rec = songRecord(song);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-card" + (idx === selectIndex ? " selected" : "") + (unlocked ? "" : " locked");
    btn.dataset.idx = String(idx);
    btn.setAttribute("aria-pressed", String(idx === selectIndex));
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
        ? `<span class="song-best${rec.rank === "S" || rec.rank === "A" ? " gold" : ""}">최고 ${formatAccuracy(rec.accuracy)}</span>`
        : `<span class="song-best">아직 클리어 전</span>`;
    }
    const stateText = unlocked
      ? rec.cleared
        ? `최고 랭크 ${rec.rank}, 정확도 ${formatAccuracy(rec.accuracy)}, 별 ${rec.stars}개`
        : "아직 클리어 전"
      : "잠김. 이전 곡을 클리어하면 열려요";
    btn.setAttribute("aria-label", `${song.title}, ${song.difficultyLabel} 난이도, ${song.bpm} BPM, ${stateText}`);
    const shortJangdan = song.jangdan.replace("에서 영감", "");
    btn.innerHTML = `${rankHtml}
      <span class="song-main">
        <span class="song-title">${song.title}</span>
        <span class="song-meta">${shortJangdan} · ${song.bpm} BPM · ${len} · ${song.difficultyLabel}</span>
      </span>
      <span class="song-side">
        <span class="song-stars" aria-hidden="true">${starsHtml}</span>
        ${bestHtml}
      </span>`;
    ui.selectList.append(btn);
  });
  updateSelectStart();
}

function updateSelectStart() {
  const song = SONGS[selectIndex];
  const label = `「${song.title}」 공연 시작`;
  ui.selectStartLabel.textContent = label;
  ui.selectStartBtn.setAttribute("aria-label", label);
}

function selectSong(idx) {
  if (idx < 0 || idx >= SONGS.length || !isUnlocked(idx) || idx === selectIndex) return;
  selectIndex = idx;
  [...ui.selectList.children].forEach((el, i) => {
    el.classList.toggle("selected", i === selectIndex);
    el.setAttribute("aria-pressed", String(i === selectIndex));
  });
  updateSelectStart();
  ui.live.textContent = `${SONGS[idx].title} 선택됨. Enter나 공연 시작 버튼으로 시작하세요.`;
}

function moveSelection(dir) {
  for (let step = 1; step <= SONGS.length; step++) {
    const ni = mod(selectIndex + dir * step, SONGS.length);
    if (isUnlocked(ni)) {
      selectSong(ni);
      break;
    }
  }
}

function showSelect(preferIdx) {
  modal = null;
  play = null;
  scene = "select";
  selectIndex = Number.isInteger(preferIdx) && isUnlocked(preferIdx) ? preferIdx : highestUnlockedIndex();
  renderSelect();
  syncOverlays();
  computeLayout();
  engine.startMenu();
  blurActive();
  focusLater(ui.selectStartBtn, () => scene === "select" && !modal);
  ui.live.textContent = `곡 선택 화면. ${SONGS[selectIndex].title}이 선택되어 있습니다.`;
}

function startSelectedSong() {
  if (!isUnlocked(selectIndex)) return;
  startSong(SONGS[selectIndex]);
}

// ---------------------------------------------------------------------------
// 플레이 진행
// ---------------------------------------------------------------------------
function startSong(song) {
  modal = null;
  blurActive();
  engine.resumeAudio();
  const info = engine.beginSong(song, { leadInBeats: 4, delay: 0.5 });
  if (!info) {
    ui.live.textContent = "오디오를 시작할 수 없어요. 브라우저 설정을 확인해 주세요.";
    return;
  }
  const notes = SONG_NOTES.get(song.id).map((n) => ({ ...n, state: "pending", judge: null, source: null }));
  const totalUnits = countUnits(notes);
  const approach = (SPEEDS[save.settings.speed] || SPEEDS.normal).approach;
  play = {
    song,
    idx: SONGS.indexOf(song),
    notes,
    totalUnits,
    totalSec: songLengthSec(song),
    t0: info.t0,
    countStart: info.countStart,
    beat: info.beat,
    barLen: info.barLen,
    approach,
    now: engine.heardTime() - info.t0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboPop: 0,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
    weightSum: 0,
    doneUnits: 0,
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
  ui.hudJangdan.textContent = `${song.jangdan} · ${song.bpm} BPM`;
  scene = "playing";
  syncOverlays();
  computeLayout();
  updateHud(true);
  ui.live.textContent = `${song.title} 공연 시작! 잠시 후 네 번의 박자가 울리면 레인을 두드려요.`;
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
  P.flash[lane] = 1;
  P.ring[lane] = 0;
  P.judge = { key, age: 0 };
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
  registerHit(key, lane);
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

function addMissUnits(count, lane) {
  const P = play;
  P.counts.miss += count;
  P.doneUnits += count;
  P.combo = 0;
  if (lane >= 0) P.flash[lane] = 0;
}

function completeHold(n) {
  const P = play;
  if (!P || n.state !== "holding") return;
  n.state = "done";
  P.holding.delete(n.id);
  if (n.source !== undefined) P.holdBySource.delete(n.source);
  registerHit("perfect", n.lane);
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
    addMissUnits(1, n.lane);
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
        if (n.type === "hold") {
          addMissUnits(2, n.lane);
        } else {
          addMissUnits(1, n.lane);
        }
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

function finishSong() {
  const P = play;
  if (!P || P.finished) return;
  P.finished = true;
  const song = P.song;
  const remaining = P.totalUnits - P.doneUnits;
  if (remaining > 0) {
    P.counts.miss += remaining;
    P.doneUnits = P.totalUnits;
  }
  const accuracy = accuracyOf(P.weightSum, P.totalUnits);
  const rank = rankFor(accuracy);
  const cleared = isClearedRank(rank);
  const misses = P.counts.miss;
  const fullCombo = misses === 0;
  const stars = starsFor(accuracy, misses, cleared);
  const score = P.score;

  const prev = songRecord(song);
  const wasCleared = !!prev.cleared;
  const newRecord = cleared && (score > prev.score || accuracy > prev.accuracy + 1e-6 || !wasCleared);
  // 클리어하지 못한 판은 최고 기록을 갱신하지 않고 도전 횟수만 올립니다.
  const nextRec = cleared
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
  save.songs[song.id] = nextRec;
  saveNow();
  const nextSong = SONGS[P.idx + 1] || null;
  const newlyUnlocked = cleared && !wasCleared && !!nextSong;
  engine.endSong();

  // 결과 화면 기본 동작: 다음 곡이 열려 있으면 '다음 곡 도전', 아니면 '다시 도전'/'한 번 더'
  const nextUnlocked = !!nextSong && isUnlocked(P.idx + 1);
  const clearedLast = cleared && P.idx === SONGS.length - 1;
  let mode;
  let primaryText;
  let primarySubText = "";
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
  results = { mode, nextSong: mode === "next" ? nextSong : null };
  ui.primaryLabel.textContent = primaryText;
  ui.primarySub.hidden = !primarySubText;
  ui.primarySub.textContent = primarySubText;
  ui.primaryBtn.setAttribute("aria-label", mode === "next" ? `다음 곡 도전: ${nextSong.title}` : primaryText);
  ui.primaryBtn.title = mode === "next" ? `곡 선택을 거치지 않고 바로 ${nextSong.title}에 도전합니다` : "";
  ui.retryBtn.hidden = mode !== "next";
  ui.retryBtn.textContent = cleared ? "한 번 더" : "다시 도전";
  ui.retryBtn.setAttribute("aria-label", cleared ? "이 곡을 한 번 더 공연" : "이 곡에 다시 도전");

  ui.resultsEyebrow.textContent = cleared ? "공연 완료!" : "조금만 더!";
  ui.resultsTitle.textContent = song.title;
  ui.rankBadge.dataset.rank = rank;
  ui.rankBadge.textContent = rank;
  ui.rankBadge.setAttribute("aria-label", `랭크 ${rank}`);
  ui.finalAccuracy.textContent = `정확도 ${formatAccuracy(accuracy)}`;
  ui.finalBest.textContent = nextRec.cleared
    ? `최고 기록 ${fmt(nextRec.score)}점 · ${formatAccuracy(nextRec.accuracy)}`
    : "아직 클리어 기록이 없어요";
  ui.finalScore.textContent = fmt(score);
  ui.recordBadge.hidden = !newRecord;
  ui.statCombo.textContent = `×${P.maxCombo}`;
  ui.statPerfect.textContent = `${P.counts.perfect}개`;
  ui.statMiss.textContent = `${misses}개`;
  ui.unlockNote.hidden = !(newlyUnlocked || clearedLast);
  ui.unlockNote.classList.toggle("final", clearedLast);
  if (newlyUnlocked) ui.unlockNote.textContent = `다음 곡 「${nextSong.title}」이 열렸어요!`;
  else if (clearedLast) ui.unlockNote.textContent = "5곡을 모두 클리어했어요! 달빛 풍물단의 전설이 되었어요!";
  ui.resultsKeyhint.textContent = mode === "next" ? "Enter 다음 곡 도전 · R 한 번 더" : `Enter로 ${mode === "retry" ? "다시 도전" : "한 번 더"}`;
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
  syncOverlays();
  focusLater(ui.primaryBtn, () => scene === "results" && !modal);
  ui.live.textContent = `공연 종료. ${song.title}, 정확도 ${formatAccuracy(accuracy)}, 랭크 ${rank}, 점수 ${fmt(score)}점. ${newRecord ? "새 최고 기록입니다. " : ""}${newlyUnlocked ? `다음 곡 ${nextSong.title}이 열렸습니다. ` : ""}${mode === "next" ? `다음 곡 도전 버튼으로 ${nextSong.title}에 바로 도전할 수 있습니다.` : ""}`;
}

/** 결과 화면의 기본 버튼 동작: 다음 곡이 열려 있으면 다음 곡, 아니면 현재 곡 다시 도전 */
function primaryAction() {
  if (!play) return;
  if (results.mode === "next" && results.nextSong) startSong(results.nextSong);
  else startSong(play.song);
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

function goHome() {
  if (modal) closeModal();
  modal = null;
  engine.resumeAudio();
  engine.stopMenu();
  engine.endSong();
  play = null;
  scene = "title";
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
  if (!(cal && cal.active)) resetCalUi();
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
  engine.ensure();
  renderSettings();
  syncOverlays();
  focusLater(ui.settingsCloseBtn, () => modal === "settings");
}

function openUpdates() {
  if (modal) return;
  modalReturn = document.activeElement && document.activeElement.tagName === "BUTTON" ? document.activeElement : ui.updatesBtn;
  modal = "updates";
  syncOverlays();
  focusLater(ui.updatesCloseBtn, () => modal === "updates");
}

function closeModal() {
  if (!modal) return;
  if (cal && cal.active) {
    cal.active = false;
    resetCalUi();
  }
  cal = null;
  const was = modal;
  modal = null;
  if (was === "settings" && scene === "select") engine.startMenu();
  const back = modalReturn;
  modalReturn = null;
  syncOverlays();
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
window.addEventListener("keydown", (e) => {
  const c = e.code;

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
      if (!e.repeat) showSelect();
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
    const lane = KEY_LANES[c];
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
      if (performance.now() - resultAt > 350 && play) startSong(play.song);
      return;
    }
    if (c === "Escape" && !e.repeat) {
      const idx = play ? play.idx : -1;
      e.preventDefault();
      showSelect(idx);
    }
    return;
  }
});

window.addEventListener("keyup", (e) => {
  const lane = KEY_LANES[e.code];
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
ui.startBtn.addEventListener("click", () => {
  engine.ensure();
  showSelect();
});
ui.settingsBtn.addEventListener("click", () => openSettings());
ui.updatesBtn.addEventListener("click", () => openUpdates());
ui.updatesCloseBtn.addEventListener("click", () => closeModal());
ui.updatesScreen.addEventListener("pointerdown", (e) => {
  if (e.target === ui.updatesScreen) closeModal();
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
ui.resumeBtn.addEventListener("click", () => resumeGame());
ui.restartPauseBtn.addEventListener("click", () => {
  const s = play && play.song;
  if (s) startSong(s);
});
ui.selectPauseBtn.addEventListener("click", () => {
  const idx = play ? play.idx : -1;
  engine.resumeAudio();
  engine.endSong();
  showSelect(idx);
});
ui.quitPauseBtn.addEventListener("click", () => goHome());
ui.primaryBtn.addEventListener("click", () => primaryAction());
ui.retryBtn.addEventListener("click", () => {
  if (play) startSong(play.song);
});
ui.selectResultsBtn.addEventListener("click", () => {
  const idx = play ? play.idx : -1;
  showSelect(idx);
});
ui.homeResultsBtn.addEventListener("click", () => goHome());
ui.pauseBtn.addEventListener("click", () => pauseGame());
ui.muteBtn.addEventListener("click", () => toggleMute());

window.addEventListener("resize", resize);
if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && scene === "playing") pauseGame();
});

// ---------------------------------------------------------------------------
// 테스트 훅 & 디버그
// ---------------------------------------------------------------------------
window.__OHMYGAME_PLAYTEST__ = () => {
  const P = play;
  return {
    scene,
    modal,
    song: P ? P.song.id : null,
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
    selectIndex,
    selectId: SONGS[selectIndex] ? SONGS[selectIndex].id : null,
    resultsMode: results.mode,
    resultsNext: results.nextSong ? results.nextSong.id : null,
    primaryLabel: ui.primaryLabel.textContent,
    primarySub: ui.primarySub.hidden ? "" : ui.primarySub.textContent,
    retryHidden: ui.retryBtn.hidden,
    retryLabel: ui.retryBtn.textContent,
    stars: totalStars(),
    unlocked: unlockedCount(),
    audio: engine.debugState(),
    calActive: !!(cal && cal.active),
    width: W,
    height: H,
    field: playField ? { x: playField.x, y: playField.y, w: playField.w, judgeY: Math.round(playField.judgeY), r: Math.round(playField.r * 10) / 10, laneW: Math.round(playField.laneW * 10) / 10 } : null,
  };
};

if (new URLSearchParams(location.search).has("debug")) {
  window.__DALBIT_DEBUG__ = {
    start: (idx = 0) => {
      selectIndex = clamp(idx | 0, 0, SONGS.length - 1);
      startSelectedSong();
    },
    select: (idx) => showSelect(idx),
    home: () => goHome(),
    pause: () => pauseGame(),
    resume: () => resumeGame(),
    finish: () => finishSong(),
    // 테스트용: 남은 노트를 모두 '참 잘함'으로 처리한 뒤 곡을 끝냅니다.
    clearNow: () => {
      if (!play) return;
      const P = play;
      let added = 0;
      for (const n of P.notes) {
        if (n.state === "done") continue;
        const units = n.state === "holding" ? 1 : n.type === "hold" ? 2 : 1;
        if (n.state === "holding") {
          P.holding.delete(n.id);
          if (n.source !== undefined) P.holdBySource.delete(n.source);
        }
        n.state = "done";
        P.counts.perfect += units;
        P.weightSum += units;
        P.doneUnits += units;
        P.combo += units;
        added += units;
        if (P.combo > P.maxCombo) P.maxCombo = P.combo;
      }
      P.score += Math.round(100 * added * 1.25);
      finishSong();
    },
    settings: () => openSettings(),
    closeModal: () => closeModal(),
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
      SONGS.forEach((s) => {
        if (!songRecord(s).cleared) {
          save.songs[s.id] = { ...songRecord(s), rank: "C", accuracy: 80, score: 1000, maxCombo: 10, stars: 1, cleared: true, fullCombo: false, plays: 1 };
        }
      });
      saveNow();
      updateTitleProgress();
      if (scene === "select") renderSelect();
    },
    resetSave: () => {
      save = defaultSave();
      saveNow();
      updateTitleProgress();
      if (scene === "select") renderSelect();
    },
    notes: () =>
      play
        ? play.notes.map((n) => ({ id: n.id, lane: n.lane, time: Math.round(n.time * 1000) / 1000, type: n.type, tail: Math.round(n.tail * 1000) / 1000, state: n.state }))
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

syncMuteButton();
updateTitleProgress();
resize();
syncOverlays();
last = performance.now();
requestAnimationFrame(frame);
