// Bleach Fighters Arena — Multi-Track Anime & 1991 CPS-1 Arcade Sound Engine
// Combines punchy 90s fighting-game SFX and 6 full Bleach-inspired multi-channel stereo BGM tracks
// (Title/Menu Rock, Fighter Select Groove, Soul Society Shamisen/Taiko, Hueco Mundo Flamenco,
// Final Boss Orchestral Metal, and Victory Theme) with dynamic SF2 "HURRY UP!" pinch tempo boost.

import { AnimeVoiceCue, voicePlayer } from './voicePlayer';

export type BgmTrack =
  | 'menu'
  | 'select'
  | 'soulSociety'
  | 'huecoMundo'
  | 'boss'
  | 'victory';

interface TrackComposition {
  bpm: number;
  allowPinch: boolean;
  leadStyle: 'guitar' | 'brass' | 'shamisen' | 'flamenco' | 'organ' | 'victoryLead';
  arpStyle: 'koto' | 'flamenco' | 'synth' | 'harp' | 'none';
  drumStyle: 'rock' | 'taiko' | 'flamenco' | 'boss' | 'groove' | 'victory';
  bass: number[]; // MIDI notes (0 = rest)
  lead: number[]; // MIDI notes (0 = rest)
  arp: number[]; // MIDI notes (0 = rest)
  chords: number[][]; // 1 chord per 8 steps (half bar)
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 64-step (4-bar at 16th-note resolution) Bleach & CPS-1 arcade compositions
const TRACKS: Record<BgmTrack, TrackComposition> = {
  // 1. Energetic Bleach Anime Rock Title & Main Menu Anthem (A minor -> F -> G -> E7)
  menu: {
    bpm: 132,
    allowPinch: false,
    leadStyle: 'guitar',
    arpStyle: 'synth',
    drumStyle: 'rock',
    bass: [
      45, 0, 45, 45, 0, 45, 48, 0, 45, 0, 45, 48, 50, 0, 48, 45,
      41, 0, 41, 41, 0, 41, 45, 0, 43, 0, 43, 43, 0, 43, 47, 43,
      45, 0, 45, 45, 0, 45, 48, 0, 45, 0, 45, 50, 52, 0, 50, 48,
      41, 0, 41, 43, 0, 43, 40, 0, 40, 0, 44, 47, 52, 0, 47, 44,
    ],
    lead: [
      69, 0, 72, 0, 74, 0, 72, 71, 69, 0, 64, 0, 67, 0, 69, 0,
      65, 0, 69, 0, 72, 0, 71, 0, 67, 0, 71, 0, 74, 0, 76, 0,
      81, 0, 79, 76, 74, 0, 72, 74, 76, 0, 72, 0, 69, 0, 72, 0,
      74, 0, 76, 0, 79, 0, 76, 0, 76, 0, 74, 71, 68, 0, 71, 0,
    ],
    arp: [
      57, 60, 64, 60, 57, 60, 64, 69, 57, 60, 64, 60, 57, 60, 64, 67,
      53, 57, 60, 57, 53, 57, 60, 65, 55, 59, 62, 59, 55, 59, 62, 67,
      57, 60, 64, 60, 57, 60, 64, 69, 57, 60, 64, 60, 57, 60, 64, 67,
      53, 57, 60, 64, 55, 59, 62, 67, 52, 56, 59, 64, 59, 56, 52, 56,
    ],
    chords: [
      [57, 60, 64],
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [57, 60, 64],
      [57, 60, 64],
      [53, 57, 60],
      [52, 56, 59],
    ],
  },

  // 2. Classic Street Fighter II / Arcade Character & Stage Select Groove (D minor funk-brass)
  select: {
    bpm: 138,
    allowPinch: false,
    leadStyle: 'brass',
    arpStyle: 'synth',
    drumStyle: 'groove',
    bass: [
      38, 0, 38, 0, 50, 0, 48, 45, 38, 0, 38, 41, 0, 43, 45, 0,
      46, 0, 46, 0, 48, 0, 48, 0, 45, 0, 45, 43, 41, 0, 40, 0,
    ],
    lead: [
      74, 0, 0, 77, 0, 76, 74, 0, 72, 0, 74, 0, 69, 0, 0, 0,
      70, 0, 74, 0, 76, 0, 79, 0, 81, 0, 79, 77, 76, 0, 72, 0,
    ],
    arp: [
      62, 65, 69, 65, 62, 65, 69, 74, 62, 65, 69, 65, 62, 65, 69, 72,
      58, 62, 65, 62, 60, 64, 67, 64, 57, 61, 64, 69, 64, 61, 57, 61,
    ],
    chords: [
      [62, 65, 69],
      [62, 65, 69],
      [58, 62, 65],
      [60, 64, 67],
    ],
  },

  // 3. Soul Society — Seireitei Shamisen, Taiko & Heroic Anime Guitar Battle (E In-Sen / Minor)
  soulSociety: {
    bpm: 148,
    allowPinch: true,
    leadStyle: 'shamisen',
    arpStyle: 'koto',
    drumStyle: 'taiko',
    bass: [
      40, 40, 0, 40, 43, 0, 45, 0, 40, 40, 0, 40, 47, 0, 45, 43,
      41, 41, 0, 41, 45, 0, 48, 0, 47, 0, 47, 45, 43, 0, 42, 0,
      40, 40, 0, 40, 47, 0, 45, 0, 43, 43, 0, 43, 45, 0, 47, 0,
      48, 0, 48, 47, 45, 0, 43, 0, 47, 0, 47, 47, 52, 0, 47, 0,
    ],
    lead: [
      76, 0, 77, 76, 71, 0, 69, 71, 76, 0, 79, 0, 81, 0, 79, 76,
      77, 0, 76, 71, 69, 0, 64, 0, 71, 0, 76, 77, 79, 0, 76, 0,
      83, 0, 81, 79, 76, 0, 71, 76, 79, 0, 81, 0, 83, 0, 88, 0,
      84, 0, 83, 81, 79, 0, 76, 77, 76, 0, 71, 0, 76, 0, 0, 0,
    ],
    arp: [
      64, 65, 71, 76, 71, 65, 64, 71, 64, 67, 71, 76, 71, 67, 64, 71,
      65, 69, 72, 77, 72, 69, 65, 72, 63, 66, 71, 75, 71, 66, 63, 71,
      64, 67, 71, 76, 79, 76, 71, 67, 67, 71, 74, 79, 74, 71, 67, 74,
      60, 64, 67, 72, 69, 72, 76, 72, 59, 63, 66, 71, 75, 71, 66, 63,
    ],
    chords: [
      [52, 59, 64],
      [52, 59, 64],
      [53, 57, 60],
      [59, 63, 66],
      [52, 55, 59],
      [55, 59, 62],
      [48, 52, 55],
      [59, 63, 66],
    ],
  },

  // 4. Hueco Mundo — Espada Spanish Flamenco Battle (A Phrygian Dominant — Clavar La Espada spirit!)
  huecoMundo: {
    bpm: 154,
    allowPinch: true,
    leadStyle: 'flamenco',
    arpStyle: 'flamenco',
    drumStyle: 'flamenco',
    bass: [
      45, 0, 45, 45, 0, 46, 45, 0, 45, 0, 49, 0, 50, 0, 49, 46,
      46, 0, 46, 46, 0, 50, 46, 0, 43, 0, 43, 45, 46, 0, 45, 0,
      45, 0, 45, 49, 0, 52, 49, 0, 50, 0, 50, 49, 46, 0, 45, 0,
      46, 0, 46, 50, 48, 0, 46, 0, 45, 0, 45, 49, 52, 0, 45, 0,
    ],
    lead: [
      76, 0, 77, 76, 73, 0, 70, 73, 76, 0, 79, 77, 76, 0, 73, 0,
      74, 0, 77, 0, 76, 74, 70, 0, 69, 0, 70, 73, 74, 0, 76, 0,
      81, 0, 82, 81, 79, 77, 76, 73, 74, 0, 77, 76, 74, 73, 70, 0,
      70, 73, 76, 77, 79, 0, 77, 76, 73, 0, 70, 69, 69, 0, 0, 0,
    ],
    arp: [
      57, 61, 64, 69, 64, 61, 57, 64, 57, 61, 64, 70, 64, 61, 57, 61,
      58, 62, 65, 70, 65, 62, 58, 65, 55, 58, 62, 67, 62, 58, 55, 58,
      57, 61, 64, 69, 73, 69, 64, 61, 62, 65, 69, 74, 69, 65, 62, 65,
      58, 62, 65, 70, 67, 65, 62, 58, 57, 61, 64, 69, 64, 61, 57, 61,
    ],
    chords: [
      [57, 61, 64],
      [57, 61, 64],
      [58, 62, 65],
      [55, 58, 62],
      [57, 61, 64],
      [62, 65, 69],
      [58, 62, 65],
      [57, 61, 64],
    ],
  },

  // 5. Final Boss / Thousand-Year Blood War (C minor dramatic orchestral organ + shred guitar)
  boss: {
    bpm: 160,
    allowPinch: true,
    leadStyle: 'organ',
    arpStyle: 'synth',
    drumStyle: 'boss',
    bass: [
      36, 36, 36, 36, 39, 39, 43, 0, 36, 36, 36, 36, 44, 44, 43, 0,
      41, 41, 41, 41, 44, 44, 43, 0, 35, 35, 35, 35, 38, 38, 43, 0,
      36, 36, 36, 48, 39, 39, 43, 0, 44, 44, 44, 43, 41, 41, 39, 0,
      38, 38, 41, 44, 43, 43, 47, 43, 36, 36, 43, 36, 48, 0, 47, 0,
    ],
    lead: [
      72, 0, 75, 0, 79, 0, 78, 79, 80, 0, 79, 75, 74, 0, 71, 0,
      72, 0, 77, 0, 80, 0, 79, 77, 75, 0, 74, 72, 71, 0, 67, 0,
      84, 0, 83, 84, 87, 0, 86, 84, 80, 0, 79, 77, 75, 0, 79, 0,
      77, 0, 75, 74, 79, 0, 83, 0, 84, 0, 79, 75, 72, 0, 0, 0,
    ],
    arp: [
      60, 63, 67, 72, 67, 63, 60, 67, 60, 63, 67, 72, 68, 63, 60, 63,
      53, 56, 60, 65, 60, 56, 53, 60, 55, 59, 62, 67, 62, 59, 55, 59,
      60, 63, 67, 72, 75, 72, 67, 63, 56, 60, 63, 68, 63, 60, 56, 60,
      53, 56, 60, 65, 55, 59, 62, 67, 60, 63, 67, 72, 67, 63, 60, 63,
    ],
    chords: [
      [48, 51, 55],
      [48, 51, 55],
      [53, 56, 60],
      [55, 59, 62],
      [48, 51, 55],
      [56, 60, 63],
      [53, 56, 60],
      [55, 59, 62],
    ],
  },

  // 6. Triumphant Heroic Bleach & Arcade Victory Anthem (64-step D Major -> Bm -> G -> A7 -> D resolution)
  victory: {
    bpm: 128,
    allowPinch: false,
    leadStyle: 'victoryLead',
    arpStyle: 'harp',
    drumStyle: 'victory',
    bass: [
      // Bar 1: D major -> A/C# -> B minor
      38, 0, 38, 0, 45, 0, 38, 45, 47, 0, 47, 0, 42, 0, 47, 45,
      // Bar 2: G major -> A major (uplifting climb)
      43, 0, 43, 0, 47, 0, 43, 47, 45, 0, 45, 0, 49, 0, 52, 45,
      // Bar 3: D major -> F# minor -> G major
      38, 0, 38, 0, 45, 0, 50, 0, 42, 0, 42, 0, 45, 0, 42, 0,
      // Bar 4: G major -> A7 -> D heroic turnaround
      43, 0, 43, 47, 45, 0, 45, 49, 38, 0, 45, 0, 50, 0, 45, 0,
    ],
    lead: [
      // Bar 1: Soaring D major victory motif
      74, 0, 78, 0, 81, 0, 0, 78, 83, 0, 81, 78, 74, 0, 71, 0,
      // Bar 2: Rising triumphant phrase
      71, 0, 74, 0, 79, 0, 78, 76, 78, 0, 76, 73, 76, 0, 81, 0,
      // Bar 3: High heroic climax
      86, 0, 85, 81, 78, 0, 81, 0, 83, 0, 81, 78, 76, 0, 73, 0,
      // Bar 4: Grand arcade cadence back to tonic D
      74, 0, 79, 0, 81, 0, 85, 0, 86, 0, 0, 81, 86, 0, 0, 0,
    ],
    arp: [
      // Sparkling harp/bell arpeggios in D major
      62, 66, 69, 74, 69, 66, 62, 69, 59, 62, 66, 71, 66, 62, 59, 66,
      55, 59, 62, 67, 71, 67, 62, 59, 57, 61, 64, 69, 73, 69, 64, 61,
      62, 66, 69, 74, 78, 74, 69, 66, 54, 57, 61, 66, 69, 66, 61, 57,
      55, 59, 62, 67, 57, 61, 64, 69, 62, 66, 69, 74, 78, 74, 69, 66,
    ],
    chords: [
      [62, 66, 69, 74], // Dmaj
      [59, 62, 66, 71], // Bm
      [55, 59, 62, 67], // Gmaj
      [57, 61, 64, 69], // Amaj
      [62, 66, 69, 74], // Dmaj
      [54, 57, 61, 66], // F#m
      [55, 59, 62, 67], // Gmaj
      [57, 61, 64, 71], // A7add9
    ],
  },
};

export function getStageBgmTrack(stageId: string, p2Id?: string, isBossFight = false): BgmTrack {
  if (
    isBossFight ||
    stageId === 'wahrwelt' ||
    stageId === 'silbern' ||
    stageId === 'soul-king-palace' ||
    p2Id === 'yhwach' ||
    p2Id === 'aizen'
  ) {
    return 'boss';
  }
  if (stageId === 'hueco-mundo' || stageId === 'las-noches' || stageId === 'muken') {
    return 'huecoMundo';
  }
  return 'soulSociety';
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;

  private sfxVol = 0.55;
  private musicVol = 0.38;
  private voiceVol = 0.88;

  private bgmTimer: number | null = null;
  private victoryIntroTimer: number | null = null;
  private bgmStep = 0;
  private bgmPinch = false;
  private bgmRunning = false;
  private activeTrack: BgmTrack = 'menu';
  private desiredTrack: BgmTrack | null = null;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      this.ctx = ctx;
      this.setupMusicBus(ctx);
      voicePlayer.attachContext(ctx, (dur) => this.duckMusic(dur));
      voicePlayer.setVolume(this.voiceVol);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupMusicBus(ctx: AudioContext) {
    const bus = ctx.createGain();
    bus.gain.value = 1;

    // Warm studio polish filter + compressor so multi-layer anime tracks stay punchy & clean
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 8400;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 14;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.14;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.musicVol;

    const duckGain = ctx.createGain();
    duckGain.gain.value = 1;

    // Subtle stereo slapback echo send for leads, koto & flamenco guitar
    const delaySend = ctx.createGain();
    delaySend.gain.value = 0.22;
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.215;
    const delayFb = ctx.createGain();
    delayFb.gain.value = 0.28;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 3200;

    delaySend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFb);
    delayFb.connect(delay);
    delayFilter.connect(comp);

    bus.connect(warmth);
    warmth.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(duckGain);
    duckGain.connect(ctx.destination);

    this.musicBus = bus;
    this.musicMasterGain = masterGain;
    this.musicDuckGain = duckGain;
    this.delaySend = delaySend;

    // Pre-generate shared lo-fi grit noise buffer (1 sec)
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let hold = 0;
    for (let i = 0; i < len; i++) {
      if (i % 3 === 0) hold = Math.random() * 2 - 1;
      data[i] = hold;
    }
    this.noiseBuffer = buf;

    // Soft overdrive curve for anime rock electric guitar leads
    const curve = new Float32Array(new ArrayBuffer(256 * 4));
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = ((3 + 12) * x * 20 * (Math.PI / 180)) / (Math.PI + 12 * Math.abs(x));
    }
    this.distortionCurve = curve;
  }

  /** Smoothly lowers BGM slightly while a Japanese character voice line plays */
  duckMusic(durationSec: number) {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const g = this.musicDuckGain.gain;
    const target = this.activeTrack === 'victory' ? 0.78 : 0.62;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(target, now + 0.04);
    g.setValueAtTime(target, now + Math.max(0.25, durationSec - 0.15));
    g.linearRampToValueAtTime(1.0, now + durationSec + 0.25);
  }

  /** Unlock audio on first user click/keypress and kick off the active screen's BGM */
  unlock() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.desiredTrack && this.musicVol > 0.01 && !this.bgmRunning) {
      this.playBgm(this.desiredTrack);
    }
  }

  setVolumes(sfx: number, music: number, voice?: number) {
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.musicVol = Math.max(0, Math.min(1, music));
    if (typeof voice === 'number') {
      this.voiceVol = Math.max(0, Math.min(1, voice));
      voicePlayer.setVolume(this.voiceVol);
    }
    if (this.musicMasterGain && this.ctx) {
      this.musicMasterGain.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.03);
    }
    if (this.musicVol <= 0.01) {
      this.stopMusic(false);
    } else if (this.desiredTrack && !this.bgmRunning && this.ctx && this.ctx.state === 'running') {
      this.playBgm(this.desiredTrack);
    }
  }

  setVoiceVolume(vol: number) {
    this.voiceVol = Math.max(0, Math.min(1, vol));
    voicePlayer.setVolume(this.voiceVol);
  }

  playVoice(fighterId: string, cue: AnimeVoiceCue, channelId: 0 | 1 | 2 = 0) {
    if (this.voiceVol <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    voicePlayer.play(fighterId, cue, channelId);
  }

  preloadVoice(fighterId: string) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    voicePlayer.preloadFighter(fighterId);
  }

  stopVoices() {
    voicePlayer.stopAll();
  }

  // === SFX SYNTHESIS ===

  private playTone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ) {
    if (this.sfxVol <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.sfxVol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** Classic 2-operator YM2151 FM Brass / Synth Note */
  private playFmNote(
    carrierFreq: number,
    modRatio: number,
    modDepth: number,
    dur: number,
    gainPeak: number,
    delay = 0,
    isMusic = false
  ) {
    const vol = isMusic ? this.musicVol : this.sfxVol;
    if (vol <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const outGain = ctx.createGain();

    carrier.type = 'sawtooth';
    mod.type = 'square';
    carrier.frequency.setValueAtTime(carrierFreq, now);
    mod.frequency.setValueAtTime(carrierFreq * modRatio, now);

    modGain.gain.setValueAtTime(modDepth, now);
    modGain.gain.exponentialRampToValueAtTime(Math.max(5, modDepth * 0.15), now + dur);

    outGain.gain.setValueAtTime(0.0001, now);
    outGain.gain.linearRampToValueAtTime(gainPeak * (isMusic ? 1 : vol), now + 0.007);
    outGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(outGain);
    outGain.connect(isMusic && this.musicBus ? this.musicBus : ctx.destination);

    mod.start(now);
    carrier.start(now);
    mod.stop(now + dur + 0.02);
    carrier.stop(now + dur + 0.02);
  }

  private playNoise(dur: number, gainPeak: number, filterFreq = 1800, delay = 0, isMusic = false) {
    const vol = isMusic ? this.musicVol : this.sfxVol;
    if (vol <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak * (isMusic ? 1 : vol), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(isMusic && this.musicBus ? this.musicBus : ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  menuMove() {
    this.playTone(587.33, 740, 0.04, 'square', 0.14);
  }

  menuConfirm() {
    this.playFmNote(523.25, 2, 180, 0.075, 0.16, 0);
    this.playFmNote(783.99, 2, 220, 0.11, 0.18, 0.055);
  }

  menuBack() {
    this.playTone(440, 220, 0.08, 'square', 0.15);
  }

  slash() {
    this.playNoise(0.075, 0.28, 2600);
    this.playTone(480, 145, 0.075, 'sawtooth', 0.15);
  }

  hitLight() {
    this.playNoise(0.055, 0.38, 1650);
    this.playTone(250, 72, 0.075, 'square', 0.28);
  }

  hitHeavy() {
    this.playNoise(0.13, 0.52, 950);
    this.playTone(195, 42, 0.16, 'sawtooth', 0.36);
    this.playTone(92, 34, 0.14, 'square', 0.24, 0.02);
  }

  block() {
    this.playTone(1120, 680, 0.055, 'triangle', 0.26);
    this.playNoise(0.045, 0.22, 3400);
  }

  guardBreak() {
    this.playNoise(0.24, 0.48, 2200);
    this.playTone(660, 110, 0.26, 'sawtooth', 0.34);
    this.playTone(1320, 990, 0.1, 'square', 0.16, 0.12);
    this.playTone(1568, 1174, 0.12, 'square', 0.16, 0.22);
  }

  shunpo() {
    this.playTone(1240, 310, 0.085, 'sine', 0.22);
    this.playNoise(0.06, 0.18, 4200);
  }

  projectile() {
    this.playFmNote(220, 1.5, 420, 0.16, 0.24, 0);
    this.playTone(280, 820, 0.14, 'sawtooth', 0.2);
    this.playNoise(0.14, 0.24, 1850);
  }

  superFreeze(isMax: boolean) {
    this.playFmNote(330, 2, 520, 0.22, 0.28, 0);
    this.playFmNote(660, 2, 640, 0.3, 0.24, 0.05);
    this.playTone(990, 1760, 0.28, 'square', 0.18, 0.08);
    if (isMax) {
      this.playTone(120, 38, 0.44, 'sawtooth', 0.4, 0.08);
      this.playNoise(0.32, 0.36, 1100, 0.04);
    }
  }

  ko() {
    this.playTone(210, 46, 0.34, 'sawtooth', 0.44, 0);
    this.playNoise(0.28, 0.46, 780, 0);

    this.playTone(185, 42, 0.32, 'sawtooth', 0.28, 0.24);
    this.playNoise(0.24, 0.28, 680, 0.24);

    this.playTone(165, 38, 0.34, 'sawtooth', 0.17, 0.48);
    this.playNoise(0.22, 0.16, 580, 0.48);
  }

  roundAnnounce() {
    this.playFmNote(392.0, 2, 220, 0.1, 0.22, 0);
    this.playFmNote(523.25, 2, 260, 0.16, 0.24, 0.1);
  }

  roundFight() {
    this.playFmNote(523.25, 2, 320, 0.09, 0.24, 0);
    this.playFmNote(659.25, 2, 360, 0.1, 0.24, 0.06);
    this.playFmNote(783.99, 2, 420, 0.22, 0.28, 0.12);
    this.playNoise(0.09, 0.22, 2400, 0.12);
  }

  victoryFanfare() {
    const notes = [
      { f: 523.25, d: 0.09, t: 0 },
      { f: 659.25, d: 0.09, t: 0.095 },
      { f: 783.99, d: 0.09, t: 0.19 },
      { f: 1046.5, d: 0.26, t: 0.285 },
    ];
    for (const n of notes) {
      this.playFmNote(n.f, 2, 260, n.d, 0.22, n.t);
    }
  }

  /** Grand Heroic Brass + Bell + Cymbal Victory Intro leading seamlessly into the Victory Anthem */
  private playVictoryOpeningSting(grand = false) {
    if (this.musicVol <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.musicBus) return;
    const now = ctx.currentTime;

    // Restore full music bus gain for triumphant entrance
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setValueAtTime(this.musicVol, now);
    }

    // D Major triumphant fanfare: A4 -> D5 -> F#5 -> A5 -> D6!
    const brassStabs = [
      { midi: 69, t: 0.0, d: 0.12 },
      { midi: 74, t: 0.13, d: 0.12 },
      { midi: 78, t: 0.26, d: 0.12 },
      { midi: 81, t: 0.39, d: 0.16 },
      { midi: 86, t: 0.56, d: 0.44 },
    ];
    for (const n of brassStabs) {
      const hz = midiToHz(n.midi);
      this.playMusicLead(hz, n.d, 'victoryLead', now + n.t);
      // Warm harmony fifth / octave below on the final hit
      if (n.midi >= 81) {
        this.playMusicLead(midiToHz(n.midi - 7), n.d, 'brass', now + n.t);
      }
    }

    // Heroic timpani & bass hits
    this.playMusicBass(midiToHz(45), 0.16, now);
    this.playMusicBass(midiToHz(38), 0.52, now + 0.56);

    // Bright celebratory chord bloom + crash cymbal shimmer at climax
    this.playMusicPad([62, 66, 69, 74], 0.85, now + 0.54);
    this.playNoise(0.55, 0.14, 6200, 0.56, true);

    // Extra shimmering harp cascade on Arcade / Hardcore clear!
    if (grand) {
      const cascade = [74, 78, 81, 86, 90, 93, 98];
      cascade.forEach((m, idx) => {
        this.playMusicArp(midiToHz(m), 0.28, 'harp', now + 0.56 + idx * 0.045);
      });
    }
  }

  scoreTick() {
    this.playTone(1318.5, 1318.5, 0.026, 'square', 0.13);
  }

  scoreComplete() {
    this.playTone(1046.5, 1046.5, 0.06, 'square', 0.18, 0);
    this.playTone(1567.98, 1567.98, 0.18, 'square', 0.2, 0.06);
  }

  planeFlight() {
    this.playNoise(0.75, 0.22, 620, 0);
    this.playTone(140, 290, 0.35, 'sawtooth', 0.14, 0);
    this.playTone(290, 175, 0.42, 'sawtooth', 0.12, 0.35);
  }

  coinInsert() {
    this.playTone(987.77, 987.77, 0.075, 'square', 0.24);
    this.playTone(1318.51, 1318.51, 0.24, 'square', 0.26, 0.075);
  }

  vsClash() {
    this.playFmNote(146.83, 2, 340, 0.3, 0.28, 0);
    this.playFmNote(220.0, 2, 300, 0.3, 0.24, 0.04);
    this.playFmNote(293.66, 2, 380, 0.38, 0.26, 0.08);
    this.playNoise(0.18, 0.26, 1500, 0.02);
  }

  // === MULTI-TRACK ANIME / ARCADE BGM INSTRUMENTS ===

  private playMusicBass(freq: number, dur: number, now: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.4), now + dur);
    filter.Q.value = 3.0;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    sub.connect(gain);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
  }

  private playMusicLead(
    freq: number,
    dur: number,
    style: TrackComposition['leadStyle'],
    now: number
  ) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    if (style === 'shamisen' || style === 'flamenco') {
      // Crisp plucked string attack (Bleach Soul Society Shamisen / Hueco Mundo Nylon Guitar)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = style === 'shamisen' ? 'sawtooth' : 'triangle';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * (style === 'shamisen' ? 2.0 : 1.003), now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(style === 'shamisen' ? 4200 : 3400, now);
      filter.frequency.exponentialRampToValueAtTime(750, now + dur);
      filter.Q.value = style === 'shamisen' ? 3.5 : 1.5;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      if (this.delaySend) gain.connect(this.delaySend);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
      return;
    }

    if (style === 'guitar') {
      // Driving anime rock overdriven lead guitar (detuned dual saws + waveshaper)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const shaper = ctx.createWaveShaper();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.006, now);

      if (this.distortionCurve) shaper.curve = this.distortionCurve;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1750, now);
      filter.Q.value = 0.85;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc1.connect(shaper);
      osc2.connect(shaper);
      shaper.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      if (this.delaySend) gain.connect(this.delaySend);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
      return;
    }

    if (style === 'organ') {
      // Gothic final-boss pipe organ + shred fifth harmonic
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc3.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 0.5, now);
      osc3.frequency.setValueAtTime(freq * 1.998, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

      osc1.connect(filter);
      osc2.connect(filter);
      osc3.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      if (this.delaySend) gain.connect(this.delaySend);

      osc1.start(now);
      osc2.start(now);
      osc3.start(now);
      osc1.stop(now + dur * 1.15 + 0.02);
      osc2.stop(now + dur * 1.15 + 0.02);
      osc3.stop(now + dur * 1.15 + 0.02);
      return;
    }

    if (style === 'victoryLead') {
      // Soaring heroic anime victory brass + crystalline bell layer
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const bell = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const bellGain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      bell.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.004, now);
      bell.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4200, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + dur);
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      gain.gain.setValueAtTime(0.14, now + Math.max(0.03, dur * 0.65));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

      bellGain.gain.setValueAtTime(0.0001, now);
      bellGain.gain.linearRampToValueAtTime(0.07, now + 0.005);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.24, dur * 0.9));

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      bell.connect(bellGain);
      bellGain.connect(this.musicBus);
      gain.connect(this.musicBus);
      if (this.delaySend) {
        gain.connect(this.delaySend);
        bellGain.connect(this.delaySend);
      }

      osc1.start(now);
      osc2.start(now);
      bell.start(now);
      osc1.stop(now + dur * 1.18 + 0.02);
      osc2.stop(now + dur * 1.18 + 0.02);
      bell.stop(now + dur + 0.02);
      return;
    }

    // Heroic CPS-1 Brass Lead
    this.playFmNote(freq, 1, 210, dur, 0.15, 0, true);
  }

  private playMusicArp(
    freq: number,
    dur: number,
    style: TrackComposition['arpStyle'],
    now: number
  ) {
    if (style === 'none' || !this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type =
      style === 'koto'
        ? 'sawtooth'
        : style === 'flamenco' || style === 'harp'
        ? 'triangle'
        : 'square';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      style === 'harp' ? 5200 : style === 'koto' ? 3200 : 2400,
      now
    );
    filter.frequency.exponentialRampToValueAtTime(style === 'harp' ? 1200 : 600, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(
      style === 'harp' ? 0.11 : style === 'flamenco' ? 0.12 : 0.085,
      now + 0.004
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (style === 'harp' ? dur * 1.55 : dur));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    if (this.delaySend && (style === 'koto' || style === 'flamenco' || style === 'harp')) {
      gain.connect(this.delaySend);
    }

    osc.start(now);
    osc.stop(now + (style === 'harp' ? dur * 1.6 : dur) + 0.02);
  }

  private playMusicPad(chord: number[], dur: number, now: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1350;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.08);
    gain.gain.setValueAtTime(0.06, now + Math.max(0.1, dur - 0.14));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filter.connect(gain);
    gain.connect(this.musicBus);

    for (const midi of chord) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToHz(midi), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
  }

  private playMusicDrums(step: number, style: TrackComposition['drumStyle'], now: number) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const beat = step % 16;

    // Kick drum
    const kickHit =
      style === 'boss'
        ? beat === 0 || beat === 2 || beat === 6 || beat === 8 || beat === 10 || beat === 14
        : style === 'taiko'
        ? beat === 0 || beat === 3 || beat === 8 || beat === 11 || beat === 14
        : style === 'flamenco'
        ? beat === 0 || beat === 6 || beat === 8 || beat === 12
        : style === 'victory'
        ? beat === 0 || beat === 6 || beat === 8 || beat === 10
        : beat === 0 || beat === 6 || beat === 8 || beat === 10;

    if (kickHit) {
      const kOsc = ctx.createOscillator();
      const kGain = ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(style === 'taiko' ? 128 : 152, now);
      kOsc.frequency.exponentialRampToValueAtTime(style === 'taiko' ? 48 : 38, now + 0.09);
      kGain.gain.setValueAtTime(style === 'taiko' ? 0.34 : style === 'victory' ? 0.24 : 0.28, now);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      kOsc.connect(kGain);
      kGain.connect(this.musicBus);
      kOsc.start(now);
      kOsc.stop(now + 0.12);
    }

    // Snare / Taiko Rim / Flamenco Clap / Victory Marching Fill
    const isVictoryFill = style === 'victory' && step % 64 >= 60;
    const snareHit =
      style === 'flamenco'
        ? beat === 4 || beat === 7 || beat === 12 || beat === 15
        : isVictoryFill
        ? beat === 12 || beat === 14 || beat === 15
        : beat === 4 || beat === 12;

    if (snareHit) {
      const freq = style === 'flamenco' ? 2400 : style === 'taiko' ? 1250 : 1850;
      this.playNoise(0.08, style === 'flamenco' ? 0.18 : style === 'victory' ? 0.14 : 0.16, freq, 0, true);
      if (style !== 'flamenco') {
        const body = ctx.createOscillator();
        const bGain = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(190, now);
        body.frequency.exponentialRampToValueAtTime(95, now + 0.05);
        bGain.gain.setValueAtTime(0.11, now);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        body.connect(bGain);
        bGain.connect(this.musicBus);
        body.start(now);
        body.stop(now + 0.07);
      }
    }

    // Celebratory crash cymbal on Bar 1 & Bar 3 of Victory Anthem
    if (style === 'victory' && (step % 64 === 0 || step % 64 === 32)) {
      this.playNoise(0.45, 0.11, 5800, 0, true);
    }

    // Crisp hi-hat / castanet 16th pulse
    if (step % 2 === 1) {
      const hatFreq = style === 'flamenco' ? 5200 : 7200;
      this.playNoise(0.025, style === 'victory' ? 0.045 : 0.06, hatFreq, 0, true);
    }
  }

  // === BGM SCHEDULER & TRACK CONTROL ===

  setBattlePinch(isPinch: boolean) {
    if (this.bgmPinch === isPinch) return;
    this.bgmPinch = isPinch;
    const comp = TRACKS[this.activeTrack];
    if (this.bgmRunning && comp.allowPinch) {
      this.scheduleBgmLoop();
    }
  }

  private scheduleBgmLoop() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    const comp = TRACKS[this.activeTrack];
    const effectiveBpm = comp.allowPinch && this.bgmPinch ? comp.bpm * 1.16 : comp.bpm;
    const stepMs = Math.round((60_000 / effectiveBpm) / 4); // 16th-note step duration
    const stepSec = stepMs / 1000;

    this.bgmTimer = window.setInterval(() => {
      if (this.musicVol <= 0.01) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const step = this.bgmStep++;
      const now = ctx.currentTime;

      const bassMidi = comp.bass[step % comp.bass.length];
      const leadMidi = comp.lead[step % comp.lead.length];
      const arpMidi = comp.arp[step % comp.arp.length];

      if (bassMidi > 0) {
        this.playMusicBass(midiToHz(bassMidi), stepSec * 1.35, now);
      }

      if (leadMidi > 0) {
        this.playMusicLead(midiToHz(leadMidi), stepSec * 1.75, comp.leadStyle, now);
      }

      if (arpMidi > 0) {
        this.playMusicArp(midiToHz(arpMidi), stepSec * 0.95, comp.arpStyle, now);
      }

      // Warm sustaining pad chord every 8 steps (half-bar)
      if (step % 8 === 0 && comp.chords.length > 0) {
        const chordIdx = Math.floor(step / 8) % comp.chords.length;
        this.playMusicPad(comp.chords[chordIdx], stepSec * 7.8, now);
      }

      this.playMusicDrums(step, comp.drumStyle, now);
    }, stepMs);
  }

  private clearVictoryIntroTimer() {
    if (this.victoryIntroTimer !== null) {
      clearTimeout(this.victoryIntroTimer);
      this.victoryIntroTimer = null;
    }
  }

  /** Smoothly fades out the current battle BGM (e.g. during match-ending K.O. slow-mo) */
  fadeOutMusic(durationSec = 0.5) {
    this.clearVictoryIntroTimer();
    const ctx = this.ctx;
    if (ctx && this.musicMasterGain) {
      const now = ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setValueAtTime(Math.max(0.0001, this.musicMasterGain.gain.value), now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    }
    this.bgmRunning = false;
    this.bgmPinch = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  /** Plays the grand heroic Victory Fanfare Intro and seamlessly launches the looping Victory Anthem */
  startVictoryMusic(grand = false) {
    this.desiredTrack = 'victory';
    this.activeTrack = 'victory';
    this.bgmPinch = false;
    this.clearVictoryIntroTimer();
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.musicVol <= 0.01) {
      this.bgmRunning = false;
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;

    this.bgmRunning = true;
    this.bgmStep = 0;
    this.playVictoryOpeningSting(grand);
    this.victoryIntroTimer = window.setTimeout(() => {
      this.victoryIntroTimer = null;
      if (this.desiredTrack === 'victory' && this.bgmRunning && this.musicVol > 0.01) {
        if (this.musicMasterGain && this.ctx) {
          this.musicMasterGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.musicMasterGain.gain.setValueAtTime(this.musicVol, this.ctx.currentTime);
        }
        this.scheduleBgmLoop();
      }
    }, 920);
  }

  playBgm(track: BgmTrack, restart = false) {
    this.desiredTrack = track;
    if (this.musicVol <= 0.01) {
      this.stopMusic(false);
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (
      this.bgmRunning &&
      this.activeTrack === track &&
      !restart &&
      (this.bgmTimer !== null || (track === 'victory' && this.victoryIntroTimer !== null))
    ) {
      return;
    }

    this.clearVictoryIntroTimer();
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicMasterGain.gain.setValueAtTime(this.musicVol, ctx.currentTime);
    }

    this.activeTrack = track;
    this.bgmRunning = true;
    this.bgmStep = 0;
    if (!TRACKS[track].allowPinch) {
      this.bgmPinch = false;
    }
    this.scheduleBgmLoop();
  }

  startBattleMusic(stageId?: string, p2Id?: string, isBoss = false) {
    const track = stageId ? getStageBgmTrack(stageId, p2Id, isBoss) : 'soulSociety';
    this.bgmPinch = false;
    this.playBgm(track, true);
  }

  stopMusic(clearDesired = true) {
    this.clearVictoryIntroTimer();
    this.bgmRunning = false;
    this.bgmPinch = false;
    if (clearDesired) this.desiredTrack = null;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
