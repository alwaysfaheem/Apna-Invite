/**
 * Tri-Mode Wedding Music Engine
 * Supports:
 *  1) Polyphonic Web Audio API romantic built-in wedding melodies
 *  2) Real user-uploaded custom wedding songs (MP3, WAV, AAC, M4A, OGG) via HTML5 Audio
 *  3) Real YouTube song playback via the official YouTube IFrame Player API
 *
 * Includes Best-Part Timeline Clipping (`clipStart` -> `clipEnd`) with seamless looping,
 * real-time volume, pause/resume, and seek controls across both custom uploads & YouTube songs.
 */

import { loadYouTubeIframeApi, YTPlayerInstance } from './youtubeAudio';

interface MelodyPattern {
  notes: number[];
  bass: number[];
  stepMs: number;
  wave: OscillatorType;
  harmonyWave: OscillatorType;
}

const MELODIES: Record<string, MelodyPattern> = {
  'canon-harp': {
    notes: [587.33, 440.0, 587.33, 739.99, 554.37, 440.0, 554.37, 659.25, 493.88, 369.99, 493.88, 587.33, 440.0, 369.99, 440.0, 554.37],
    bass: [146.83, 146.83, 110.0, 110.0, 123.47, 123.47, 92.5, 92.5],
    stepMs: 560,
    wave: 'triangle',
    harmonyWave: 'sine',
  },
  'clair-felt': {
    notes: [554.37, 659.25, 739.99, 830.61, 739.99, 659.25, 554.37, 493.88, 440.0, 554.37, 659.25, 554.37],
    bass: [138.59, 138.59, 110.0, 110.0, 123.47, 123.47],
    stepMs: 680,
    wave: 'sine',
    harmonyWave: 'triangle',
  },
  'royal-raga': {
    notes: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 493.88, 392.0, 369.99, 329.63, 293.66, 329.63, 261.63, 392.0],
    bass: [130.81, 196.0, 130.81, 196.0, 130.81, 196.0, 130.81, 196.0],
    stepMs: 520,
    wave: 'triangle',
    harmonyWave: 'sine',
  },
  'garden-strings': {
    notes: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 523.25, 659.25, 587.33, 493.88, 392.0],
    bass: [196.0, 196.0, 146.83, 146.83, 164.81, 146.83],
    stepMs: 540,
    wave: 'sine',
    harmonyWave: 'triangle',
  },
  'acoustic-vows': {
    notes: [329.63, 392.0, 523.25, 493.88, 392.0, 329.63, 349.23, 440.0, 523.25, 440.0, 392.0, 293.66],
    bass: [130.81, 130.81, 110.0, 110.0, 174.61, 196.0],
    stepMs: 490,
    wave: 'triangle',
    harmonyWave: 'sine',
  },
  'starlight-celesta': {
    notes: [783.99, 659.25, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 1046.5, 783.99],
    bass: [261.63, 261.63, 220.0, 220.0, 174.61, 196.0],
    stepMs: 620,
    wave: 'sine',
    harmonyWave: 'sine',
  },
};

export interface MusicPlayOptions {
  volume?: number;
  loop?: boolean;
  delayMs?: number;
  clipStart?: number;
  clipEnd?: number;
}

export interface MusicPlaybackState {
  playing: boolean;
  loading: boolean;
  mode: 'builtin' | 'custom' | 'youtube' | null;
  trackId: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  loop: boolean;
  clipStart: number;
  clipEnd: number;
  videoTitle: string | null;
  error: string | null;
}

type StateListener = (state: MusicPlaybackState) => void;

class WeddingMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private delayTimer: number | null = null;
  private clipPollTimer: number | null = null;
  private step = 0;
  private activeTrackId: string | null = null;
  private mode: 'builtin' | 'custom' | 'youtube' | null = null;
  private playing = false;
  private loading = false;
  private volume = 0.75;
  private loop = true;
  private clipStart = 0;
  private clipEnd = 0;
  private audioEl: HTMLAudioElement | null = null;
  private activeAudioUrl: string | null = null;

  // YouTube IFrame Player state
  private ytPlayer: YTPlayerInstance | null = null;
  private ytInitPromise: Promise<YTPlayerInstance> | null = null;
  private ytCurrentVideoId: string | null = null;
  private ytDuration = 0;
  private ytCurrentTime = 0;
  private ytVideoTitle: string | null = null;
  private ytError: string | null = null;

  private listeners = new Set<StateListener>();

  private emit() {
    const snap = this.getState();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // Ignore listener errors
      }
    });
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): MusicPlaybackState {
    let currentTime = 0;
    let duration = 0;

    if (this.mode === 'custom' && this.audioEl) {
      currentTime = this.audioEl.currentTime || 0;
      duration = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
    } else if (this.mode === 'youtube') {
      currentTime = this.ytCurrentTime;
      duration = this.ytDuration;
    }

    return {
      playing: this.playing,
      loading: this.loading,
      mode: this.mode,
      trackId: this.activeTrackId,
      currentTime,
      duration,
      volume: this.volume,
      loop: this.loop,
      clipStart: this.clipStart,
      clipEnd: this.clipEnd,
      videoTitle: this.ytVideoTitle,
      error: this.ytError,
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('timeupdate', () => {
        if (this.mode === 'custom') {
          this.enforceCustomClipBounds();
          this.emit();
        }
      });
      el.addEventListener('loadedmetadata', () => this.emit());
      el.addEventListener('ended', () => {
        if (this.mode !== 'custom') return;
        if (this.loop) {
          el.currentTime = Math.max(0, this.clipStart);
          el.play().catch(() => {
            this.playing = false;
            this.emit();
          });
        } else {
          this.playing = false;
          el.currentTime = Math.max(0, this.clipStart);
          this.emit();
        }
      });
      el.addEventListener('pause', () => {
        if (this.mode === 'custom' && this.playing) {
          this.playing = false;
          this.stopClipPoll();
          this.emit();
        }
      });
      el.addEventListener('play', () => {
        if (this.mode === 'custom') {
          this.playing = true;
          this.startClipPoll();
          this.emit();
        }
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private enforceCustomClipBounds() {
    const el = this.audioEl;
    if (!el || this.mode !== 'custom' || !this.playing) return;
    const end = this.clipEnd;
    const start = Math.max(0, this.clipStart);
    if (end > start + 0.5 && el.currentTime >= end - 0.08) {
      if (this.loop) {
        el.currentTime = start;
      } else {
        el.pause();
        el.currentTime = start;
        this.playing = false;
        this.stopClipPoll();
        this.emit();
      }
    }
  }

  private enforceYouTubeClipBounds() {
    if (!this.ytPlayer || this.mode !== 'youtube') return;
    try {
      const dur = this.ytPlayer.getDuration();
      if (Number.isFinite(dur) && dur > 0) {
        this.ytDuration = dur;
      }
      const vData = this.ytPlayer.getVideoData?.();
      if (vData?.title) {
        this.ytVideoTitle = vData.title;
      }
      const cur = this.ytPlayer.getCurrentTime();
      if (Number.isFinite(cur) && cur >= 0) {
        this.ytCurrentTime = cur;
      }

      if (this.playing) {
        const start = Math.max(0, this.clipStart);
        const effectiveEnd =
          this.clipEnd > start + 0.5
            ? Math.min(this.clipEnd, this.ytDuration || this.clipEnd)
            : this.ytDuration;

        if (effectiveEnd > 0 && cur >= effectiveEnd - 0.25) {
          if (this.loop) {
            this.ytPlayer.seekTo(start, true);
            this.ytCurrentTime = start;
          } else {
            this.ytPlayer.pauseVideo();
            this.ytPlayer.seekTo(start, true);
            this.ytCurrentTime = start;
            this.playing = false;
            this.stopClipPoll();
          }
        }
      }
      this.emit();
    } catch {
      // Ignore transient YouTube API readiness errors
    }
  }

  private startClipPoll() {
    this.stopClipPoll();
    this.clipPollTimer = window.setInterval(() => {
      if (this.mode === 'custom') {
        this.enforceCustomClipBounds();
        this.emit();
      } else if (this.mode === 'youtube') {
        this.enforceYouTubeClipBounds();
      }
    }, 180);
  }

  private stopClipPoll() {
    if (this.clipPollTimer !== null) {
      window.clearInterval(this.clipPollTimer);
      this.clipPollTimer = null;
    }
  }

  private async ensureYouTubePlayer(initialVideoId: string): Promise<YTPlayerInstance> {
    if (this.ytPlayer) return this.ytPlayer;
    if (this.ytInitPromise) return this.ytInitPromise;

    this.ytInitPromise = (async () => {
      const YT = await loadYouTubeIframeApi();
      let host = document.getElementById('apnainvite-yt-audio-host');
      if (!host) {
        host = document.createElement('div');
        host.id = 'apnainvite-yt-audio-host';
        host.setAttribute('aria-hidden', 'true');
        host.style.position = 'fixed';
        host.style.left = '-9999px';
        host.style.top = '0';
        host.style.width = '220px';
        host.style.height = '220px';
        host.style.opacity = '0';
        host.style.pointerEvents = 'none';
        host.style.zIndex = '-1';
        document.body.appendChild(host);
      }

      const mount = document.createElement('div');
      mount.id = `apnainvite-yt-player-${Date.now()}`;
      host.innerHTML = '';
      host.appendChild(mount);

      return new Promise<YTPlayerInstance>((resolve, reject) => {
        const readyTimeout = window.setTimeout(() => {
          this.ytInitPromise = null;
          reject(new Error('YouTube player initialization timed out.'));
        }, 12000);

        const player = new YT.Player(mount, {
          height: '200',
          width: '200',
          videoId: initialVideoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              window.clearTimeout(readyTimeout);
              this.ytPlayer = ev.target;
              this.ytCurrentVideoId = initialVideoId;
              try {
                ev.target.setVolume(Math.round(this.volume * 100));
                const d = ev.target.getDuration();
                if (Number.isFinite(d) && d > 0) this.ytDuration = d;
                const vData = ev.target.getVideoData?.();
                if (vData?.title) this.ytVideoTitle = vData.title;
              } catch {
                // Ignore
              }
              resolve(ev.target);
            },
            onStateChange: (ev) => {
              if (this.mode !== 'youtube') return;
              // 1 = PLAYING, 2 = PAUSED, 0 = ENDED, 3 = BUFFERING, 5 = CUED
              try {
                const d = ev.target.getDuration();
                if (Number.isFinite(d) && d > 0) this.ytDuration = d;
                const vData = ev.target.getVideoData?.();
                if (vData?.title) this.ytVideoTitle = vData.title;
              } catch {
                // Ignore
              }

              if (ev.data === 1) {
                this.playing = true;
                this.loading = false;
                this.ytError = null;
                this.startClipPoll();
                this.emit();
              } else if (ev.data === 3) {
                this.loading = true;
                this.emit();
              } else if (ev.data === 2) {
                this.playing = false;
                this.loading = false;
                this.stopClipPoll();
                this.emit();
              } else if (ev.data === 0) {
                if (this.loop) {
                  ev.target.seekTo(Math.max(0, this.clipStart), true);
                  ev.target.playVideo();
                } else {
                  this.playing = false;
                  this.loading = false;
                  this.stopClipPoll();
                  this.emit();
                }
              } else if (ev.data === 5) {
                this.loading = false;
                this.emit();
              }
            },
            onError: (ev) => {
              this.playing = false;
              this.loading = false;
              this.stopClipPoll();
              if (ev.data === 101 || ev.data === 150) {
                this.ytError =
                  'This YouTube video disables playback on external websites. Try an official audio/lyric upload or upload an MP3 file instead.';
              } else if (ev.data === 100) {
                this.ytError = 'This YouTube video is private or unavailable.';
              } else {
                this.ytError = 'Could not load audio from this YouTube link. Please try another video.';
              }
              this.emit();
            },
          },
        });

        // Keep reference alive
        void player;
      });
    })();

    try {
      return await this.ytInitPromise;
    } catch (err) {
      this.ytInitPromise = null;
      throw err;
    }
  }

  private playNote(freq: number, durationSec: number, gainPeak: number, wave: OscillatorType) {
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  private playToneAt(
    ctx: AudioContext,
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    gainPeak: number,
    wave: OscillatorType,
    filterHz = 2200
  ) {
    const start = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.06);
  }

  public playOpenUnveilSound(
    openingStyle: 'envelope-wax' | 'velvet-curtains' | 'botanical-veil' | 'editorial-gate' = 'envelope-wax'
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1180, now);
    clickOsc.frequency.exponentialRampToValueAtTime(340, now + 0.028);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.exponentialRampToValueAtTime(0.09, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.045);

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(openingStyle === 'velvet-curtains' ? 950 : 1850, now);
    band.Q.setValueAtTime(1.4, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now + 0.015);
    noiseGain.gain.exponentialRampToValueAtTime(0.022, now + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now + 0.015);
    noise.stop(now + 0.26);

    const chimeMap: Record<
      'envelope-wax' | 'velvet-curtains' | 'botanical-veil' | 'editorial-gate',
      { freqs: number[]; spacing: number; wave: OscillatorType; decay: number }
    > = {
      'envelope-wax': {
        freqs: [587.33, 739.99, 880.0, 1174.66],
        spacing: 0.075,
        wave: 'triangle',
        decay: 0.85,
      },
      'velvet-curtains': {
        freqs: [523.25, 659.25, 783.99, 1046.5, 1318.51],
        spacing: 0.085,
        wave: 'sine',
        decay: 1.05,
      },
      'botanical-veil': {
        freqs: [659.25, 830.61, 987.77, 1318.51],
        spacing: 0.07,
        wave: 'sine',
        decay: 0.95,
      },
      'editorial-gate': {
        freqs: [440.0, 554.37, 659.25, 880.0],
        spacing: 0.08,
        wave: 'triangle',
        decay: 0.9,
      },
    };

    const chime = chimeMap[openingStyle] || chimeMap['envelope-wax'];
    chime.freqs.forEach((freq, idx) => {
      this.playToneAt(
        ctx,
        freq,
        0.04 + idx * chime.spacing,
        chime.decay,
        0.042 - idx * 0.004,
        chime.wave,
        2800
      );
    });
  }

  public setVolume(nextVolume: number) {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(nextVolume) ? nextVolume : 0.75));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.ytPlayer) {
      try {
        this.ytPlayer.setVolume(Math.round(this.volume * 100));
      } catch {
        // Ignore
      }
    }
    this.emit();
  }

  public setLoop(nextLoop: boolean) {
    this.loop = Boolean(nextLoop);
    if (this.audioEl) {
      // When a custom clipEnd is active, we handle loop manually inside enforceCustomClipBounds
      this.audioEl.loop = this.clipEnd > this.clipStart + 0.5 ? false : this.loop;
    }
    this.emit();
  }

  public setClipRange(clipStart: number, clipEnd: number) {
    this.clipStart = Math.max(0, Number.isFinite(clipStart) ? clipStart : 0);
    this.clipEnd = Math.max(0, Number.isFinite(clipEnd) ? clipEnd : 0);
    if (this.audioEl) {
      this.audioEl.loop = this.clipEnd > this.clipStart + 0.5 ? false : this.loop;
    }
    this.emit();
  }

  public seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    if (this.mode === 'custom' && this.audioEl) {
      const maxDur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : seconds;
      const clamped = Math.max(0, Math.min(maxDur, seconds));
      this.audioEl.currentTime = clamped;
      this.emit();
    } else if (this.mode === 'youtube' && this.ytPlayer) {
      const maxDur = this.ytDuration > 0 ? this.ytDuration : seconds;
      const clamped = Math.max(0, Math.min(maxDur, seconds));
      try {
        this.ytPlayer.seekTo(clamped, true);
        this.ytCurrentTime = clamped;
      } catch {
        // Ignore
      }
      this.emit();
    }
  }

  /**
   * Plays a built-in Web Audio romantic wedding melody.
   */
  public play(trackId: string, delayOrOpts: number | MusicPlayOptions = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const opts: MusicPlayOptions =
      typeof delayOrOpts === 'number' ? { delayMs: delayOrOpts } : delayOrOpts;

    this.stop();
    if (typeof opts.volume === 'number') this.setVolume(opts.volume);
    if (typeof opts.loop === 'boolean') this.setLoop(opts.loop);

    this.mode = 'builtin';
    this.activeTrackId = trackId;
    this.playing = true;
    this.loading = false;
    this.ytError = null;
    this.step = 0;

    const pattern = MELODIES[trackId] || MELODIES['canon-harp'];
    const maxStepsWhenNotLooping = pattern.notes.length * 2;

    const tick = () => {
      if (!this.playing) return;
      if (!this.loop && this.step >= maxStepsWhenNotLooping) {
        this.stop();
        return;
      }
      const melodyFreq = pattern.notes[this.step % pattern.notes.length];
      this.playNote(melodyFreq, (pattern.stepMs / 1000) * 1.9, 0.068, pattern.wave);

      if (this.step % 2 === 0) {
        const bassFreq = pattern.bass[Math.floor(this.step / 2) % pattern.bass.length];
        this.playNote(bassFreq, (pattern.stepMs / 1000) * 3.4, 0.048, pattern.harmonyWave);
      }

      this.step += 1;
    };

    const delayMs = opts.delayMs || 0;
    if (delayMs > 0) {
      this.delayTimer = window.setTimeout(() => {
        if (!this.playing) return;
        tick();
        this.timer = window.setInterval(tick, pattern.stepMs);
      }, delayMs);
    } else {
      tick();
      this.timer = window.setInterval(tick, pattern.stepMs);
    }

    this.emit();
  }

  /**
   * Plays a user-uploaded custom wedding song (MP3/WAV/AAC/M4A/OGG Blob or Data URL)
   * starting at `clipStart` and looping/stopping at `clipEnd`.
   */
  public async playCustom(
    audioUrl: string,
    audioId = 'custom-audio',
    opts: MusicPlayOptions = {}
  ): Promise<boolean> {
    const el = this.ensureAudioEl();
    if (!el || !audioUrl) return false;

    const sameSource = this.activeAudioUrl === audioUrl && el.src === audioUrl;
    this.stopBuiltinTimers();
    this.pauseYouTubeInternal();

    if (typeof opts.volume === 'number') this.volume = Math.max(0, Math.min(1, opts.volume));
    if (typeof opts.loop === 'boolean') this.loop = opts.loop;
    if (typeof opts.clipStart === 'number') this.clipStart = Math.max(0, opts.clipStart);
    if (typeof opts.clipEnd === 'number') this.clipEnd = Math.max(0, opts.clipEnd);

    el.volume = this.volume;
    el.loop = this.clipEnd > this.clipStart + 0.5 ? false : this.loop;

    if (!sameSource) {
      el.pause();
      el.src = audioUrl;
      this.activeAudioUrl = audioUrl;
      el.currentTime = this.clipStart;
    } else {
      const outsideRange =
        el.currentTime < this.clipStart - 0.1 ||
        (this.clipEnd > this.clipStart + 0.5 && el.currentTime >= this.clipEnd - 0.15);
      if (outsideRange) {
        el.currentTime = this.clipStart;
      }
    }

    this.mode = 'custom';
    this.activeTrackId = audioId;
    this.ytError = null;
    this.loading = false;

    const startPlayback = async (): Promise<boolean> => {
      try {
        if (this.clipStart > 0 && el.currentTime < this.clipStart - 0.1) {
          el.currentTime = this.clipStart;
        }
        await el.play();
        this.playing = true;
        this.startClipPoll();
        this.emit();
        return true;
      } catch {
        this.playing = false;
        this.stopClipPoll();
        this.emit();
        return false;
      }
    };

    const delayMs = opts.delayMs || 0;
    if (delayMs > 0) {
      this.playing = true;
      this.emit();
      return new Promise((resolve) => {
        this.delayTimer = window.setTimeout(async () => {
          const ok = await startPlayback();
          resolve(ok);
        }, delayMs);
      });
    }

    return startPlayback();
  }

  /**
   * Cues a YouTube video silently so its exact duration & title become available for timeline selection.
   */
  public async cueYouTube(
    videoId: string
  ): Promise<{ duration: number; title: string } | null> {
    if (!videoId) return null;
    this.ytError = null;
    this.loading = true;
    this.emit();

    try {
      const player = await this.ensureYouTubePlayer(videoId);
      if (this.ytCurrentVideoId !== videoId) {
        this.ytCurrentVideoId = videoId;
        this.ytDuration = 0;
        this.ytCurrentTime = 0;
        player.cueVideoById({ videoId, startSeconds: 0 });
      }

      // Poll briefly (up to 3.5s) for YouTube to report duration after cue
      let duration = 0;
      let title = '';
      for (let i = 0; i < 14; i++) {
        try {
          const d = player.getDuration();
          const v = player.getVideoData?.();
          if (v?.title) title = v.title;
          if (Number.isFinite(d) && d > 0) {
            duration = Math.round(d);
            break;
          }
        } catch {
          // Wait for cue
        }
        await new Promise((r) => window.setTimeout(r, 250));
      }

      if (duration > 0) this.ytDuration = duration;
      if (title) this.ytVideoTitle = title;
      this.loading = false;
      this.emit();
      return { duration, title };
    } catch (err) {
      this.loading = false;
      this.ytError =
        err instanceof Error ? err.message : 'Could not connect to YouTube player.';
      this.emit();
      return null;
    }
  }

  /**
   * Plays a YouTube wedding song directly from `clipStart` to `clipEnd` via the YouTube IFrame API.
   */
  public async playYouTube(
    videoId: string,
    opts: MusicPlayOptions = {}
  ): Promise<boolean> {
    if (!videoId) return false;

    this.stopBuiltinTimers();
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }

    if (typeof opts.volume === 'number') this.volume = Math.max(0, Math.min(1, opts.volume));
    if (typeof opts.loop === 'boolean') this.loop = opts.loop;
    if (typeof opts.clipStart === 'number') this.clipStart = Math.max(0, opts.clipStart);
    if (typeof opts.clipEnd === 'number') this.clipEnd = Math.max(0, opts.clipEnd);

    this.mode = 'youtube';
    this.activeTrackId = videoId;
    this.ytError = null;
    this.loading = true;
    this.emit();

    const startPlayback = async (): Promise<boolean> => {
      try {
        const player = await this.ensureYouTubePlayer(videoId);
        player.setVolume(Math.round(this.volume * 100));
        player.unMute();

        const isNewVideo = this.ytCurrentVideoId !== videoId;
        const startSec = Math.max(0, this.clipStart);

        if (isNewVideo) {
          this.ytCurrentVideoId = videoId;
          this.ytCurrentTime = startSec;
          player.loadVideoById({
            videoId,
            startSeconds: startSec,
          });
        } else {
          const cur = (() => {
            try {
              return player.getCurrentTime();
            } catch {
              return 0;
            }
          })();
          const outsideRange =
            cur < startSec - 0.5 ||
            (this.clipEnd > startSec + 0.5 && cur >= this.clipEnd - 0.4);
          if (outsideRange || cur === 0) {
            player.seekTo(startSec, true);
            this.ytCurrentTime = startSec;
          }
          player.playVideo();
        }

        this.playing = true;
        this.loading = false;
        this.startClipPoll();
        this.emit();
        return true;
      } catch (err) {
        this.playing = false;
        this.loading = false;
        this.ytError =
          err instanceof Error ? err.message : 'Unable to play this YouTube song.';
        this.emit();
        return false;
      }
    };

    const delayMs = opts.delayMs || 0;
    if (delayMs > 0) {
      return new Promise((resolve) => {
        this.delayTimer = window.setTimeout(async () => {
          const ok = await startPlayback();
          resolve(ok);
        }, delayMs);
      });
    }

    return startPlayback();
  }

  private pauseYouTubeInternal() {
    if (this.ytPlayer) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // Ignore
      }
    }
  }

  public pause() {
    this.stopBuiltinTimers();
    this.stopClipPoll();
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.pauseYouTubeInternal();
    this.playing = false;
    this.loading = false;
    this.emit();
  }

  private stopBuiltinTimers() {
    if (this.delayTimer !== null) {
      window.clearTimeout(this.delayTimer);
      this.delayTimer = null;
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public stop() {
    this.playing = false;
    this.loading = false;
    this.stopBuiltinTimers();
    this.stopClipPoll();
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = Math.max(0, this.clipStart);
      } catch {
        // Ignore
      }
    }
    this.pauseYouTubeInternal();
    this.emit();
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getTrackId(): string | null {
    return this.activeTrackId;
  }

  public getMode(): 'builtin' | 'custom' | 'youtube' | null {
    return this.mode;
  }
}

export const musicEngine = new WeddingMusicEngine();
