// Sesler: hepsi kodla üretilir (Web Audio). Dışarıdan ses dosyası yok.
(function () {
  let ctx = null, master = null, sfxBus = null, musicBus = null, musicTimer = null, musicOn = true, sfxOn = true;
  const S = {};

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master);
    // küçük yankı
    const delay = ctx.createDelay(); delay.delayTime.value = 0.23;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.25;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    S.echo = delay;
  }

  function tone(freq, t0, dur, { type = 'sine', vol = 0.3, attack = 0.005, echo = 0, bus = sfxBus, glideTo = 0, detune = 0 } = {}) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune;
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus);
    if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e); e.connect(S.echo); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(t0, dur, { vol = 0.3, f0 = 800, f1 = 3000, q = 0.8, type = 'bandpass' } = {}) {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t0);
  }

  const now = () => ctx ? ctx.currentTime + 0.01 : 0;
  const play = (fn) => { init(); if (!ctx || !sfxOn) return; fn(now()); };

  const SFX = {
    tap: () => play(t => { tone(880, t, 0.08, { type: 'triangle', vol: 0.18 }); }),
    pop: () => play(t => { tone(520, t, 0.12, { type: 'sine', vol: 0.3, glideTo: 1100 }); }),
    pick: () => play(t => { tone(660, t, 0.07, { type: 'triangle', vol: 0.15, glideTo: 880 }); }),
    drop: () => play(t => { tone(392, t, 0.1, { type: 'sine', vol: 0.25 }); tone(784, t + 0.05, 0.15, { type: 'sine', vol: 0.15, echo: 0.3 }); }),
    correct: () => play(t => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.5, { type: 'sine', vol: 0.22, echo: 0.5 })); tone(2349, t + 0.28, 0.6, { type: 'sine', vol: 0.06, echo: 0.6 }); }),
    wrong: () => play(t => { tone(330, t, 0.18, { type: 'sine', vol: 0.22, glideTo: 262 }); tone(262, t + 0.16, 0.25, { type: 'sine', vol: 0.18, glideTo: 220 }); }),
    sparkle: () => play(t => { for (let i = 0; i < 8; i++) tone(1800 + Math.random() * 1800, t + i * 0.04, 0.25, { type: 'sine', vol: 0.05, echo: 0.6 }); }),
    coin: () => play(t => { tone(988, t, 0.08, { type: 'square', vol: 0.08 }); tone(1319, t + 0.08, 0.35, { type: 'square', vol: 0.08, echo: 0.3 }); }),
    combo: () => play(t => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.4, { type: 'triangle', vol: 0.15, echo: 0.4 })); }),
    stamp: () => play(t => { noise(t, 0.12, { vol: 0.6, f0: 300, f1: 120, type: 'lowpass' }); tone(110, t, 0.18, { type: 'sine', vol: 0.5, glideTo: 60 }); }),
    whistle: () => play(t => {
      [[587, 0], [740, 0.02], [880, 0.04]].forEach(([f, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f; lfo.frequency.value = 6; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency);
        const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = f * 2; f2.Q.value = 2;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.09, t + d + 0.08);
        g.gain.setValueAtTime(0.09, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
        o.connect(f2); f2.connect(g); g.connect(sfxBus); o.start(t + d); lfo.start(t + d); o.stop(t + 1.4); lfo.stop(t + 1.4);
      });
      noise(t, 1.3, { vol: 0.08, f0: 2500, f1: 4000 });
    }),
    steam: () => play(t => { noise(t, 0.6, { vol: 0.25, f0: 1500, f1: 5000, type: 'highpass' }); }),
    chug: () => play(t => { for (let i = 0; i < 8; i++) noise(t + i * 0.22 * (1 - i * 0.06), 0.14, { vol: 0.35 - i * 0.02, f0: 400, f1: 2400, type: 'bandpass' }); }),
    whoosh: () => play(t => { noise(t, 1.1, { vol: 0.45, f0: 200, f1: 3500, q: 1.2 }); }),
    flash: () => play(t => { noise(t, 0.9, { vol: 0.35, f0: 6000, f1: 800, type: 'bandpass', q: 0.6 }); [523, 784, 1047, 1568].forEach((f, i) => tone(f, t + 0.05 * i, 1.2, { type: 'sine', vol: 0.1, echo: 0.7 })); }),
    fanfare: () => play(t => {
      const seq = [[523, 0, 0.18], [659, 0.18, 0.18], [784, 0.36, 0.18], [1047, 0.54, 0.7]];
      seq.forEach(([f, d, l]) => { tone(f, t + d, l + 0.2, { type: 'triangle', vol: 0.2, echo: 0.3 }); tone(f / 2, t + d, l + 0.2, { type: 'sine', vol: 0.15 }); });
      for (let i = 0; i < 12; i++) tone(2000 + Math.random() * 2000, t + 0.6 + i * 0.05, 0.3, { vol: 0.04, echo: 0.6 });
    }),
    crack: () => play(t => { noise(t, 0.09, { vol: 0.7, f0: 2500, f1: 800, type: 'bandpass', q: 1.5 }); tone(180, t, 0.08, { type: 'square', vol: 0.12, glideTo: 90 }); }),
    breakRock: () => play(t => { noise(t, 0.4, { vol: 0.7, f0: 1200, f1: 200, type: 'lowpass' }); [1319, 1760, 2637].forEach((f, i) => tone(f, t + 0.12 + i * 0.06, 0.8, { vol: 0.08, echo: 0.6 })); }),
    wipe: () => play(t => { noise(t, 0.12, { vol: 0.07, f0: 3000, f1: 5000, type: 'highpass' }); }),
    tick: () => play(t => { tone(1500, t, 0.03, { type: 'square', vol: 0.05 }); }),
  };

  SFX.dig = () => play(t => { noise(t, 0.16, { vol: 0.16, f0: 900, f1: 2200, q: 0.9 }); });
  SFX.splash = () => play(t => { noise(t, 0.9, { vol: 0.3, f0: 2500, f1: 300, type: 'lowpass' }); for (let i = 0; i < 9; i++) tone(300 + Math.random() * 400, t + 0.25 + i * 0.09, 0.12, { vol: 0.09, glideTo: 900 + Math.random() * 500, echo: 0.4 }); });
  // Sihirli kapı: açıldıkça yükselen büyülü uğultu
  let gate = null;
  SFX.gateWake = () => play(t => { noise(t, 1, { vol: 0.25, f0: 400, f1: 5000, q: 0.7 }); [392, 523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.055, 0.9, { type: 'sine', vol: 0.13, echo: 0.7 })); tone(98, t, 1.1, { type: 'sine', vol: 0.35, glideTo: 196 }); });
  SFX.gateStart = () => play(t => {
    if (gate) return;
    const out = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.05, t + 0.5);
    const os = [1, 1.5, 2, 3].map((k, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = 130.8 * k; o.detune.value = i * 5 - 7; const v = ctx.createGain(); v.gain.value = 0.5 / (i + 1); o.connect(v); v.connect(lp); o.start(t); return { o, k }; });
    lp.connect(out); out.connect(sfxBus); out.connect(S.echo); gate = { out, lp, os, step: 0 };
  });
  SFX.gateLevel = p => {
    if (!gate || !ctx) return; const t = ctx.currentTime;
    gate.os.forEach(({ o, k }) => o.frequency.setTargetAtTime(130.8 * k * Math.pow(2, p), t, 0.06));
    gate.lp.frequency.setTargetAtTime(500 + p * p * 5000, t, 0.06); gate.out.gain.setTargetAtTime(0.05 + p * 0.1, t, 0.06);
    const s = Math.floor(p * 10); if (s > gate.step) { gate.step = s; tone(523.25 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][s] / 12), t, 0.6, { vol: 0.14, echo: 0.7 }); }
  };
  SFX.gateStop = () => { if (!gate || !ctx) return; const x = gate, t = ctx.currentTime; gate = null; x.out.gain.cancelScheduledValues(t); x.out.gain.setTargetAtTime(0.0001, t, 0.12); x.os.forEach(({ o }) => o.stop(t + 0.8)); };

  // Deniz altı: boğuk su uğultusu ve ara ara baloncuklar (konuşurken kısılır)
  // Her duyu organının kendi sesi: zil, şlup, koklama, göz kırpma, dokunma
  SFX.organ = k => play(t => {
    if (k === 'kulak') for (let i = 0; i < 9; i++) { tone(i % 2 ? 1760 : 2093, t + i * .075, .16, { type: 'triangle', vol: .2 }); }
    else if (k === 'dil') { tone(260, t, .28, { vol: .3, glideTo: 900 }); noise(t, .26, { vol: .22, f0: 500, f1: 2600, q: 3 }); tone(700, t + .32, .1, { vol: .25, glideTo: 320 }); }
    else if (k === 'burun') { noise(t, .3, { vol: .3, f0: 1200, f1: 3800, q: 1.2 }); noise(t + .42, .34, { vol: .34, f0: 1200, f1: 4200, q: 1.2 }); }
    else if (k === 'goz') { [1319, 1760, 2349, 2637].forEach((f, i) => tone(f, t + i * .09, .4, { vol: .14, echo: .3 })); }
    else { tone(150, t, .16, { vol: .4, glideTo: 90 }); tone(150, t + .24, .16, { vol: .4, glideTo: 90 }); }
  });
  let sea = null, talk = false;
  SFX.seaStart = () => play(t => {
    if (sea) return;
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let v = 0;
    for (let i = 0; i < len; i++) { v = (v + (Math.random() * 2 - 1) * 0.02) / 1.02; d[i] = v * 3.5; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[len - 4000 + i] = d[len - 4000 + i] * (1 - k) + d[i] * k; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 4000 / ctx.sampleRate; src.loopEnd = 4;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 170; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t);
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(talk ? 0.15 : 0.5, t + 1.5);
    src.connect(lp); lp.connect(out); out.connect(sfxBus); src.start(t);
    const me = sea = { src, lfo, out, timer: 0 };
    const blub = () => {
      if (sea !== me) return;
      if (sfxOn && ctx.state === 'running' && !document.hidden) { const n = 2 + Math.floor(Math.random() * 5); let q = ctx.currentTime + 0.02; for (let i = 0; i < n; i++) { const f = 260 + Math.random() * 420; tone(f, q, 0.07 + Math.random() * 0.07, { vol: talk ? 0.025 : 0.1, attack: 0.012, glideTo: f * (1.7 + Math.random() * 0.7), echo: 0.35 }); q += 0.07 + Math.random() * 0.13; } }
      me.timer = setTimeout(blub, 1600 + Math.random() * 2600);
    };
    me.timer = setTimeout(blub, 1200);
  });
  SFX.seaStop = () => { if (!sea || !ctx) return; const x = sea, t = ctx.currentTime; sea = null; clearTimeout(x.timer); x.out.gain.cancelScheduledValues(t); x.out.gain.setTargetAtTime(0.0001, t, 0.25); x.src.stop(t + 1.5); x.lfo.stop(t + 1.5); };
  const seaDuck = on => { talk = on; if (sea && ctx) { const t = ctx.currentTime; sea.out.gain.cancelScheduledValues(t); sea.out.gain.setTargetAtTime(!sfxOn ? 0.0001 : on ? 0.07 : 0.5, t, 0.3); } };

  // Fon müziği: yumuşak, büyülü bir kutu-müziği döngüsü
  const scale = [0, 2, 4, 7, 9, 12, 14, 16];
  const chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]; // C Am F G
  function startMusic() {
    init(); if (!ctx || musicTimer || !musicOn) return;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(0.22, ctx.currentTime, 1.5);
    let step = 0, next = ctx.currentTime + 0.1; const beat = 0.32;
    const base = 523.25; const f = n => base * Math.pow(2, n / 12);
    musicTimer = setInterval(() => {
      while (next < ctx.currentTime + 0.6) {
        const bar = Math.floor(step / 8) % 4, ch = chords[bar];
        if (step % 8 === 0) ch.forEach(n => { tone(f(n - 12), next, beat * 8, { type: 'sine', vol: 0.07, attack: 0.4, bus: musicBus }); tone(f(n - 12), next, beat * 8, { type: 'triangle', vol: 0.03, attack: 0.5, bus: musicBus, detune: 7 }); });
        if (step % 8 === 0) tone(f(ch[0] - 24), next, beat * 4, { type: 'sine', vol: 0.12, attack: 0.02, bus: musicBus });
        const pat = [0, 2, 1, 2, 0, 2, 1, 3];
        const n = ch[pat[step % 8] % 3] + (pat[step % 8] === 3 ? 12 : 0) + 12;
        if (Math.random() > 0.12) tone(f(n), next, 0.9, { type: 'sine', vol: 0.06, bus: musicBus });
        if (step % 16 === 14) tone(f(n + 12), next, 1.2, { type: 'sine', vol: 0.025, bus: musicBus });
        step++; next += beat;
      }
    }, 120);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (ctx && musicBus) musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  }

  window.SND = Object.assign(SFX, {
    init, startMusic, stopMusic,
    setMusic(v) { musicOn = v; v ? startMusic() : stopMusic(); },
    setSfx(v) { sfxOn = v; seaDuck(talk); },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
    duck(on) { seaDuck(on); if (ctx && musicBus && musicOn) musicBus.gain.setTargetAtTime(on ? 0.04 : 0.22, ctx.currentTime, 0.2); },
  });
})();
