// 달빛 풍물단 — WebAudio 엔진 (악기 합성 + 반주 스케줄 + 판정용 시계)
// 외부 음원 파일 없이 꽹과리·징·장구·북·가야금·베이스·아르페지오를 모두 합성합니다.

import { CHORDS, GROOVES, noteFreq } from "./songs.js";

const VOLUME = 0.9;
const SONG_GAIN = 0.9;
const MENU_GAIN = 1.1;

// ---------------------------------------------------------------------------
// 기본 합성 도우미
// ---------------------------------------------------------------------------
function tone(ctx, out, type, freq, when, peak, attack, decay, freqEnd) {
  if (!(peak > 0)) return;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, when);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + attack + decay);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
  o.connect(g);
  g.connect(out);
  o.start(when);
  o.stop(when + attack + decay + 0.06);
}

function noiseBurst(ctx, out, when, dur, peak, cutoff, type = "bandpass", q = 1) {
  if (!(peak > 0)) return;
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * dur));
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = cutoff;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(f);
  f.connect(g);
  g.connect(out);
  src.start(when);
}

// ---------------------------------------------------------------------------
// 악기: 꽹과리 · 징 · 장구(쿵/덕) · 북 · 셰이커
// ---------------------------------------------------------------------------
export function hitGgwaeng(ctx, out, when, gain = 0.05) {
  const base = 1318.51;
  const parts = [
    [1, 1, 0.17],
    [1.48, 0.5, 0.12],
    [2.02, 0.36, 0.09],
    [2.55, 0.24, 0.065],
    [3.18, 0.16, 0.045],
  ];
  for (const [ratio, amp, decay] of parts) tone(ctx, out, "sine", base * ratio, when, gain * amp, 0.0025, decay);
  noiseBurst(ctx, out, when, 0.035, gain * 0.55, 5200, "bandpass", 1.6);
}

export function hitJing(ctx, out, when, gain = 0.04, short = false) {
  const base = 146.83;
  const k = short ? 0.45 : 1;
  const parts = [
    [1, 1, 1.5],
    [1.48, 0.44, 1.15],
    [2.02, 0.3, 0.9],
    [2.66, 0.2, 0.65],
    [3.4, 0.13, 0.45],
    [4.15, 0.08, 0.3],
  ];
  for (const [ratio, amp, decay] of parts) tone(ctx, out, "sine", base * ratio, when, gain * amp, 0.004, decay * k);
  tone(ctx, out, "sine", 180, when, gain * 0.5, 0.004, 0.11, 92);
  noiseBurst(ctx, out, when, 0.05, gain * 0.35, 900, "bandpass", 0.8);
}

export function hitJangguK(ctx, out, when, gain = 0.095) {
  tone(ctx, out, "sine", 132, when, gain, 0.004, 0.2, 68);
  tone(ctx, out, "triangle", 255, when, gain * 0.22, 0.004, 0.06, 180);
  noiseBurst(ctx, out, when, 0.05, gain * 0.2, 420, "lowpass", 0.7);
}

export function hitJangguD(ctx, out, when, gain = 0.062) {
  tone(ctx, out, "triangle", 560, when, gain, 0.002, 0.055, 430);
  tone(ctx, out, "sine", 840, when, gain * 0.32, 0.002, 0.03);
  noiseBurst(ctx, out, when, 0.03, gain * 0.55, 2600, "bandpass", 1.2);
}

export function hitBuk(ctx, out, when, gain = 0.105) {
  tone(ctx, out, "sine", 102, when, gain, 0.006, 0.32, 54);
  tone(ctx, out, "triangle", 155, when, gain * 0.24, 0.006, 0.11, 100);
  noiseBurst(ctx, out, when, 0.08, gain * 0.28, 320, "lowpass", 0.7);
}

export function hitShaker(ctx, out, when, gain = 0.012, dur = 0.045) {
  noiseBurst(ctx, out, when, dur, gain, 5600, "highpass", 0.8);
}

// ---------------------------------------------------------------------------
// 악기: 가야금 느낌 멜로디 · 베이스 · 아르페지오
// ---------------------------------------------------------------------------
export function pluckMelody(ctx, out, freq, when, beats, beatSec, gain) {
  const dur = Math.max(0.16, Math.min(1.0, beats * beatSec * 0.85 + 0.12));
  const end = when + dur + 0.25;

  const o1 = ctx.createOscillator();
  o1.type = "triangle";
  o1.frequency.setValueAtTime(freq, when);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.0001, when);
  g1.gain.linearRampToValueAtTime(gain, when + 0.014);
  g1.gain.exponentialRampToValueAtTime(gain * 0.42, when + 0.16);
  g1.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.16);
  o1.connect(g1);
  g1.connect(out);
  o1.start(when);
  o1.stop(end);

  const o2 = ctx.createOscillator();
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 2, when);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.0001, when);
  g2.gain.linearRampToValueAtTime(gain * 0.26, when + 0.008);
  g2.gain.exponentialRampToValueAtTime(0.0001, when + 0.008 + Math.min(0.45, dur * 0.6));
  o2.connect(g2);
  g2.connect(out);
  o2.start(when);
  o2.stop(when + 0.65);

  // 긴 음에는 살짝 흔들리는 농현
  if (beats >= 0.75) {
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(5.4, when);
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0.0001, when);
    lg.gain.setValueAtTime(0.0001, when + 0.14);
    lg.gain.linearRampToValueAtTime(freq * 0.0065, when + 0.32);
    lg.gain.linearRampToValueAtTime(0.0001, when + dur + 0.1);
    lfo.connect(lg);
    lg.connect(o1.frequency);
    lfo.start(when);
    lfo.stop(when + dur + 0.16);
  }
}

export function pluckBass(ctx, out, freq, when, gain = 0.085) {
  tone(ctx, out, "sine", freq, when, gain, 0.012, 0.42, freq * 0.985);
  tone(ctx, out, "triangle", freq * 2, when, gain * 0.22, 0.008, 0.16);
}

export function pluckArp(ctx, out, freq, when, gain = 0.03) {
  tone(ctx, out, "sine", freq, when, gain, 0.006, 0.26);
  tone(ctx, out, "triangle", freq * 2, when, gain * 0.16, 0.005, 0.1);
}

export function clickTick(ctx, out, when, accent = false, gain = 0.08) {
  const base = accent ? 1318.51 : 987.77;
  tone(ctx, out, "triangle", base, when, gain, 0.002, 0.06, base * 0.88);
  tone(ctx, out, "sine", base * 2, when, gain * 0.25, 0.002, 0.03);
  noiseBurst(ctx, out, when, 0.02, gain * 0.25, 3200, "bandpass", 1.5);
}

// ---------------------------------------------------------------------------
// 곡 반주: 한 마디(4박)를 when 시각부터 예약
// ---------------------------------------------------------------------------
export function scheduleSongBar(ctx, out, song, barIndex, when, rate = 1) {
  if (barIndex < 0 || barIndex >= song.bars) return;
  const beat = 60 / (song.bpm * (rate || 1));
  const step = beat / 4; // 16분음표 간격
  const t0 = Math.max(when, 0);
  const chord = CHORDS[song.chords[barIndex]] || CHORDS.G;
  const grooveName = song.grooves[barIndex] || "soft";
  const g = GROOVES[grooveName] || GROOVES.soft;

  // 1) 장단(타악기)
  for (let s = 0; s < 16; s++) {
    const t = t0 + s * step;
    const j = g.janggu[s];
    if (j === "K") hitJangguK(ctx, out, t, 0.095);
    else if (j === "k") hitJangguK(ctx, out, t, 0.055);
    else if (j === "D") hitJangguD(ctx, out, t, 0.06);
    else if (j === "d") hitJangguD(ctx, out, t, 0.04);
    const buk = g.buk[s];
    if (buk === "B") hitBuk(ctx, out, t, 0.1);
    else if (buk === "b") hitBuk(ctx, out, t, 0.06);
    const gg = g.ggwaeng[s];
    if (gg === "G") hitGgwaeng(ctx, out, t, 0.05);
    else if (gg === "g") hitGgwaeng(ctx, out, t, 0.032);
    if (g.shaker[s] === "s") hitShaker(ctx, out, t, 0.012);
  }

  // 2) 징: 4마디마다 첫 박에 은은하게
  if (barIndex % 4 === 0) {
    hitJing(ctx, out, t0, grooveName === "soft" ? 0.026 : 0.036, false);
  }

  // 3) 베이스
  for (const [slot, gain] of g.bass) {
    pluckBass(ctx, out, chord.bass, t0 + slot * step, gain);
  }

  // 4) 아르페지오
  for (let s = 0; s < 16; s++) {
    const a = g.arp[s];
    if (a === ".") continue;
    const idx = Number(a);
    if (idx >= 0 && idx < chord.arp.length) {
      pluckArp(ctx, out, chord.arp[idx], t0 + s * step, grooveName === "hwimori" ? 0.026 : 0.03);
    }
  }

  // 5) 가야금 멜로디
  const notes = song.melody[barIndex] || [];
  for (const [startBeat, lenBeats, name] of notes) {
    const f = noteFreq(name);
    if (!f) continue;
    const dyn = startBeat === 0 ? 1.06 : startBeat % 1 === 0 ? 1.0 : 0.9;
    pluckMelody(ctx, out, f, t0 + startBeat * beat, lenBeats, beat, 0.115 * dyn);
  }
}

// ---------------------------------------------------------------------------
// 메뉴 배경 음악: 84 BPM, 8마디 잔잔한 마당 가락
// ---------------------------------------------------------------------------
export const MENU = { bpm: 84, beat: 60 / 84, bars: 8 };

const MENU_CHORDS = ["G", "E", "A", "D", "G", "E", "A", "D"];
const MENU_MELODY = [
  [[0, 1, "D5"], [1, 1, "E5"], [2, 1.5, "G5"], [3.5, 0.5, "E5"]],
  [[0, 1, "D5"], [1, 0.5, "E5"], [1.5, 0.5, "G5"], [2, 2, "E5"]],
  [[0, 1, "A4"], [1, 1, "B4"], [2, 1, "D5"], [3, 1, "E5"]],
  [[0, 1.5, "D5"], [1.5, 0.5, "B4"], [2, 2, "A4"]],
  [[0, 1, "G5"], [1, 0.5, "E5"], [1.5, 0.5, "D5"], [2, 1, "E5"], [3, 1, "G5"]],
  [[0, 1, "A5"], [1, 0.5, "G5"], [1.5, 0.5, "E5"], [2, 2, "D5"]],
  [[0, 1, "E5"], [1, 1, "D5"], [2, 1, "B4"], [3, 1, "D5"]],
  [[0, 2, "A4"], [2, 1, "B4"], [3, 1, "D5"]],
];

export function scheduleMenuBar(ctx, out, barIndex, when) {
  const b = ((barIndex % MENU.bars) + MENU.bars) % MENU.bars;
  const step = MENU.beat / 4;
  const t0 = Math.max(when, 0);
  const chord = CHORDS[MENU_CHORDS[b]] || CHORDS.G;

  // 잔잔한 장단
  hitJangguK(ctx, out, t0, 0.055);
  hitJangguD(ctx, out, t0 + 8 * step, 0.03);
  hitBuk(ctx, out, t0, 0.045);
  for (const s of [2, 6, 10, 14]) hitShaker(ctx, out, t0 + s * step, 0.008, 0.05);
  if (b === 0) hitJing(ctx, out, t0, 0.024, false);

  // 베이스 · 아르페지오
  pluckBass(ctx, out, chord.bass, t0, 0.055);
  pluckBass(ctx, out, chord.bass, t0 + 8 * step, 0.035);
  pluckArp(ctx, out, chord.arp[0], t0 + 4 * step, 0.024);
  pluckArp(ctx, out, chord.arp[2], t0 + 12 * step, 0.022);

  // 멜로디
  for (const [startBeat, lenBeats, name] of MENU_MELODY[b]) {
    const f = noteFreq(name);
    if (!f) continue;
    pluckMelody(ctx, out, f, t0 + startBeat * MENU.beat, lenBeats, MENU.beat, 0.08);
  }
}

// ---------------------------------------------------------------------------
// 오디오 엔진
// ---------------------------------------------------------------------------
export function createAudioEngine() {
  let ac = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let songBus = null;
  let menuBus = null;
  let previewBus = null;
  let previewTimer = null;
  let previewOn = false;
  let previewSongId = null;
  let pumpTimer = null;
  let muted = false;
  // 볼륨(0~1): master=전체, music=반주·메뉴·미리듣기, sfx=타격음·클릭
  const vols = { master: 0.9, music: 0.9, sfx: 1.0 };

  // 곡 상태
  let active = null; // { song, t0, countStart, beat, barLen, nextBar, endBar, nextTime, rate, metronomeOnly }
  // 메뉴 음악 상태
  let menuOn = false;
  let menuBar = 0;
  let menuNext = 0;

  const ci = (v, lo, hi) => Math.max(lo, Math.min(hi, v | 0));
  const cv = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : lo));

  function latency() {
    if (!ac) return 0;
    const ol = typeof ac.outputLatency === "number" && ac.outputLatency > 0 ? ac.outputLatency : 0;
    const bl = typeof ac.baseLatency === "number" && ac.baseLatency > 0 ? ac.baseLatency : 0;
    return Math.min(0.4, ol + bl);
  }

  function ensure() {
    if (ac) {
      if (ac.state === "suspended") ac.resume().catch(() => {});
      return ac;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
    } catch {
      ac = null;
      return null;
    }
    master = ac.createGain();
    master.gain.value = muted ? 0 : vols.master;
    master.connect(ac.destination);
    musicBus = ac.createGain();
    musicBus.gain.value = vols.music;
    musicBus.connect(master);
    sfxBus = ac.createGain();
    sfxBus.gain.value = vols.sfx;
    sfxBus.connect(master);
    pumpTimer = setInterval(pump, 100);
    if (menuOn) spawnMenuBus();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  function pump() {
    if (!ac) return;
    const now = ac.currentTime;
    const horizon = now + 1.0;

    if (menuOn && menuBus) {
      if (menuNext < now - 0.15) {
        menuBar = 0;
        menuNext = now + 0.15;
      }
      let guard = 0;
      while (menuNext < horizon && guard < 8) {
        try {
          scheduleMenuBar(ac, menuBus, menuBar, menuNext);
        } catch {
          /* 반주 예약 실패는 게임 진행에 영향 없음 */
        }
        menuBar = (menuBar + 1) % MENU.bars;
        menuNext += MENU.beat * 4;
        guard++;
      }
    }

    if (active && songBus) {
      let guard = 0;
      while (active.nextBar < active.endBar && active.nextTime < horizon && guard < 8) {
        if (active.metronomeOnly) {
          for (let b = 0; b < 4; b++) {
            clickTick(ac, songBus, active.nextTime + b * active.beat, b === 0, b === 0 ? 0.07 : 0.05);
          }
        } else {
          try {
            scheduleSongBar(ac, songBus, active.song, active.nextBar, active.nextTime, active.rate || 1);
          } catch {
            /* 반주 예약 실패는 게임 진행에 영향 없음 */
          }
        }
        active.nextBar++;
        active.nextTime += active.barLen;
        guard++;
      }
    }
  }

  function fadeOutBus(bus) {
    if (!bus || !ac) return;
    try {
      bus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.045);
    } catch {
      /* ignore */
    }
    setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        /* ignore */
      }
    }, 650);
  }

  function spawnMenuBus() {
    if (!ac) return;
    if (menuBus) fadeOutBus(menuBus);
    menuBus = ac.createGain();
    menuBus.gain.value = MENU_GAIN;
    menuBus.connect(musicBus);
    menuBar = 0;
    menuNext = ac.currentTime + 0.18;
    pump();
  }

  function startMenu() {
    menuOn = true;
    if (!ensure()) return;
    if (previewOn) stopPreview();
    spawnMenuBus();
  }

  function stopMenu() {
    menuOn = false;
    if (menuBus) {
      fadeOutBus(menuBus);
      menuBus = null;
    }
  }

  function fadeOutSong() {
    if (songBus) {
      fadeOutBus(songBus);
      songBus = null;
    }
  }

  // -------------------------------------------------------------------------
  // 미리듣기 · 장단 듣기 · 커스텀 채보 녹음용 (메뉴/곡과 별도 버스)
  // -------------------------------------------------------------------------
  function stopPreview() {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    if (previewBus) {
      fadeOutBus(previewBus);
      previewBus = null;
    }
    previewOn = false;
    previewSongId = null;
  }

  function startPreviewInternal(song, opts = {}) {
    if (!ensure()) return false;
    stopMenu();
    stopPreview();
    const myBus = ac.createGain();
    myBus.gain.value = 0.9;
    myBus.connect(musicBus);
    previewBus = myBus;
    const beat = 60 / song.bpm;
    const barLen = beat * 4;
    const firstBar = ci(opts.startBar ?? Math.min(2, Math.max(0, song.bars - 1)), 0, Math.max(0, song.bars - 1));
    const bars = Math.max(1, Math.min(song.bars - firstBar, opts.bars ?? 4));
    const startAt = ac.currentTime + 0.15;
    for (let k = 0; k < bars; k++) {
      try {
        scheduleSongBar(ac, myBus, song, firstBar + k, startAt + k * barLen, 1);
      } catch {
        /* ignore */
      }
    }
    previewOn = true;
    previewSongId = song.id || "preview";
    const totalMs = Math.round((0.15 + bars * barLen + 0.35) * 1000);
    previewTimer = setTimeout(() => {
      if (previewBus !== myBus) return;
      fadeOutBus(myBus);
      previewBus = null;
      previewOn = false;
      previewSongId = null;
      previewTimer = null;
      if (typeof opts.onEnd === "function") {
        try {
          opts.onEnd();
        } catch {
          /* ignore */
        }
      }
    }, totalMs);
    return true;
  }

  /** 곡 선택 미리듣기: 앞부분 몇 마디를 메뉴 음악 대신 재생합니다. */
  function startPreview(song, opts = {}) {
    return startPreviewInternal(song, opts);
  }

  /** 장단 배우기: 한 장단 패턴을 두 마디 재생합니다. */
  function playGroovePreview(grooveName, bpm = 96, opts = {}) {
    const bars = 2;
    const pseudo = {
      id: "groove-" + grooveName,
      title: grooveName,
      bpm,
      bars,
      chords: ["G", "E"],
      grooves: [grooveName, grooveName],
      melody: [[], []],
      chart: ["", ""],
    };
    return startPreviewInternal(pseudo, { startBar: 0, bars, onEnd: opts.onEnd });
  }

  function isPreviewing() {
    return previewOn;
  }
  function previewInfo() {
    return { on: previewOn, id: previewSongId };
  }

  /** 곡을 시작합니다. 반환값의 t0가 노래 시각 0초에 해당하는 AudioContext 시각입니다. */
  function beginSong(song, opts = {}) {
    if (!ensure()) return null;
    stopMenu();
    stopPreview();
    active = null;
    fadeOutSong();
    songBus = ac.createGain();
    songBus.gain.value = SONG_GAIN;
    songBus.connect(musicBus);
    const rate = Math.max(0.25, Math.min(2, Number(opts.rate) || 1));
    const beat = 60 / (song.bpm * rate);
    const barLen = beat * 4;
    const startBar = ci(opts.startBar ?? 0, 0, Math.max(0, song.bars - 1));
    const endBar = ci(opts.endBar ?? song.bars, startBar + 1, song.bars);
    const metronomeOnly = !!opts.metronomeOnly;
    const leadIn = opts.leadInBeats ?? 4;
    const delay = opts.delay ?? 0.5;
    const countStart = ac.currentTime + delay;
    const t0 = countStart + leadIn * beat;
    for (let k = 0; k < leadIn; k++) {
      clickTick(ac, songBus, countStart + k * beat, k === 0, k === 0 ? 0.075 : 0.055);
    }
    active = { song, t0, countStart, beat, barLen, nextBar: startBar, endBar, nextTime: t0, rate, metronomeOnly };
    pump();
    return { t0, countStart, beat, barLen, startBar, endBar, totalBars: endBar - startBar, rate, metronomeOnly };
  }

  /** 진행 중인 곡의 반주를 멈춥니다(카운트인·잔향 포함). */
  function endSong() {
    active = null;
    fadeOutSong();
  }

  function setMuted(next) {
    muted = !!next;
    if (!ac || !master) return;
    master.gain.setTargetAtTime(muted ? 0 : vols.master, ac.currentTime, 0.03);
  }

  function isMuted() {
    return muted;
  }

  /** 볼륨 설정: 인자는 0~1 비율({ master, music, sfx }). */
  function setVolumes(next = {}) {
    if (next.master !== undefined) vols.master = cv(next.master, 0, 1);
    if (next.music !== undefined) vols.music = cv(next.music, 0, 1);
    if (next.sfx !== undefined) vols.sfx = cv(next.sfx, 0, 1);
    if (!ac) return;
    try {
      master.gain.setTargetAtTime(muted ? 0 : vols.master, ac.currentTime, 0.03);
      musicBus.gain.setTargetAtTime(vols.music, ac.currentTime, 0.03);
      sfxBus.gain.setTargetAtTime(vols.sfx, ac.currentTime, 0.03);
    } catch {
      /* ignore */
    }
  }
  function getVolumes() {
    return { ...vols };
  }

  /** 일시정지: AudioContext 자체를 멈춰 소리·시계를 함께 멈춥니다. */
  function suspendAudio() {
    if (ac && ac.state === "running") {
      try {
        const p = ac.suspend();
        if (p && p.catch) p.catch(() => {});
      } catch {
        /* ignore */
      }
    }
  }

  function resumeAudio() {
    if (ac && ac.state === "suspended") {
      try {
        const p = ac.resume();
        if (p && p.catch) p.catch(() => {});
      } catch {
        /* ignore */
      }
    }
  }

  /** 지금 귀에 들리는 오디오 시계(초). 출력 지연을 뺀 값. */
  function heardTime() {
    if (!ac) return 0;
    return ac.currentTime - latency();
  }

  /** 입력 이벤트 시각(performance.now 기준 ms)을 "귀에 들린" 오디오 시계(초)로 바꿉니다. */
  function perfToHeardAc(perfMs) {
    if (!ac) return 0;
    return ac.currentTime + (perfMs - performance.now()) / 1000 - latency();
  }

  /** 입력 이벤트 시각을 노래 시각(초)으로 바꿉니다(보정 오프셋 적용 전). */
  function rawSongTime(perfMs, t0) {
    return perfToHeardAc(perfMs) - t0;
  }

  function contextTime() {
    return ac ? ac.currentTime : 0;
  }

  /** 플레이어가 레인을 쳤을 때 나는 악기 소리 (반주 위에 얹힘) */
  function playHit(lane, power = 1) {
    if (!ac || !sfxBus) return;
    const tt = ac.currentTime + 0.001;
    if (lane === 0) hitGgwaeng(ac, sfxBus, tt, 0.085 * power);
    else if (lane === 1) hitJing(ac, sfxBus, tt, 0.06 * power, true);
    else if (lane === 2) hitJangguD(ac, sfxBus, tt, 0.075 * power);
    else hitBuk(ac, sfxBus, tt, 0.1 * power);
  }

  /** 보정용 메트로놈 클릭을 오디오 시각(when)에 예약 */
  function clickAt(when, accent = false, gain = 0.09) {
    if (!ac || !sfxBus) return;
    const t = Math.max(when, ac.currentTime + 0.005);
    clickTick(ac, sfxBus, t, accent, accent ? gain : gain * 0.82);
  }

  return {
    ensure,
    startMenu,
    stopMenu,
    beginSong,
    endSong,
    startPreview,
    playGroovePreview,
    stopPreview,
    isPreviewing,
    previewInfo,
    setVolumes,
    getVolumes,
    suspendAudio,
    resumeAudio,
    setMuted,
    isMuted,
    toggleMuted() {
      setMuted(!muted);
      return muted;
    },
    heardTime,
    perfToHeardAc,
    rawSongTime,
    contextTime,
    latency,
    playHit,
    clickAt,
    debugState: () => ({
      created: !!ac,
      state: ac ? ac.state : "none",
      muted,
      latencyMs: Math.round(latency() * 1000),
      menuOn,
      previewOn,
      previewId: previewSongId,
      masterVol: vols.master,
      musicVol: vols.music,
      sfxVol: vols.sfx,
      songActive: !!active,
      nextBar: active ? active.nextBar : 0,
      endBar: active ? active.endBar : 0,
      metronomeOnly: active ? active.metronomeOnly : false,
      rate: active ? active.rate : 0,
      t0: active ? Math.round(active.t0 * 100) / 100 : 0,
      ctxTime: ac ? Math.round(ac.currentTime * 100) / 100 : 0,
    }),
  };
}
