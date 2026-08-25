/* Gentle, cheerful looping background tune generated with the Web Audio API.
   No audio files needed. Starts only after a user gesture (iPad requirement). */
(function () {
  const Music = {
    ctx: null,
    master: null,
    enabled: true,
    started: false,
    _timer: null,
    _step: 0,
  };

  // A soft, bouncy melody in C major (pentatonic-ish) — happy and calm.
  // Note frequencies (Hz).
  const N = {
    C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0,
  };
  // Melody as [freq, beats]; nulls are rests.
  const MELODY = [
    [N.C5, 1], [N.E5, 1], [N.G5, 1], [N.E5, 1],
    [N.A4, 1], [N.C5, 1], [N.E5, 2],
    [N.D5, 1], [N.G4, 1], [N.D5, 1], [N.G5, 1],
    [N.E5, 2], [N.C5, 2],
    [N.G4, 1], [N.A4, 1], [N.C5, 1], [N.A4, 1],
    [N.G4, 1], [N.E4, 1], [N.G4, 2],
    [N.C5, 1], [N.G4, 1], [N.E4, 1], [N.G4, 1],
    [N.C5, 4],
  ];
  // Simple bass pattern (one note per bar).
  const BASS = [N.C4, N.A4 / 2, N.G4 / 2, N.C4, N.A4 / 2, N.G4 / 2, N.C4, N.C4];

  const BPM = 96;
  const beat = 60 / BPM;

  function tone(freq, start, dur, type, gainLevel) {
    const o = Music.ctx.createOscillator();
    const g = Music.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    // soft attack/release so notes sound like a gentle music box
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gainLevel, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.95);
    o.connect(g).connect(Music.master);
    o.start(start);
    o.stop(start + dur);
  }

  function scheduleLoop() {
    if (!Music.ctx) return;
    const now = Music.ctx.currentTime + 0.05;
    let t = now;
    // melody
    MELODY.forEach(([freq, beats]) => {
      const dur = beats * beat;
      if (freq) {
        tone(freq, t, dur, 'triangle', 0.14);
        tone(freq * 2, t, dur * 0.6, 'sine', 0.04); // soft shimmer
      }
      t += dur;
    });
    const loopLen = t - now;
    // bass — one note every 2 beats across the loop
    let bt = now;
    let bi = 0;
    while (bt < now + loopLen - 0.001) {
      tone(BASS[bi % BASS.length], bt, beat * 1.9, 'sine', 0.10);
      bt += beat * 2;
      bi++;
    }
    // gentle high sparkle every loop
    tone(N.C5 * 2, now + loopLen * 0.5, beat * 0.5, 'sine', 0.03);

    Music._timer = setTimeout(scheduleLoop, loopLen * 1000);
  }

  Music.ensureStarted = function () {
    if (Music.started || !Music.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      Music.ctx = new AC();
      Music.master = Music.ctx.createGain();
      Music.master.gain.value = 0.5;
      Music.master.connect(Music.ctx.destination);
      Music.started = true;
      if (Music.ctx.state === 'suspended') Music.ctx.resume();
      scheduleLoop();
    } catch (e) {
      /* audio not available */
    }
  };

  Music.setEnabled = function (on) {
    Music.enabled = on;
    if (!Music.ctx) {
      if (on) Music.ensureStarted();
      return;
    }
    Music.master.gain.setTargetAtTime(on ? 0.5 : 0.0001, Music.ctx.currentTime, 0.1);
    if (on && Music.ctx.state === 'suspended') Music.ctx.resume();
  };

  // Short happy chime for correct answers / celebrations.
  Music.chime = function (kind) {
    if (!Music.ctx || !Music.enabled) return;
    const now = Music.ctx.currentTime + 0.01;
    const notes = kind === 'win'
      ? [N.C5, N.E5, N.G5, N.C5 * 2]
      : [N.E5, N.G5, N.C5 * 2];
    notes.forEach((f, i) => tone(f, now + i * 0.09, 0.22, 'triangle', 0.16));
  };

  Music.buzz = function () {
    if (!Music.ctx || !Music.enabled) return;
    const now = Music.ctx.currentTime + 0.01;
    tone(N.A4 * 0.75, now, 0.16, 'sine', 0.10);
  };

  window.Music = Music;
})();
