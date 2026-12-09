import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Link2,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { MUSIC_TRACKS } from '../../data/assets';
import {
  AUDIO_FILE_ACCEPT,
  formatAudioDuration,
  formatAudioFileSize,
  ProcessedCustomAudio,
  processCustomAudioFile,
} from '../../utils/audioUpload';
import { musicEngine, MusicPlaybackState } from '../../utils/musicPlayer';
import {
  extractYouTubeVideoId,
  fetchYouTubeMetadata,
  getCanonicalYouTubeUrl,
  getYouTubeThumbnailUrl,
} from '../../utils/youtubeAudio';
import { SegmentedToggle, ToggleSwitch } from './EditorPrimitives';
import { SongTimelineTrimmer } from './SongTimelineTrimmer';

export interface YouTubeSongPayload {
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  youtubeThumbnail: string;
  youtubeDuration: number;
}

interface CustomMusicSectionProps {
  musicEnabled: boolean;
  musicSource: 'builtin' | 'custom' | 'youtube';
  selectedTrackId: string;
  customAudioName: string;
  customAudioSize: number;
  customAudioDuration: number;
  customAudioUrl: string | null;
  loadingCustomAudio?: boolean;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  youtubeThumbnail: string;
  youtubeDuration: number;
  clipStart: number;
  clipEnd: number;
  volume: number;
  loop: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  onChangeSource: (source: 'builtin' | 'custom' | 'youtube') => void;
  onSelectBuiltinTrack: (trackId: string) => void;
  onUploadCustomAudio: (processed: ProcessedCustomAudio) => void;
  onDeleteCustomAudio: () => void;
  onImportYouTubeSong: (payload: YouTubeSongPayload) => void;
  onUpdateYouTubeMeta: (patch: Partial<YouTubeSongPayload>) => void;
  onDeleteYouTubeSong: () => void;
  onChangeClipRange: (start: number, end: number) => void;
  onChangeVolume: (vol: number) => void;
  onChangeLoop: (loop: boolean) => void;
}

export function CustomMusicSection({
  musicEnabled,
  musicSource,
  selectedTrackId,
  customAudioName,
  customAudioSize,
  customAudioDuration,
  customAudioUrl,
  loadingCustomAudio = false,
  youtubeUrl,
  youtubeVideoId,
  youtubeTitle,
  youtubeThumbnail,
  youtubeDuration,
  clipStart,
  clipEnd,
  volume,
  loop,
  onToggleEnabled,
  onChangeSource,
  onSelectBuiltinTrack,
  onUploadCustomAudio,
  onDeleteCustomAudio,
  onImportYouTubeSong,
  onUpdateYouTubeMeta,
  onDeleteYouTubeSong,
  onChangeClipRange,
  onChangeVolume,
  onChangeLoop,
}: CustomMusicSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDraggingAudio, setIsDraggingAudio] = useState(false);

  // YouTube input state
  const [ytInput, setYtInput] = useState(youtubeUrl || '');
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState('');

  const [playback, setPlayback] = useState<MusicPlaybackState>(() => musicEngine.getState());

  useEffect(() => {
    const unsub = musicEngine.subscribe(setPlayback);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (youtubeUrl && !ytInput) {
      setYtInput(youtubeUrl);
    }
  }, [youtubeUrl, ytInput]);

  // Sync discovered YouTube duration & title from live player back into config
  useEffect(() => {
    if (
      playback.mode === 'youtube' &&
      youtubeVideoId &&
      playback.trackId === youtubeVideoId
    ) {
      const updates: Partial<YouTubeSongPayload> = {};
      if (playback.duration > 0 && Math.abs(playback.duration - youtubeDuration) >= 1) {
        updates.youtubeDuration = Math.round(playback.duration);
      }
      if (
        playback.videoTitle &&
        (!youtubeTitle || youtubeTitle === 'YouTube Wedding Song')
      ) {
        updates.youtubeTitle = playback.videoTitle.slice(0, 120);
      }
      if (Object.keys(updates).length > 0) {
        onUpdateYouTubeMeta(updates);
      }
    }
  }, [
    playback.mode,
    playback.trackId,
    playback.duration,
    playback.videoTitle,
    youtubeVideoId,
    youtubeDuration,
    youtubeTitle,
    onUpdateYouTubeMeta,
  ]);

  const hasCustomAudio = Boolean(customAudioName && (customAudioUrl || loadingCustomAudio));
  const hasYouTubeSong = Boolean(youtubeVideoId);
  const isCustomPlaying = playback.playing && playback.mode === 'custom';
  const isYouTubePlaying =
    playback.playing && playback.mode === 'youtube' && playback.trackId === youtubeVideoId;

  const handleAudioFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setUploadError('');
    try {
      musicEngine.stop();
      const processed = await processCustomAudioFile(file);
      onUploadCustomAudio(processed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not upload audio. Please select an MP3, WAV, AAC, M4A, or OGG file under 6MB.'
      );
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImportYouTube = async () => {
    setYtError('');
    const videoId = extractYouTubeVideoId(ytInput);
    if (!videoId) {
      setYtError(
        'Please paste a valid YouTube link (e.g. youtube.com/watch?v=... or youtu.be/...).'
      );
      return;
    }

    setYtLoading(true);
    try {
      musicEngine.stop();
      const meta = await fetchYouTubeMetadata(videoId);
      // Cue silently via YouTube IFrame API to read exact track duration for the timeline
      const cued = await musicEngine.cueYouTube(videoId);
      const resolvedTitle =
        cued?.title?.trim() || meta.title || 'YouTube Wedding Song';
      const resolvedDuration = cued?.duration && cued.duration > 0 ? cued.duration : 0;

      onImportYouTubeSong({
        youtubeUrl: getCanonicalYouTubeUrl(videoId),
        youtubeVideoId: videoId,
        youtubeTitle: resolvedTitle.slice(0, 120),
        youtubeThumbnail: meta.thumbnailUrl || getYouTubeThumbnailUrl(videoId),
        youtubeDuration: resolvedDuration,
      });
      setYtInput(getCanonicalYouTubeUrl(videoId));
    } catch (err) {
      setYtError(
        err instanceof Error
          ? err.message
          : 'Could not import that YouTube song. Please check the link and try again.'
      );
    } finally {
      setYtLoading(false);
    }
  };

  const handleToggleCustomPreview = async () => {
    if (!customAudioUrl) return;
    if (isCustomPlaying) {
      musicEngine.pause();
    } else {
      await musicEngine.playCustom(customAudioUrl, customAudioName || 'custom', {
        volume,
        loop,
        clipStart,
        clipEnd,
      });
    }
  };

  const handlePlayCustomSelection = async () => {
    if (!customAudioUrl) return;
    musicEngine.setClipRange(clipStart, clipEnd);
    await musicEngine.playCustom(customAudioUrl, customAudioName || 'custom', {
      volume,
      loop,
      clipStart,
      clipEnd,
    });
    musicEngine.seek(clipStart);
  };

  const handleToggleYouTubePreview = async () => {
    if (!youtubeVideoId) return;
    if (isYouTubePlaying) {
      musicEngine.pause();
    } else {
      await musicEngine.playYouTube(youtubeVideoId, {
        volume,
        loop,
        clipStart,
        clipEnd,
      });
    }
  };

  const handlePlayYouTubeSelection = async () => {
    if (!youtubeVideoId) return;
    musicEngine.setClipRange(clipStart, clipEnd);
    const started = await musicEngine.playYouTube(youtubeVideoId, {
      volume,
      loop,
      clipStart,
      clipEnd,
    });
    if (started) {
      musicEngine.seek(clipStart);
    }
  };

  const handleToggleBuiltinPreview = (trackId: string) => {
    if (playback.playing && playback.mode === 'builtin' && playback.trackId === trackId) {
      musicEngine.stop();
    } else {
      musicEngine.play(trackId, { volume, loop });
    }
  };

  const handleClipRangeChange = (nextStart: number, nextEnd: number) => {
    musicEngine.setClipRange(nextStart, nextEnd);
    onChangeClipRange(nextStart, nextEnd);
  };

  const effectiveCustomDuration =
    playback.mode === 'custom' && playback.duration > 0
      ? playback.duration
      : customAudioDuration;

  const effectiveYouTubeDuration =
    playback.mode === 'youtube' && playback.trackId === youtubeVideoId && playback.duration > 0
      ? playback.duration
      : youtubeDuration;

  return (
    <div className="space-y-4">
      {/* Hidden Audio File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={AUDIO_FILE_ACCEPT}
        onChange={(e) => handleAudioFile(e.target.files?.[0])}
        className="hidden"
      />

      {/* Master Music Enable/Disable Banner when off */}
      {!musicEnabled ? (
        <div className="px-3.5 py-3 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span>
            Background music is currently off. Enable it to add a YouTube song, upload your own audio, or choose a melody.
          </span>
          <button
            type="button"
            onClick={() => onToggleEnabled(true)}
            className="px-3 py-1.5 rounded-lg bg-[#8C3D4B] text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Enable
          </button>
        </div>
      ) : (
        <>
          {/* Tri-Mode Source Switcher: YouTube Link | Local Upload | Melodies */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-stone-700">Music Source</label>
            <SegmentedToggle
              value={musicSource}
              onChange={(val) => {
                musicEngine.stop();
                onChangeSource(val);
              }}
              layoutId="music-source-toggle"
              options={[
                { value: 'youtube', label: 'YouTube Link' },
                { value: 'custom', label: 'Local Upload' },
                { value: 'builtin', label: 'Melodies' },
              ]}
            />
          </div>

          {/* 1. YOUTUBE LINK + TIMELINE TRIMMER */}
          {musicSource === 'youtube' ? (
            <div className="space-y-3">
              {/* Direct Paste YouTube Link Input */}
              <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#8C3D4B]/10 text-[#8C3D4B] flex items-center justify-center shrink-0">
                    <Youtube className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900">
                      Add Song from YouTube Link
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Paste any YouTube or YouTube Music link to import the song and pick its best part
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={ytInput}
                      onChange={(e) => {
                        setYtInput(e.target.value);
                        if (ytError) setYtError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleImportYouTube();
                        }
                      }}
                      placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                      className="w-full pl-8 pr-3 py-2.5 text-xs bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B] focus:ring-2 focus:ring-[#8C3D4B]/12"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={ytLoading || !ytInput.trim()}
                    onClick={handleImportYouTube}
                    className="px-4 py-2.5 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-55 shrink-0"
                  >
                    {ytLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Importing...
                      </>
                    ) : hasYouTubeSong ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        Update Song
                      </>
                    ) : (
                      <>
                        <Music className="w-3.5 h-3.5" />
                        Import Song
                      </>
                    )}
                  </button>
                </div>

                {(ytError || (playback.mode === 'youtube' && playback.error)) && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {ytError || playback.error}
                  </div>
                )}
              </div>

              {/* Imported YouTube Track Card + Best-Part Timeline Selector */}
              {hasYouTubeSong && (
                <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/80 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-13 h-13 rounded-xl overflow-hidden border border-stone-200 bg-stone-900 shrink-0 shadow-xs">
                        <img
                          src={youtubeThumbnail || getYouTubeThumbnailUrl(youtubeVideoId)}
                          alt={youtubeTitle || 'YouTube song cover'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={handleToggleYouTubePreview}
                          aria-label={isYouTubePlaying ? 'Pause YouTube song' : 'Play YouTube song'}
                          className="absolute inset-0 bg-black/40 hover:bg-black/55 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          {playback.loading && playback.mode === 'youtube' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : isYouTubePlaying ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 ml-0.5" />
                          )}
                        </button>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-stone-900 truncate">
                            {youtubeTitle || 'YouTube Wedding Song'}
                          </p>
                          {isYouTubePlaying && (
                            <span
                              aria-hidden="true"
                              className="inline-flex items-end gap-[2px] h-3 shrink-0"
                            >
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-1" />
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-2" />
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                          {[
                            'YouTube',
                            effectiveYouTubeDuration > 0
                              ? formatAudioDuration(effectiveYouTubeDuration)
                              : 'Ready to play',
                            clipStart > 0 || clipEnd > 0
                              ? `Clip ${formatAudioDuration(clipStart)}–${formatAudioDuration(
                                  clipEnd > clipStart ? clipEnd : effectiveYouTubeDuration
                                )}`
                              : 'Full song',
                          ].join(' · ')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        musicEngine.stop();
                        setYtInput('');
                        setYtError('');
                        onDeleteYouTubeSong();
                      }}
                      title="Remove YouTube song"
                      aria-label="Remove YouTube song"
                      className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-stone-500 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Interactive Song Best-Part Timeline Trimmer */}
                  <SongTimelineTrimmer
                    trackSeed={youtubeVideoId}
                    duration={effectiveYouTubeDuration}
                    currentTime={
                      playback.mode === 'youtube' && playback.trackId === youtubeVideoId
                        ? playback.currentTime
                        : clipStart
                    }
                    isPlaying={isYouTubePlaying}
                    clipStart={clipStart}
                    clipEnd={clipEnd}
                    onChangeClip={handleClipRangeChange}
                    onPlaySelection={handlePlayYouTubeSelection}
                    onPause={() => musicEngine.pause()}
                    onSeek={(sec) => {
                      if (playback.mode === 'youtube' && playback.trackId === youtubeVideoId) {
                        musicEngine.seek(sec);
                      } else {
                        musicEngine.playYouTube(youtubeVideoId, {
                          volume,
                          loop,
                          clipStart: sec,
                          clipEnd,
                        });
                      }
                    }}
                  />
                </div>
              )}
            </div>
          ) : musicSource === 'custom' ? (
            /* 2. LOCAL CUSTOM UPLOADED SONG + TIMELINE TRIMMER */
            <div className="space-y-3">
              {hasCustomAudio ? (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/80 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={!customAudioUrl || loadingCustomAudio}
                        onClick={handleToggleCustomPreview}
                        aria-label={isCustomPlaying ? 'Pause uploaded song' : 'Play uploaded song'}
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-50 shadow-xs ${
                          isCustomPlaying
                            ? 'bg-[#8C3D4B] text-white scale-105'
                            : 'bg-white border border-stone-200 text-stone-800 hover:border-[#8C3D4B] hover:text-[#8C3D4B]'
                        }`}
                      >
                        {isCustomPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-stone-900 truncate">
                            {customAudioName}
                          </p>
                          {isCustomPlaying && (
                            <span
                              aria-hidden="true"
                              className="inline-flex items-end gap-[2px] h-3 shrink-0"
                            >
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-1" />
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-2" />
                              <span className="w-[2px] h-full bg-[#8C3D4B] rounded-full animate-eq-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                          {loadingCustomAudio
                            ? 'Loading saved audio...'
                            : [
                                effectiveCustomDuration > 0
                                  ? formatAudioDuration(effectiveCustomDuration)
                                  : null,
                                customAudioSize > 0 ? formatAudioFileSize(customAudioSize) : null,
                                'Uploaded song',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => fileInputRef.current?.click()}
                        title="Replace song"
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span className="hidden sm:inline">Replace</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          musicEngine.stop();
                          onDeleteCustomAudio();
                        }}
                        title="Remove uploaded song"
                        aria-label="Remove uploaded song"
                        className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-stone-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Best-Part Timeline Selector for Local Uploaded Song */}
                  {customAudioUrl && (
                    <SongTimelineTrimmer
                      trackSeed={customAudioName || 'local-song'}
                      duration={effectiveCustomDuration}
                      currentTime={playback.mode === 'custom' ? playback.currentTime : clipStart}
                      isPlaying={isCustomPlaying}
                      clipStart={clipStart}
                      clipEnd={clipEnd}
                      onChangeClip={handleClipRangeChange}
                      onPlaySelection={handlePlayCustomSelection}
                      onPause={() => musicEngine.pause()}
                      onSeek={(sec) => {
                        if (playback.mode === 'custom') {
                          musicEngine.seek(sec);
                        } else {
                          musicEngine
                            .playCustom(customAudioUrl, customAudioName || 'custom', {
                              volume,
                              loop,
                              clipStart: sec,
                              clipEnd,
                            })
                            .then(() => musicEngine.seek(sec));
                        }
                      }}
                    />
                  )}
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingAudio(true);
                  }}
                  onDragLeave={() => setIsDraggingAudio(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingAudio(false);
                    const file = e.dataTransfer.files?.[0];
                    handleAudioFile(file);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                    isDraggingAudio
                      ? 'border-[#8C3D4B] bg-rose-50/40'
                      : 'border-stone-300 bg-stone-50/50 hover:border-[#8C3D4B]/60'
                  }`}
                >
                  <div className="w-11 h-11 mx-auto rounded-2xl bg-[#8C3D4B]/10 text-[#8C3D4B] flex items-center justify-center mb-2.5">
                    <Music className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-stone-900">
                    {processing ? 'Processing your song...' : 'Upload your wedding song'}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Select or drop an MP3, WAV, AAC, M4A, or OGG file (up to 6MB) and trim its best part
                  </p>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {processing ? 'Preparing audio...' : 'Choose Audio File'}
                  </button>
                </div>
              )}

              {uploadError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {uploadError}
                </div>
              )}
            </div>
          ) : (
            /* 3. CURATED BUILT-IN WEDDING MELODIES */
            <div className="space-y-1.5">
              {MUSIC_TRACKS.map((track) => {
                const selected = selectedTrackId === track.id;
                const isThisPlaying =
                  playback.playing &&
                  playback.mode === 'builtin' &&
                  playback.trackId === track.id;

                return (
                  <div
                    key={track.id}
                    onClick={() => onSelectBuiltinTrack(track.id)}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#8C3D4B] bg-[#8C3D4B]/6'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBuiltinTrack(track.id);
                          handleToggleBuiltinPreview(track.id);
                        }}
                        aria-label={isThisPlaying ? `Pause ${track.title}` : `Preview ${track.title}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isThisPlaying
                            ? 'bg-[#8C3D4B] text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {isThisPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5 ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-900 truncate">
                          {track.title}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">{track.subtitle}</p>
                      </div>
                    </div>
                    {selected && (
                      <span className="w-5 h-5 rounded-full bg-[#8C3D4B] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Playback Controls: Volume Slider + Loop Switch */}
          <div className="pt-2 border-t border-stone-100 space-y-3">
            {/* Volume Slider */}
            <div className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = volume > 0 ? 0 : 0.75;
                    musicEngine.setVolume(next);
                    onChangeVolume(next);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 cursor-pointer"
                >
                  {volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-stone-500" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#8C3D4B]" />
                  )}
                  Volume
                </button>
                <span className="text-xs font-semibold text-[#8C3D4B] tabular-nums">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const next = parseFloat(e.target.value);
                  musicEngine.setVolume(next);
                  onChangeVolume(next);
                }}
                aria-label="Background music volume"
                className="w-full h-1.5 accent-[#8C3D4B] cursor-pointer"
              />
            </div>

            {/* Loop Song Toggle */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50">
              <div className="flex items-center gap-2 min-w-0">
                <Repeat className="w-3.5 h-3.5 text-[#8C3D4B] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-800">Loop selected part</p>
                  <p className="text-[11px] text-stone-500">
                    Continuously replay your chosen song segment while guests browse
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={loop}
                onChange={(next) => {
                  musicEngine.setLoop(next);
                  onChangeLoop(next);
                }}
                ariaLabel="Loop background music"
              />
            </div>

            <p className="text-[11px] text-stone-500 leading-relaxed">
              Your chosen song &amp; selected best part play automatically when guests tap &ldquo;Open Invitation&rdquo; and can be controlled anytime via the floating animated disc icon.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
