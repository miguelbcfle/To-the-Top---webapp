import { itunesMediaRepository } from '../data/itunesMediaRepository';

export interface AudioPlaybackState {
  activeSongId: string | null;
  activeSlotKey: string | null;
  label: string | null;
  isLoading: boolean;
  isPlaying: boolean;
  progress: number;
  autoplayBlocked: boolean;
}

const INITIAL_AUDIO_STATE: AudioPlaybackState = {
  activeSongId: null,
  activeSlotKey: null,
  label: null,
  isLoading: false,
  isPlaying: false,
  progress: 0,
  autoplayBlocked: false,
};

type Listener = (state: AudioPlaybackState) => void;

export interface PlaySlotClipOptions {
  slotKey: string;
  officialSongTitle: string;
  label: string;
  startMs?: number;
  maxDurationMs?: number;
  fadeOutMs?: number;
  allowQuarrymen?: boolean;
  preferredSearchQuery?: string;
  onFinished?: () => void;
}

class AudioCoordinator {
  private audio: HTMLAudioElement | null = null;
  private state: AudioPlaybackState = { ...INITIAL_AUDIO_STATE };
  private listeners = new Set<Listener>();
  private token = 0;
  private tickInterval: number | null = null;
  private clipFinishCallback: (() => void) | null = null;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioPlaybackState {
    return this.state;
  }

  private emit(partial: Partial<AudioPlaybackState>) {
    this.state = { ...this.state, ...partial };
    for (const l of this.listeners) {
      l(this.state);
    }
  }

  private clearTimer() {
    if (this.tickInterval !== null) {
      window.clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  stopAll() {
    this.token++;
    this.clearTimer();
    this.clipFinishCallback = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    this.emit({ ...INITIAL_AUDIO_STATE });
  }

  toggleSongPreview(songId: string, previewUrl: string, title: string) {
    if (this.state.activeSongId === songId && (this.state.isPlaying || this.state.isLoading)) {
      this.stopAll();
      return;
    }

    this.stopAll();
    const myToken = this.token;
    this.emit({
      activeSongId: songId,
      activeSlotKey: null,
      label: title,
      isLoading: true,
      isPlaying: false,
      progress: 0,
      autoplayBlocked: false,
    });

    const el = new Audio(previewUrl);
    el.crossOrigin = 'anonymous';
    el.volume = 1;
    this.audio = el;

    el.addEventListener('canplay', () => {
      if (this.token !== myToken) return;
      el.play()
        .then(() => {
          if (this.token !== myToken) return;
          this.emit({ isLoading: false, isPlaying: true, autoplayBlocked: false });
          this.clearTimer();
          this.tickInterval = window.setInterval(() => {
            if (this.token !== myToken || !this.audio) return;
            const dur = this.audio.duration || 30;
            const prog = Math.min(1, Math.max(0, this.audio.currentTime / dur));
            this.emit({ progress: prog });
          }, 120);
        })
        .catch(() => {
          if (this.token !== myToken) return;
          this.emit({ isLoading: false, isPlaying: false, autoplayBlocked: true });
        });
    }, { once: true });

    el.addEventListener('ended', () => {
      if (this.token !== myToken) return;
      this.stopAll();
    }, { once: true });

    el.addEventListener('error', () => {
      if (this.token !== myToken) return;
      this.stopAll();
    }, { once: true });

    el.load();
  }

  async playSlotClip(opts: PlaySlotClipOptions) {
    const {
      slotKey,
      officialSongTitle,
      label,
      maxDurationMs = 10_000,
      fadeOutMs = 1_800,
      allowQuarrymen = false,
      preferredSearchQuery,
      onFinished,
    } = opts;

    this.stopAll();
    const myToken = this.token;
    this.clipFinishCallback = onFinished ?? null;

    this.emit({
      activeSongId: null,
      activeSlotKey: slotKey,
      label,
      isLoading: true,
      isPlaying: false,
      progress: 0,
      autoplayBlocked: false,
    });

    const previewUrl = await itunesMediaRepository.fetchOfficialBeatlesPreview(
      officialSongTitle,
      preferredSearchQuery,
      allowQuarrymen
    );

    if (this.token !== myToken) return;

    if (!previewUrl) {
      const cb = this.clipFinishCallback;
      this.stopAll();
      cb?.();
      return;
    }

    const el = new Audio(previewUrl);
    el.crossOrigin = 'anonymous';
    el.volume = 1;
    this.audio = el;

    const startPlayback = () => {
      if (this.token !== myToken) return;
      const startedAt = performance.now();
      const totalDurSec = el.duration && isFinite(el.duration) ? el.duration : 30;
      const effectiveDurationMs = Math.min(maxDurationMs, Math.max(4000, totalDurSec * 1000));

      el.play()
        .then(() => {
          if (this.token !== myToken) return;
          this.emit({ isLoading: false, isPlaying: true, autoplayBlocked: false });
          this.clearTimer();

          this.tickInterval = window.setInterval(() => {
            if (this.token !== myToken || !this.audio) return;
            const elapsed = performance.now() - startedAt;
            const prog = Math.min(1, Math.max(0, elapsed / effectiveDurationMs));
            const remaining = effectiveDurationMs - elapsed;

            if (remaining <= fadeOutMs && remaining > 0) {
              this.audio.volume = Math.max(0, Math.min(1, remaining / fadeOutMs));
            }

            this.emit({ progress: prog });

            if (elapsed >= effectiveDurationMs) {
              const cb = this.clipFinishCallback;
              this.stopAll();
              cb?.();
            }
          }, 80);
        })
        .catch(() => {
          if (this.token !== myToken) return;
          this.emit({ isLoading: false, isPlaying: false, autoplayBlocked: true });
        });
    };

    el.addEventListener('canplay', startPlayback, { once: true });
    el.addEventListener('ended', () => {
      if (this.token !== myToken) return;
      const cb = this.clipFinishCallback;
      this.stopAll();
      cb?.();
    }, { once: true });
    el.addEventListener('error', () => {
      if (this.token !== myToken) return;
      const cb = this.clipFinishCallback;
      this.stopAll();
      cb?.();
    }, { once: true });

    el.load();
  }
}

export const audioCoordinator = new AudioCoordinator();
