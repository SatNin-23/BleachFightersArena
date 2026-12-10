// Authentic Extracted Japanese Anime Voice Player
// Plays real Japanese voice clips sliced directly from uploaded Bleach audio assets
// stored in /public/audio/voices/<fighterId>/<cue>.mp3 — zero AI TTS or quota limits!

export type AnimeVoiceCue =
  | 'select'
  | 'special'
  | 'ultimate'
  | 'ultimate2'
  | 'victory'
  | 'intro'
  | 'callout';

type BaseVoiceFileCue = 'select' | 'special' | 'ultimate' | 'ultimate2' | 'victory';

type DuckCallback = (durationSec: number) => void;

// Fighters with verified extracted Japanese voice clips in /public/audio/voices/
export const VOICED_FIGHTERS = new Set<string>([
  // Part 1 (12 characters)
  'grimmjow',
  'shunsui',
  'ikkaku',
  'chad',
  'gin',
  'harribel',
  'kira',
  'urahara',
  'yamamoto',
  'starrk',
  'rukia',
  'renji',
  // Part 2 (9 characters)
  'szayelaporro',
  'ichigo',
  'soifon',
  'uryu',
  'nnoitra',
  'mayuri',
  'kaien',
  'yoruichi',
  'kenpachi',
  // Part 3 (10 characters)
  'tosen',
  'shinji',
  'hisagi',
  'komamura',
  'rangiku',
  'aizen',
  'toshiro',
  'ulquiorra',
  'nelliel',
  'byakuya',
  // DLC Pack (3 characters)
  'unohana',
  'ichibei',
  'yhwach',
  // Final Roster Completion
  'orihime',
]);

const VOICE_VERSION = '2';

interface ActiveChannel {
  source: AudioBufferSourceNode | null;
  gainNode: GainNode | null;
  lastPlayedAt: number;
  lastEndedAt: number;
  lastCue: AnimeVoiceCue | null;
  specialCount: number;
}

class AnimeVoicePlayer {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private inputNode: AudioNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private inFlight = new Map<string, Promise<AudioBuffer | null>>();
  private channels: Record<0 | 1 | 2, ActiveChannel> = {
    0: { source: null, gainNode: null, lastPlayedAt: 0, lastEndedAt: 0, lastCue: null, specialCount: 0 },
    1: { source: null, gainNode: null, lastPlayedAt: 0, lastEndedAt: 0, lastCue: null, specialCount: 0 },
    2: { source: null, gainNode: null, lastPlayedAt: 0, lastEndedAt: 0, lastCue: null, specialCount: 0 },
  };
  private lastGlobalBattleAt = 0;
  private volume = 0.88;
  private duckCb: DuckCallback | null = null;

  attachContext(ctx: AudioContext, onDuck?: DuckCallback) {
    if (this.ctx === ctx && this.bus) {
      if (onDuck) this.duckCb = onDuck;
      return;
    }
    this.ctx = ctx;
    if (onDuck) this.duckCb = onDuck;

    // Anime vocal presence chain: gentle high-pass + 2.8kHz clarity lift + smooth compressor
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 110;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2800;
    presence.Q.value = 1.0;
    presence.gain.value = 2.8;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.12;

    const gain = ctx.createGain();
    gain.gain.value = this.volume;

    hp.connect(presence);
    presence.connect(comp);
    comp.connect(gain);
    gain.connect(ctx.destination);

    this.bus = gain;
    this.inputNode = hp;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bus && this.ctx) {
      this.bus.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  hasVoice(fighterId: string): boolean {
    return VOICED_FIGHTERS.has(fighterId);
  }

  private resolveFileCue(cue: AnimeVoiceCue, ch: ActiveChannel): BaseVoiceFileCue {
    if (cue === 'intro' || cue === 'callout') return 'select';
    if (cue === 'special') {
      // Alternate occasionally to the crisp select battle line on repeated specials so no character repeats one line endlessly
      if (ch.specialCount > 0 && ch.specialCount % 3 === 2) {
        return 'select';
      }
      return 'special';
    }
    return cue;
  }

  private async loadClip(fighterId: string, fileCue: BaseVoiceFileCue): Promise<AudioBuffer | null> {
    if (!VOICED_FIGHTERS.has(fighterId)) return null;
    const key = `${fighterId}:${fileCue}`;
    const existing = this.bufferCache.get(key);
    if (existing) return existing;

    const inflight = this.inFlight.get(key);
    if (inflight) return inflight;

    const url = `/audio/voices/${encodeURIComponent(fighterId)}/${encodeURIComponent(fileCue)}.mp3?v=${VOICE_VERSION}`;
    const task = (async (): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (!this.ctx || buf.byteLength < 256) return null;
        const decoded = await this.ctx.decodeAudioData(buf.slice(0));
        this.bufferCache.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, task);
    return task;
  }

  preloadFighter(
    fighterId: string,
    cues: BaseVoiceFileCue[] = ['select', 'special', 'ultimate', 'ultimate2', 'victory']
  ) {
    if (!VOICED_FIGHTERS.has(fighterId) || !this.ctx) return;
    for (const cue of cues) {
      const key = `${fighterId}:${cue}`;
      if (this.bufferCache.has(key) || this.inFlight.has(key)) continue;
      void this.loadClip(fighterId, cue);
    }
  }

  private fadeOutChannel(ch: ActiveChannel, fadeSec = 0.09) {
    const oldSrc = ch.source;
    const oldGain = ch.gainNode;
    ch.source = null;
    ch.gainNode = null;
    if (!oldSrc) return;

    if (this.ctx && oldGain) {
      try {
        const t = this.ctx.currentTime;
        oldGain.gain.cancelScheduledValues(t);
        oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), t);
        oldGain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
        oldSrc.stop(t + fadeSec + 0.015);
        return;
      } catch {
        // fallback to immediate stop
      }
    }
    try {
      oldSrc.stop();
    } catch {
      // already stopped
    }
  }

  private playBuffer(buffer: AudioBuffer, channelId: 0 | 1 | 2, cue: AnimeVoiceCue) {
    if (!this.ctx || !this.inputNode || this.volume <= 0.01) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const ch = this.channels[channelId];
    if (ch.source) {
      this.fadeOutChannel(ch, cue === 'select' ? 0.05 : 0.09);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const clipGain = this.ctx.createGain();
    const boost =
      cue === 'ultimate' || cue === 'ultimate2'
        ? 1.15
        : cue === 'special'
          ? 1.04
          : cue === 'callout'
            ? 0.94
            : 1.0;

    // Gentle micro-envelope prevents start clicks and ensures smooth natural tail decay
    const t0 = this.ctx.currentTime;
    const dur = buffer.duration;
    clipGain.gain.setValueAtTime(0.0001, t0);
    clipGain.gain.linearRampToValueAtTime(boost, t0 + Math.min(0.018, dur * 0.1));
    if (dur > 0.18) {
      clipGain.gain.setValueAtTime(boost, t0 + dur - 0.08);
      clipGain.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    }

    src.connect(clipGain);
    clipGain.connect(this.inputNode);
    const now = performance.now();
    const durMs = dur * 1000;

    src.onended = () => {
      if (ch.source === src) {
        ch.source = null;
        ch.gainNode = null;
        ch.lastEndedAt = performance.now();
      }
    };

    ch.source = src;
    ch.gainNode = clipGain;
    ch.lastPlayedAt = now;
    ch.lastEndedAt = now + durMs;
    ch.lastCue = cue;
    if (cue === 'special') {
      ch.specialCount++;
    }
    if (cue === 'special' || cue === 'callout' || cue === 'intro') {
      this.lastGlobalBattleAt = now;
    }

    this.duckCb?.(Math.min(7.5, Math.max(0.7, dur + 0.15)));
    src.start(t0);
  }

  play(fighterId: string, cue: AnimeVoiceCue, channelId: 0 | 1 | 2 = 0) {
    if (this.volume <= 0.01 || !VOICED_FIGHTERS.has(fighterId)) return;

    const now = performance.now();
    const ch = this.channels[channelId];
    const isHighPriority =
      cue === 'ultimate' || cue === 'ultimate2' || cue === 'victory' || cue === 'select';

    if (!isHighPriority) {
      // Never interrupt an active voice line on the same fighter for a normal battle callout
      if (ch.source) return;

      if (cue === 'special') {
        // Balanced per-fighter rhythm: wait 3.8s AFTER the previous line finishes, plus 1.1s cross-fighter stagger
        if (now < ch.lastEndedAt + 3800) return;
        if (now - this.lastGlobalBattleAt < 1100) return;
      } else if (cue === 'callout') {
        // Gentle fallback for melee/heavy-focused fighters who haven't spoken for 6.2s+
        if (now < ch.lastEndedAt + 6200) return;
        if (now - this.lastGlobalBattleAt < 1600) return;
      } else if (cue === 'intro') {
        if (now - this.lastGlobalBattleAt < 1200) return;
      }
    }

    const fileCue = this.resolveFileCue(cue, ch);
    const key = `${fighterId}:${fileCue}`;
    const cached = this.bufferCache.get(key);
    if (cached) {
      this.playBuffer(cached, channelId, cue);
      return;
    }

    ch.lastPlayedAt = now;
    ch.lastEndedAt = now + 2200;
    ch.lastCue = cue;
    if (cue === 'special' || cue === 'callout' || cue === 'intro') {
      this.lastGlobalBattleAt = now;
    }

    void this.loadClip(fighterId, fileCue).then((buf) => {
      if (!buf) return;
      if (!isHighPriority && ch.source) return;
      if (ch.lastCue === cue) {
        this.playBuffer(buf, channelId, cue);
      }
    });
  }

  stopAll() {
    for (const id of [0, 1, 2] as const) {
      const ch = this.channels[id];
      if (ch.source) {
        this.fadeOutChannel(ch, 0.08);
      }
      ch.lastPlayedAt = 0;
      ch.lastEndedAt = 0;
      ch.lastCue = null;
      ch.specialCount = 0;
    }
    this.lastGlobalBattleAt = 0;
  }
}

export const voicePlayer = new AnimeVoicePlayer();
