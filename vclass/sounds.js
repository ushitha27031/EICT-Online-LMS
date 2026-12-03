/* ============================================================
   EICT Virtual Academy — sounds made in the browser (no files,
   nothing to download, no one else's music).
   fanfare(): an award-ceremony fanfare for the Hall of Fame —
   a timpani roll, trumpets and horns, a cymbal crash and a big
   final chord, about ten seconds, then silence.
   ============================================================ */
let AC = null, playing = null;
const KEY = 'vc.sound';
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
export const setSound = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} if (!on) stopFanfare(); };
const ctx = () => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
const hz = n => 440 * Math.pow(2, (n - 69) / 12);                 /* MIDI note number → frequency */
const N = { Bb2: 46, F3: 53, Bb3: 58, C4: 60, D4: 62, Eb4: 63, F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, D5: 74, Eb5: 75, F5: 77, G5: 79, Bb5: 82 };

export function stopFanfare() { if (playing) { try { playing.gain.cancelScheduledValues(0); playing.gain.setTargetAtTime(0, AC.currentTime, 0.08); } catch (e) {} playing = null; } }

export function fanfare(offline) {             /* offline: an OfflineAudioContext, to record it */
  if (!offline && !soundOn()) return;
  let a; try { a = offline || ctx(); } catch (e) { return; }
  stopFanfare();
  const t0 = a.currentTime + 0.05, beat = 0.42;
  /* the hall: a soft reverb and a gentle limiter */
  const master = a.createGain(); master.gain.value = 0.32;
  const comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  const verb = a.createConvolver(), len = a.sampleRate * 2.2, ir = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  verb.buffer = ir; const wet = a.createGain(); wet.gain.value = 0.28;
  master.connect(comp); master.connect(verb); verb.connect(wet); wet.connect(comp); comp.connect(a.destination);
  playing = master;
  const noise = (() => { const b = a.createBuffer(1, a.sampleRate * 2.5, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();

  /* a brass voice: two slightly detuned saws, a filter that opens as the note speaks, a little vibrato */
  function brass(note, at, dur, vol = 0.22, bright = 1) {
    const f = hz(note), g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(f * 1.5, at); lp.frequency.linearRampToValueAtTime(f * 6 * bright, at + 0.06); lp.frequency.exponentialRampToValueAtTime(f * 3.5 * bright, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.035); g.gain.setValueAtTime(vol * 0.85, at + Math.max(0.05, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.12);
    const vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 5.2; vg.gain.value = dur > 0.6 ? f * 0.006 : 0; vib.connect(vg);
    [-4, 4].forEach(cents => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; vg.connect(o.frequency); o.connect(lp); o.start(at); o.stop(at + dur + 0.2); });
    vib.start(at); vib.stop(at + dur + 0.2); lp.connect(g); g.connect(master);
  }
  function chord(notes, at, dur, vol = 0.1) { notes.forEach(n => brass(n, at, dur, vol, 0.7)); }
  function timp(at, vol = 0.5, note = N.Bb2) {
    const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz(note) * 1.5, at); o.frequency.exponentialRampToValueAtTime(hz(note), at + 0.08);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9); o.connect(g); g.connect(master); o.start(at); o.stop(at + 1);
    const s = a.createBufferSource(), sg = a.createGain(), bp = a.createBiquadFilter(); s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = 180; sg.gain.setValueAtTime(vol * 0.5, at); sg.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
    s.connect(bp); bp.connect(sg); sg.connect(master); s.start(at); s.stop(at + 0.2);
  }
  function crash(at, vol = 0.22, dur = 2.2) {
    const s = a.createBufferSource(), g = a.createGain(), hp = a.createBiquadFilter(); s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 5200;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(hp); hp.connect(g); g.connect(master); s.start(at); s.stop(at + dur);
  }

  /* 1. a timpani roll that swells */
  for (let i = 0; i < 18; i++) timp(t0 + i * 0.065, 0.05 + i * 0.02);
  /* 2. the call: three quick notes and a climb */
  let t = t0 + 1.2;
  crash(t, 0.18); timp(t, 0.6); chord([N.Bb3, N.D4, N.F4], t, beat * 1.4, 0.07);
  const tri = beat / 3;
  [[N.F4, tri], [N.F4, tri], [N.F4, tri], [N.Bb4, beat], [N.D5, beat], [N.F5, beat * 2]].forEach(([n, d]) => { brass(n, t, d * 0.94); t += d; });
  chord([N.Bb3, N.F4, N.D4], t - beat * 2, beat * 2, 0.06); timp(t - beat * 2, 0.4, N.F3);
  /* 3. the answer, a step higher */
  [[N.Eb5, tri], [N.D5, tri], [N.C5, tri], [N.D5, beat], [N.Bb4, beat], [N.C5, beat / 2], [N.D5, beat / 2], [N.Eb5, beat]].forEach(([n, d]) => { brass(n, t, d * 0.94); t += d; });
  chord([N.Eb4, N.G4, N.Bb3], t - beat * 3.5, beat * 1.8, 0.06); chord([N.F4, N.A4, N.C4], t - beat * 1.5, beat * 1.5, 0.06); timp(t - beat * 1.5, 0.45, N.F3);
  /* 4. the big finish: a long Bb major chord with a cymbal, swelling then fading */
  crash(t, 0.26, 3.2); timp(t, 0.7); timp(t + beat, 0.5); timp(t + beat * 1.5, 0.55);
  brass(N.F5, t, 3.6, 0.24); brass(N.Bb5, t + beat, 3.0, 0.12); timp(t + beat * 6, 0.5); timp(t + beat * 6.5, 0.6);
  chord([N.Bb3, N.D4, N.F4, N.Bb4, N.D5], t, 3.9, 0.075); crash(t + beat * 6.5, 0.16, 2.2);
  const end = t + 4.6;
  master.gain.setValueAtTime(0.32, t + 3.0); master.gain.linearRampToValueAtTime(0.0001, Math.min(end, t0 + 10));
  setTimeout(() => { if (playing === master) playing = null; }, (Math.min(end, t0 + 10) - a.currentTime + 0.3) * 1000);
}
