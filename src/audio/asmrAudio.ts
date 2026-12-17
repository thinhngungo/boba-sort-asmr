/**
 * Warm ASMR Sound Effects + Cozy Lo-fi Background Music Synthesizer
 * Works 100% offline with zero external audio assets.
 * Tuned in warm low/mid frequencies with a master low-pass filter so nothing sounds harsh or piercing.
 */
class AsmrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;

  private soundEnabled = true;
  private musicEnabled = true;
  private noiseBuffer: AudioBuffer | null = null;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private isHidden = false;

  public setEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(enabled ? 0.9 : 0, this.ctx.currentTime, 0.04);
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(enabled && !this.isHidden ? 0.24 : 0, this.ctx.currentTime, 0.15);
    }
    if (enabled && !this.isHidden) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public setAppHidden(hidden: boolean): void {
    this.isHidden = hidden;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(
        this.musicEnabled && !hidden ? 0.24 : 0,
        this.ctx.currentTime,
        0.1
      );
    }
    if (hidden) {
      this.stopBgmLoop();
    } else if (this.musicEnabled && this.ctx) {
      this.startBgmLoop();
    }
  }

  public unlockAndStartMusic(): void {
    const ctx = this.ensureContext(true);
    if (ctx && this.musicEnabled && !this.isHidden) {
      this.startBgmLoop();
    }
  }

  private ensureContext(forMusic = false): AudioContext | null {
    if (!forMusic && !this.soundEnabled) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master warm low-pass filter removes all harsh high-frequency ringing
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.setValueAtTime(2100, this.ctx.currentTime);
      warmFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.setValueAtTime(0.85, this.ctx.currentTime);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(this.soundEnabled ? 0.9 : 0, this.ctx.currentTime);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(this.musicEnabled ? 0.24 : 0, this.ctx.currentTime);

      this.sfxBus.connect(warmFilter);
      this.musicBus.connect(warmFilter);
      warmFilter.connect(this.masterBus);
      this.masterBus.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 1.4);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Deep brown/pink noise for creamy, velvety liquid flow
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.998 * b0 + white * 0.022;
        b1 = 0.988 * b1 + white * 0.026;
        b2 = 0.96 * b2 + white * 0.032;
        data[i] = (b0 + b1 + b2) * 1.35;
      }
      this.noiseBuffer = buffer;
    }

    if (this.musicEnabled && !this.isHidden && this.bgmTimer === null) {
      this.startBgmLoop();
    }

    return this.ctx;
  }

  /** Cozy Lo-fi Café Chord Loop (Fmaj7 -> Em7 -> Dm7 -> Cmaj7) */
  private startBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null || !this.musicEnabled || this.isHidden) return;
    if (!this.ctx || !this.musicBus) return;

    // Warm chord voicings in middle octave (Hz)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ];
    // Gentle pentatonic melody notes over each chord
    const melodies: number[][] = [
      [523.25, 440.0, 392.0, 440.0],
      [493.88, 392.0, 329.63, 392.0],
      [440.0, 349.23, 329.63, 293.66],
      [392.0, 329.63, 293.66, 261.63],
    ];

    const playStep = () => {
      if (!this.ctx || !this.musicBus || !this.musicEnabled || this.isHidden) return;
      if (this.ctx.state === 'suspended') return;

      const now = this.ctx.currentTime;
      const barIdx = Math.floor(this.bgmStep / 4) % chords.length;
      const beatInBar = this.bgmStep % 4;

      // On beat 0 of each bar, play warm Rhodes-like sustained chord pad
      if (beatInBar === 0) {
        const chord = chords[barIdx];
        chord.forEach((freq, idx) => {
          if (!this.ctx || !this.musicBus) return;
          const t = now + idx * 0.035;
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(680, t);

          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.085, t + 0.18);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + 2.85);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.musicBus);

          osc.start(t);
          osc.stop(t + 2.9);
        });
      }

      // Soft chill melody note on beats 0, 2, 3
      if (beatInBar === 0 || beatInBar === 2 || beatInBar === 3) {
        const noteFreq = melodies[barIdx][beatInBar];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

        osc.connect(gain);
        gain.connect(this.musicBus);
        osc.start(now);
        osc.stop(now + 0.9);
      }

      this.bgmStep = (this.bgmStep + 1) % 16;
    };

    // ~750ms per beat (~80 BPM chill tempo)
    playStep();
    this.bgmTimer = window.setInterval(playStep, 760);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  /** Soft wooden/ceramic cup lift tap */
  public playSelect(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

    osc.connect(gain);
    gain.connect(this.sfxBus);

    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Gentle cup set-down tap */
  public playDeselect(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** Soft muted wood thud for invalid target */
  public playInvalid(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Warm ASMR bubbly liquid pouring sound.
   * Kept in smooth low-mid frequencies (240–580 Hz) so it feels relaxing, never harsh.
   */
  public playPour(amount: number, targetCurrentFill: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxBus) return;
    const now = ctx.currentTime;
    const duration = Math.min(0.54, 0.24 + amount * 0.09);

    // 1. Soft velvety liquid stream
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = 320 + targetCurrentFill * 65;
    const endFreq = startFreq + amount * 95;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filter.Q.setValueAtTime(1.6, now);

    const streamGain = ctx.createGain();
    streamGain.gain.setValueAtTime(0.001, now);
    streamGain.gain.linearRampToValueAtTime(0.14, now + 0.055);
    streamGain.gain.setValueAtTime(0.12, now + duration - 0.07);
    streamGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(streamGain);
    streamGain.connect(this.sfxBus);

    noise.start(now);
    noise.stop(now + duration + 0.02);

    // 2. Warm gentle water bubble bloops
    const dropletCount = 3 + amount * 2;
    for (let i = 0; i < dropletCount; i++) {
      const progress = i / Math.max(1, dropletCount - 1);
      const t = now + 0.03 + progress * (duration - 0.08) + (Math.random() * 0.015 - 0.007);
      const baseHz = 230 + (targetCurrentFill + progress * amount) * 72 + Math.random() * 20;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.28, t + 0.055);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);

      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.072);
    }
  }

  /** Soft cork pop + warm low-mid kalimba chord on cup complete */
  public playCupComplete(comboIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;

    // 1. Soft cork/lid pop
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(220, now);
    popOsc.frequency.exponentialRampToValueAtTime(520, now + 0.05);
    popGain.gain.setValueAtTime(0.11, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    popOsc.connect(popGain);
    popGain.connect(this.sfxBus);
    popOsc.start(now);
    popOsc.stop(now + 0.065);

    // 2. Warm mellow pentatonic chime (octave 4, soothing)
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const baseIdx = comboIndex % (pentatonic.length - 2);
    const notes = [pentatonic[baseIdx], pentatonic[baseIdx + 1], pentatonic[baseIdx + 2]];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + 0.045 + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);

      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  /** Soft warm shimmer when a Mystery "?" layer reveals */
  public playMysteryReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const freqs = [392.0, 493.88, 587.33];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.3);

      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Cozy warm harp arpeggio on Level Clear */
  public playLevelWin(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33];

    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);

      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  /** Soft coin chime */
  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const asmrAudio = new AsmrAudioEngine();
