// Every sound is a small oscillator gesture made on the spot: no files, no
// network, just WebAudio tones shaped to read instantly (chop, pickup, bite).
let context = null;

function ensureContext() {
  try {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type = 'sine', gainValue = 0.08, slideTo = null) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish; a silent game still plays.
  }
}

export function playChop() { tone(180, 0.09, 'square', 0.06, 90); }
export function playMine() { tone(320, 0.08, 'triangle', 0.07, 180); }
export function playPickup() { tone(660, 0.12, 'sine', 0.08, 990); }
export function playEat() { tone(420, 0.16, 'sine', 0.07, 560); }
export function playBuild() { tone(240, 0.14, 'triangle', 0.09, 360); tone(480, 0.2, 'sine', 0.05, 720); }
export function playHurt() { tone(140, 0.2, 'sawtooth', 0.09, 70); }
export function playDenied() { tone(200, 0.12, 'square', 0.05, 150); }
export function playNightSting() { tone(392, 0.5, 'sine', 0.07, 370); tone(294, 0.7, 'sine', 0.06, 262); }
export function playDawnChime() { tone(523, 0.25, 'sine', 0.06); tone(784, 0.35, 'sine', 0.05); }
export function playGameOver() { tone(330, 0.4, 'triangle', 0.08, 220); tone(220, 0.6, 'triangle', 0.08, 165); }
export function playClick() { tone(520, 0.06, 'sine', 0.05); }
