import test from "node:test";
import assert from "node:assert/strict";
import {
  SONGS,
  GROOVES,
  CHORDS,
  DIFFICULTIES,
  DIFF_KEYS,
  noteFreq,
  compileChart,
  getDifficultyNotes,
  songLengthSec,
} from "../songs.js";
import { countUnits } from "../rhythm.js";

test("noteFreq: 펜타토닉 음이름이 A4=440Hz 기준으로 계산된다", () => {
  assert.ok(Math.abs(noteFreq("A4") - 440) < 0.01);
  assert.ok(Math.abs(noteFreq("G4") - 392) < 0.5);
  assert.ok(Math.abs(noteFreq("D5") - 587.33) < 0.5);
  assert.ok(Math.abs(noteFreq("B5") - 987.77) < 0.5);
  assert.equal(noteFreq("C4"), 0);
  assert.equal(noteFreq("nope"), 0);
});

test("GROOVES: 모든 패턴이 16칸이고 허용 문자만 쓴다", () => {
  const allowed = {
    janggu: /^[KkDd.]+$/,
    buk: /^[Bb.]+$/,
    ggwaeng: /^[Gg.]+$/,
    shaker: /^[s.]+$/,
    arp: /^[0-3.]+$/,
  };
  for (const [name, g] of Object.entries(GROOVES)) {
    for (const [inst, re] of Object.entries(allowed)) {
      assert.equal(g[inst].length, 16, `${name}.${inst} 길이`);
      assert.match(g[inst], re, `${name}.${inst} 문자`);
    }
    assert.ok(Array.isArray(g.bass) && g.bass.length > 0, `${name}.bass`);
    for (const [slot, gain] of g.bass) {
      assert.ok(Number.isInteger(slot) && slot >= 0 && slot < 16);
      assert.ok(gain > 0 && gain < 0.2);
    }
    // 최소한 장구나 북 중 하나는 소리가 나야 한다
    assert.ok(/[KkDdBb]/.test(g.janggu + g.buk), `${name}: 타악기 패턴이 비어 있음`);
  }
});

test("SONGS: 5곡 메타데이터와 배열 길이가 서로 맞다", () => {
  assert.equal(SONGS.length, 5);
  const ids = new Set();
  for (const [i, song] of SONGS.entries()) {
    assert.ok(song.id && !ids.has(song.id));
    ids.add(song.id);
    for (const k of ["title", "jangdan", "desc", "difficultyLabel"]) {
      assert.ok(typeof song[k] === "string" && song[k].length > 0, `${song.id}.${k}`);
    }
    assert.equal(typeof song.bpm, "number");
    assert.ok(song.bpm >= 70 && song.bpm <= 170);
    assert.equal(song.difficulty, i + 1);
    assert.equal(song.chords.length, song.bars, `${song.id} chords 길이`);
    assert.equal(song.grooves.length, song.bars, `${song.id} grooves 길이`);
    assert.equal(song.melody.length, song.bars, `${song.id} melody 길이`);
    assert.equal(song.chart.length, song.bars, `${song.id} chart 길이`);
    for (const ch of song.chords) assert.ok(CHORDS[ch], `${song.id} 알 수 없는 화음 ${ch}`);
    for (const gr of song.grooves) assert.ok(GROOVES[gr], `${song.id} 알 수 없는 장단 ${gr}`);
    const len = songLengthSec(song);
    assert.ok(len > 45 && len < 120, `${song.id} 길이 ${len.toFixed(1)}초`);
  }
});

test("멜로디: 음이름·박 범위가 올바르다", () => {
  for (const song of SONGS) {
    for (const [bar, notes] of song.melody.entries()) {
      for (const item of notes) {
        assert.equal(item.length, 3, `${song.id} ${bar + 1}마디 항목 형식`);
        const [start, len, name] = item;
        assert.ok(start >= 0 && start < 4, `${song.id} ${bar + 1}마디 시작 박 ${start}`);
        assert.ok(len > 0 && start + len <= 4.0001, `${song.id} ${bar + 1}마디 길이 ${len}`);
        assert.ok(noteFreq(name) > 0, `${song.id} ${bar + 1}마디 알 수 없는 음이름 ${name}`);
      }
    }
  }
});

test("채보: 모든 곡이 규칙에 맞게 컴파일된다", () => {
  for (const song of SONGS) {
    const notes = compileChart(song);
    assert.ok(notes.length > 40, `${song.id}: 노트 ${notes.length}개`);
    const beatSec = 60 / song.bpm;
    const total = songLengthSec(song);
    const perLaneHolds = [[], [], [], []]; // lane별 홀드 구간
    const laneTimes = [[], [], [], []]; // lane별 노트 시각(중복 확인용)
    for (const n of notes) {
      assert.ok(n.lane >= 0 && n.lane <= 3);
      assert.ok(n.beat >= 0 && n.beat < song.bars * 4, `${song.id} 노트 박 범위`);
      assert.ok(Math.abs(n.time - n.beat * beatSec) < 1e-9);
      assert.ok(n.time >= 0 && n.time < total, `${song.id} 노트 시각 범위`);
      if (n.type === "hold") {
        assert.ok(n.dur > 0 && n.tail > n.time, `${song.id} 홀드 길이`);
        assert.ok(n.tail <= total + 1e-9, `${song.id} 홀드 꼬리 범위`);
        perLaneHolds[n.lane].push([n.time, n.tail, n.bar, n.beat]);
      }
      laneTimes[n.lane].push([n.time, n.type, n.bar]);
    }
    // 시간 순 정렬
    for (let i = 1; i < notes.length; i++) {
      assert.ok(notes[i].time >= notes[i - 1].time - 1e-9, `${song.id}: 정렬되지 않음`);
    }
    // 같은 레인에서 같은 시각의 노트 중복 금지 + 홀드 구간 침범 금지
    for (let lane = 0; lane < 4; lane++) {
      const holds = perLaneHolds[lane];
      // 홀드끼리 겹침 금지
      holds.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < holds.length; i++) {
        assert.ok(holds[i][0] >= holds[i - 1][1] - 1e-6, `${song.id} 레인 ${lane}: 홀드 겹침 (마디 ${holds[i - 1][2] + 1} / ${holds[i][2] + 1})`);
      }
      const times = laneTimes[lane].map((x) => x[0]);
      for (let i = 1; i < times.length; i++) {
        assert.ok(times[i] > times[i - 1] + 0.02, `${song.id} 레인 ${lane}: 같은 시각 노트 중복 (t=${times[i].toFixed(2)})`);
      }
      for (const [t, type, bar] of laneTimes[lane]) {
        if (type === "hold") continue; // 홀드 머리
        for (const [h0, h1, hb] of holds) {
          assert.ok(!(t > h0 + 1e-6 && t < h1 - 1e-6), `${song.id} 레인 ${lane}: 홀드(마디 ${hb + 1}) 안에 탭 노트(마디 ${bar + 1})`);
        }
      }
    }
    // 동시에 눌러야 하는 레인은 최대 2개
    const byTime = new Map();
    for (const n of notes) {
      const key = n.time.toFixed(4);
      byTime.set(key, (byTime.get(key) || []).concat(n));
    }
    for (const group of byTime.values()) {
      const lanes = new Set(group.map((n) => n.lane));
      assert.ok(lanes.size <= 2, `${song.id}: 한 시각에 ${lanes.size}개 레인 동시 타`);
    }
    // 같은 레인 연타는 최소 0.3박(16분음표 두 칸) 이상 떨어져야 한다 (너무 촘촘한 같은 손 연타 방지)
    for (let lane = 0; lane < 4; lane++) {
      const taps = notes.filter((n) => n.lane === lane && n.type === "tap");
      for (let i = 1; i < taps.length; i++) {
        const gapBeats = taps[i].beat - taps[i - 1].beat;
        assert.ok(gapBeats >= 0.3, `${song.id} 레인 ${lane}: 같은 레인 간격 ${gapBeats.toFixed(2)}박 (마디 ${taps[i - 1].bar + 1} → ${taps[i].bar + 1})`);
      }
    }
    // 유닛 수와 밀도
    const units = countUnits(notes);
    assert.ok(units > notes.length);
    assert.ok(units < 420, `${song.id}: 유닛 ${units}개 (과도하게 많음)`);
  }
});

test("채보: 난이도별 15종 채보가 규칙을 지키고 난도가 높아질수록 촘촘하다", () => {
  assert.deepEqual(Object.keys(DIFFICULTIES), ["easy", "normal", "hard"]);
  assert.deepEqual(DIFF_KEYS, ["easy", "normal", "hard"]);
  const density = [];
  for (const song of SONGS) {
    const row = {};
    for (const diff of DIFF_KEYS) {
      const notes = getDifficultyNotes(song, diff);
      const label = `${song.id}/${diff}`;
      assert.ok(notes.length > 20, `${label}: 노트 ${notes.length}개`);
      const beatSec = 60 / song.bpm;
      const total = songLengthSec(song);
      const holds = [[], [], [], []];
      const tapsByLane = [[], [], [], []];
      const laneTimes = [[], [], [], []];
      for (const n of notes) {
        assert.ok(n.lane >= 0 && n.lane <= 3, `${label}: lane`);
        assert.ok(n.beat >= 0 && n.beat < song.bars * 4, `${label}: beat 범위`);
        assert.ok(Math.abs(n.time - n.beat * beatSec) < 1e-9, `${label}: time 변환`);
        assert.ok(n.time >= 0 && n.time < total + 1e-9, `${label}: time 범위`);
        if (n.type === "hold") {
          assert.ok(n.dur > 0 && n.tail > n.time && n.tail <= total + 1e-9, `${label}: hold 길이`);
          holds[n.lane].push([n.time, n.tail, n.beat, n.beat + n.dur / beatSec]);
        } else {
          tapsByLane[n.lane].push(n.beat);
        }
        laneTimes[n.lane].push([n.time, n.bar]);
      }
      for (let lane = 0; lane < 4; lane++) {
        // 홀드 겹침 없음
        holds[lane].sort((a, b) => a[0] - b[0]);
        for (let i = 1; i < holds[lane].length; i++) {
          assert.ok(holds[lane][i][0] >= holds[lane][i - 1][1] - 1e-6, `${label} 레인 ${lane}: 홀드 겹침`);
        }
        // 같은 레인 같은 시각 노트 중복 없음
        const times = laneTimes[lane].map((x) => x[0]).sort((a, b) => a - b);
        for (let i = 1; i < times.length; i++) {
          assert.ok(times[i] > times[i - 1] + 0.02, `${label} 레인 ${lane}: 같은 시각 중복`);
        }
        // 탭이 홀드 안에 들어가지 않음
        const taps = tapsByLane[lane];
        for (const tb of taps) {
          for (const [, , hb0, hb1] of holds[lane]) {
            assert.ok(!(tb > hb0 + 1e-6 && tb < hb1 - 1e-6), `${label} 레인 ${lane}: 홀드(${hb0}) 안의 탭(${tb})`);
          }
        }
        // 같은 레인 탭 간격 0.3박 이상
        taps.sort((a, b) => a - b);
        for (let i = 1; i < taps.length; i++) {
          assert.ok(taps[i] - taps[i - 1] >= 0.3 - 1e-6, `${label} 레인 ${lane}: 탭 간격 ${(taps[i] - taps[i - 1]).toFixed(2)}박`);
        }
      }
      // 동시 타 최대 2레인
      const byTime = new Map();
      for (const n of notes) {
        const k = n.time.toFixed(4);
        if (!byTime.has(k)) byTime.set(k, new Set());
        byTime.get(k).add(n.lane);
      }
      for (const lanes of byTime.values()) assert.ok(lanes.size <= 2, `${label}: 동시 타 ${lanes.size}레인`);
      const units = countUnits(notes);
      assert.ok(units < 720, `${label}: 유닛 ${units}개`);
      row[diff] = { notes: notes.length, units };
    }
    assert.ok(row.easy.units < row.normal.units, `${song.id}: easy(${row.easy.units}) < normal(${row.normal.units})`);
    assert.ok(row.normal.units < row.hard.units, `${song.id}: normal(${row.normal.units}) < hard(${row.hard.units})`);
    assert.ok(row.hard.units <= row.normal.units * 1.9, `${song.id}: hard(${row.hard.units})가 normal(${row.normal.units})의 1.9배 이하`);
    density.push({ id: song.id, ...row });
  }
  // 사람이 읽기 위한 요약(테스트 실패 시 도움)
  assert.equal(density.length, 5);
});

test("채보: 난도가 올라갈수록 노트가 촘촘해진다", () => {
  const densities = SONGS.map((song) => {
    const notes = compileChart(song);
    return notes.length / songLengthSec(song);
  });
  // 1번 곡은 가장 느긋하고, 5번 곡은 1번 곡보다 촘촘하다
  assert.ok(densities[0] < 2.0, `1번 곡 밀도 ${densities[0].toFixed(2)} nps`);
  assert.ok(densities[4] > densities[0] * 1.3, "5번 곡이 1번 곡보다 촘촘해야 함");
  for (const d of densities) assert.ok(d < 6.5, `밀도 ${d.toFixed(2)} nps`);
});

test("커스텀 채보: 2마디 패턴을 8마디 곡으로 컴파일할 수 있다", () => {
  // 커스텀 에디터가 만드는 16분음표 토큰 16개 × 2마디 패턴을 4번 반복한 8마디 곡
  const makeBar = (hits) =>
    Array.from({ length: 16 }, (_, i) => hits[i] || ".").join(" ");
  const barA = makeBar({ 0: "0123", 4: "0" });
  const barB = makeBar({ 4: "1", 6: "2", 8: "3" });
  const tokens = [barA, barB, barA, barB, barA, barB, barA, barB];
  const customSong = {
    id: "custom-test",
    title: "테스트 장단",
    bpm: 120,
    bars: 8,
    chords: ["G", "E", "A", "D", "G", "E", "A", "D"],
    grooves: Array(8).fill("gutgeori"),
    melody: [[], [], [], [], [], [], [], []],
    chart: tokens,
    custom: true,
  };
  const notes = compileChart(customSong);
  assert.equal(notes.length, 32);
  assert.equal(countUnits(notes), 32);
  assert.deepEqual([...new Set(notes.map((n) => n.lane))].sort(), [0, 1, 2, 3]);
  assert.ok(notes.every((n) => n.type === "tap" && n.beat >= 0 && n.beat < 32));
  // 1마디 첫 자리의 4레인 동시 타가 0·2·4·6마디에 반복된다
  const bar0 = notes.filter((n) => n.bar === 0 && n.beat === 0);
  assert.equal(bar0.length, 4);
  assert.equal(notes.filter((n) => n.bar === 6 && n.beat === 24).length, 4);
});
