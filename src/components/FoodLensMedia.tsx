import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Maximize2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Star,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FoodMomentTag } from '../types';
import { hydrateMediaUrl } from '../services/mediaStorageService';
import {
  MIN_MEDIA_DURATION_SEC,
  MAX_MEDIA_DURATION_SEC,
  checkFoodRelevanceText,
  inspectVideoFramesForBlankness,
  probeMediaDuration,
  validateMimeAndSize,
} from '../services/foodGuardrailService';

interface VideoPlayerProps {
  src?: string;
  mediaBlobId?: string;
  thumbnail?: string;
  externalLink?: string;
  title?: string;
  dishName?: string;
  restaurantName?: string;
  momentTag?: FoodMomentTag;
  captionScript?: string;
  durationSec?: number;
  ratings?: { taste: number; quantity: number; freshness: number; packaging: number };
}

function speakReview(text: string, muted: boolean, onEnd?: () => void) {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.98;
    utt.pitch = 1.0;
    utt.lang = 'en-IN';
    if (onEnd) utt.onend = onEnd;
    window.speechSynthesis.speak(utt);
  } catch {
    // Ignore speech synthesis errors gracefully
  }
}

function stopSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export const FoodLensVideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  mediaBlobId,
  thumbnail,
  externalLink,
  title = 'Verified dish clip',
  dishName,
  restaurantName,
  momentTag,
  captionScript,
  durationSec = 15,
  ratings,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(src);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(durationSec);
  const [copied, setCopied] = useState(false);

  // Hydrate IndexedDB blob URL if stored locally
  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;
    if (mediaBlobId) {
      hydrateMediaUrl(mediaBlobId, src).then((url) => {
        if (!active) {
          if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url?.startsWith('blob:')) objectUrlToRevoke = url;
        setResolvedSrc(url);
      });
    } else {
      setResolvedSrc(src);
    }
    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [mediaBlobId, src]);

  // Clean up speech on unmount
  useEffect(() => () => stopSpeech(), []);

  const isReelMode = !resolvedSrc;

  // Timer loop for dish-specific Food Reel mode
  useEffect(() => {
    if (!isReelMode || !playing) return;
    const stepMs = 100;
    const inc = (stepMs / 1000 / Math.max(1, duration)) * 100;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + inc;
        if (next >= 100) {
          setPlaying(false);
          stopSpeech();
          return 100;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(id);
  }, [isReelMode, playing, duration]);

  const togglePlay = () => {
    if (isReelMode) {
      if (playing) {
        setPlaying(false);
        stopSpeech();
      } else {
        if (progress >= 99) setProgress(0);
        setPlaying(true);
        const script =
          captionScript ||
          `${dishName || title}${restaurantName ? ` from ${restaurantName}` : ''}. Verified FoodLens dish review.`;
        speakReview(script, muted);
      }
      return;
    }

    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (isReelMode) {
      if (nextMuted) stopSpeech();
      return;
    }
    const v = videoRef.current;
    if (v) v.muted = nextMuted;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setProgress(val);
    if (!isReelMode) {
      const v = videoRef.current;
      if (v && duration) v.currentTime = (val / 100) * duration;
    }
  };

  const handleFullscreen = () => {
    const el = isReelMode ? containerRef.current : videoRef.current || containerRef.current;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  const targetLink =
    externalLink ||
    (resolvedSrc && !resolvedSrc.startsWith('blob:') ? resolvedSrc : window.location.href);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  // Reel visual choreography
  const scale = isReelMode ? 1 + (progress / 100) * 0.14 : 1;
  const shiftX = isReelMode ? ((progress / 100) - 0.5) * 4 : 0;
  const showScoreCard = isReelMode && progress >= 65 && Boolean(ratings);
  const foodAvg = ratings
    ? ((ratings.taste + ratings.quantity + ratings.freshness + ratings.packaging) / 4).toFixed(1)
    : null;

  return (
    <div
      ref={containerRef}
      className="rounded-xl overflow-hidden border border-[#EAE5DC] dark:border-[#F5F2EB]/12 bg-[#121214]"
    >
      <div className="relative aspect-video bg-black overflow-hidden">
        {isReelMode ? (
          <>
            <img
              src={thumbnail}
              alt={`${dishName || title} food review reel`}
              referrerPolicy="no-referrer"
              style={{
                transform: `scale(${scale.toFixed(3)}) translateX(${shiftX.toFixed(2)}%)`,
                transition: playing ? 'transform 120ms linear' : 'transform 300ms ease',
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45 pointer-events-none" />

            {/* Top metadata */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] text-[#F5F2EB]">
              <span className="font-medium truncate">
                {dishName || title}
                {restaurantName ? ` · ${restaurantName}` : ''}
              </span>
              {momentTag && (
                <span className="shrink-0 ml-2 px-2 py-0.5 rounded bg-black/60 text-[#E5A93C] font-medium">
                  {momentTag}
                </span>
              )}
            </div>

            {/* Bottom subtitle / score card */}
            {showScoreCard && ratings ? (
              <div className="absolute inset-x-4 bottom-4 rounded-lg bg-black/78 backdrop-blur-xs border border-white/15 px-3.5 py-2.5 text-[#F5F2EB] flex items-center justify-between gap-3">
                <div className="grid grid-cols-4 gap-3 text-[10px] tabular-nums">
                  <div>
                    <p className="opacity-65">Taste</p>
                    <p className="font-mono font-semibold text-xs">{ratings.taste}/5</p>
                  </div>
                  <div>
                    <p className="opacity-65">Qty</p>
                    <p className="font-mono font-semibold text-xs">{ratings.quantity}/5</p>
                  </div>
                  <div>
                    <p className="opacity-65">Fresh</p>
                    <p className="font-mono font-semibold text-xs">{ratings.freshness}/5</p>
                  </div>
                  <div>
                    <p className="opacity-65">Pack</p>
                    <p className="font-mono font-semibold text-xs">{ratings.packaging}/5</p>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-3 border-l border-white/15">
                  <p className="text-[10px] opacity-65">Food Score</p>
                  <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#E5A93C]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {foodAvg}
                  </p>
                </div>
              </div>
            ) : (
              captionScript && (
                <div className="absolute inset-x-4 bottom-4 text-center">
                  <p className="inline-block max-w-full rounded-lg bg-black/68 px-3 py-1.5 text-xs text-[#F5F2EB] leading-snug line-clamp-2">
                    {captionScript}
                  </p>
                </div>
              )
            )}
          </>
        ) : (
          <video
            ref={videoRef}
            src={resolvedSrc}
            poster={thumbnail}
            preload="metadata"
            playsInline
            onEnded={() => setPlaying(false)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || durationSec)}
            onTimeUpdate={(e) => {
              const d = e.currentTarget.duration || 0;
              if (d > 0) setProgress((e.currentTarget.currentTime / d) * 100);
            }}
            className="w-full h-full object-cover"
            aria-label={title}
          />
        )}

        {!playing && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play food video review"
            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-[#F5F2EB]/95 text-[#121214] flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 ml-0.5 fill-current" />
            </span>
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="px-3 py-2.5 bg-[#1C1C20] text-[#F5F2EB] flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            className="p-1 hover:text-[#E86A50] transition-colors cursor-pointer"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={progress}
            onChange={handleSeek}
            className="flex-1 accent-[#E86A50] h-1 cursor-pointer"
            aria-label="Seek video"
          />
          <span className="text-[11px] font-mono tabular-nums opacity-75">
            {fmt((progress / 100) * duration)} / {fmt(duration)}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            className="p-1 hover:text-[#E86A50] transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="p-1 hover:text-[#E86A50] transition-colors cursor-pointer"
            aria-label="Fullscreen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[11px]">
          <a
            href={targetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#E5A93C] hover:underline truncate"
          >
            <ExternalLink className="w-3 h-3 shrink-0" />
            Open Video Link
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[#F5F2EB]/75 hover:text-white shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[#4FB286]" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AudioPlayerProps {
  src?: string;
  mediaBlobId?: string;
  durationSec?: number;
  spokenScript?: string;
  label?: string;
}

const WAVE_BARS = [28, 52, 74, 38, 86, 60, 44, 92, 68, 36, 78, 58, 42, 82, 64, 32, 70, 50, 88, 48, 62, 34, 72, 46];

export const FoodLensAudioPlayer: React.FC<AudioPlayerProps> = ({
  src,
  mediaBlobId,
  durationSec = 14,
  spokenScript,
  label,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(src);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationSec);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;
    if (mediaBlobId) {
      hydrateMediaUrl(mediaBlobId, src).then((url) => {
        if (!active) {
          if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url?.startsWith('blob:')) objectUrlToRevoke = url;
        setResolvedSrc(url);
      });
    } else {
      setResolvedSrc(src);
    }
    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [mediaBlobId, src]);

  useEffect(() => () => stopSpeech(), []);

  const isVoiceScript = !resolvedSrc;

  useEffect(() => {
    if (!isVoiceScript || !playing) return;
    const id = window.setInterval(() => {
      setCurrent((prev) => {
        const next = prev + 0.1;
        if (next >= duration) {
          setPlaying(false);
          stopSpeech();
          return duration;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [isVoiceScript, playing, duration]);

  const toggle = () => {
    if (isVoiceScript) {
      if (playing) {
        setPlaying(false);
        stopSpeech();
      } else {
        if (current >= duration - 0.2) setCurrent(0);
        setPlaying(true);
        if (spokenScript) {
          speakReview(spokenScript, false, () => {
            setPlaying(false);
            setCurrent(duration);
          });
        }
      }
      return;
    }

    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play().catch(() => {});
      setPlaying(true);
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const replay = () => {
    if (isVoiceScript) {
      stopSpeech();
      setCurrent(0);
      setPlaying(true);
      if (spokenScript) {
        speakReview(spokenScript, false, () => {
          setPlaying(false);
          setCurrent(duration);
        });
      }
      return;
    }

    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    setCurrent(0);
    a.play().catch(() => {});
    setPlaying(true);
  };

  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;
  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  return (
    <div className="rounded-xl border border-[#EAE5DC] dark:border-[#F5F2EB]/12 bg-[#FAF7F2] dark:bg-[#141923] px-3.5 py-3 flex items-center gap-3">
      {!isVoiceScript && (
        <audio
          ref={audioRef}
          src={resolvedSrc}
          preload="metadata"
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
          }}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onEnded={() => setPlaying(false)}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice review' : 'Play voice review'}
        className="w-9 h-9 rounded-full bg-[#E86A50] text-white flex items-center justify-center shrink-0 hover:bg-[#d85c43] transition-colors cursor-pointer"
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
      </button>

      <div className="flex-1 flex flex-col gap-1 min-w-0">
        {label && (
          <p className="text-[10px] font-medium text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 truncate">
            {label}
          </p>
        )}
        <div className="flex items-center gap-[3px] h-7">
          {WAVE_BARS.map((h, i) => {
            const filled = i / WAVE_BARS.length <= ratio;
            return (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={`flex-1 rounded-full transition-colors ${
                  filled ? 'bg-[#E86A50]' : 'bg-[#1A1A1D]/18 dark:bg-[#F5F2EB]/20'
                }`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
          <span>{fmt(current)}</span>
          <span>{fmt(duration)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={replay}
        aria-label="Replay audio"
        className="p-1.5 rounded-lg text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 hover:text-[#E86A50] transition-colors cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
      </button>
    </div>
  );
};

export interface PendingUploadedMedia {
  type: 'video' | 'audio';
  url: string;
  blob: Blob;
  durationSec: number;
  fileName: string;
}

interface MediaUploaderProps {
  onMediaReady: (media: PendingUploadedMedia) => void;
  onClear: () => void;
  currentMedia: PendingUploadedMedia | null;
  dishName?: string;
  foodMomentTag?: FoodMomentTag | '';
  notes?: string;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({
  onMediaReady,
  onClear,
  currentMedia,
  dishName,
  foodMomentTag,
  notes,
}) => {
  const [recordingMode, setRecordingMode] = useState<'none' | 'audio' | 'video'>('none');
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const validateAndAttach = async (
    type: 'video' | 'audio',
    blob: Blob,
    fileName: string,
    fallbackDuration: number
  ) => {
    setError('');
    setWarning('');
    setUploadProgress(20);
    setStatusLabel('Checking food relevance & format...');

    // Text check on filename + notes
    const textCheck = checkFoodRelevanceText({
      fileName,
      notes,
      dishName,
      foodMomentTag: foodMomentTag || undefined,
    });
    if (!textCheck.ok) {
      setUploadProgress(0);
      setStatusLabel('');
      setError(textCheck.error || 'Only food tastings, dishes, or dining experiences can be published to FoodLens.');
      return;
    }
    if (textCheck.warning) setWarning(textCheck.warning);

    setUploadProgress(45);
    const probed = await probeMediaDuration(blob, type);
    const finalDur = probed && Number.isFinite(probed) ? probed : fallbackDuration;

    if (finalDur < MIN_MEDIA_DURATION_SEC) {
      setUploadProgress(0);
      setStatusLabel('');
      setError('Clip is too short. Please capture at least 2 seconds of your food review.');
      return;
    }
    if (finalDur > MAX_MEDIA_DURATION_SEC) {
      setUploadProgress(0);
      setStatusLabel('');
      setError('Clip exceeds 3 minutes. Please keep FoodLens reviews concise.');
      return;
    }

    // 3-frame canvas blank check on videos
    if (type === 'video') {
      setUploadProgress(75);
      setStatusLabel('Inspecting 3 video frames...');
      const frameCheck = await inspectVideoFramesForBlankness(blob);
      if (!frameCheck.ok) {
        setUploadProgress(0);
        setStatusLabel('');
        setError(
          frameCheck.reason ||
            'Only food tastings, dishes, or dining experiences can be published to FoodLens.'
        );
        return;
      }
    }

    setUploadProgress(100);
    const url = URL.createObjectURL(blob);
    onMediaReady({
      type,
      url,
      blob,
      durationSec: Math.round(finalDur),
      fileName,
    });
    setTimeout(() => {
      setUploadProgress(0);
      setStatusLabel('');
    }, 350);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setWarning('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mimeCheck = validateMimeAndSize(file);
    if (!mimeCheck.ok || !mimeCheck.type) {
      setError(mimeCheck.error || 'Unsupported file.');
      return;
    }

    await validateAndAttach(mimeCheck.type, file, file.name, 10);
  };

  const startRecording = async (mode: 'audio' | 'video') => {
    setError('');
    setWarning('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Browser recording is unavailable here. Please upload an MP4, WebM, MOV, or audio clip.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === 'video',
      });
      streamRef.current = stream;
      setRecordingMode(mode);
      setElapsed(0);
      chunksRef.current = [];

      if (mode === 'video' && previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        previewVideoRef.current.play().catch(() => {});
      }

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = mode === 'video' ? 'video/webm' : 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        stream.getTracks().forEach((t) => t.stop());
        setRecordingMode('none');
        validateAndAttach(
          mode,
          blob,
          `${dishName || 'dish'}-review.${mode === 'video' ? 'webm' : 'webm'}`,
          Math.max(2, elapsed)
        );
      };
      recorder.start();
      timerRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch {
      setError('Camera or microphone permission blocked. You can still upload a food clip.');
      setRecordingMode('none');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  if (currentMedia) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="truncate">Preview: {currentMedia.fileName}</span>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[#E86A50] hover:underline shrink-0 ml-2 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
        {currentMedia.type === 'video' ? (
          <FoodLensVideoPlayer src={currentMedia.url} title={currentMedia.fileName} />
        ) : (
          <FoodLensAudioPlayer src={currentMedia.url} durationSec={currentMedia.durationSec} />
        )}
        {warning && <p className="text-[11px] text-[#E5A93C]">{warning}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recordingMode !== 'none' ? (
        <div className="rounded-xl border border-[#E86A50]/50 bg-[#1C1C20] text-[#F5F2EB] p-4 space-y-3">
          {recordingMode === 'video' && (
            <video
              ref={previewVideoRef}
              muted
              playsInline
              className="w-full max-h-48 rounded-lg object-cover bg-black"
            />
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium font-mono tabular-nums">
              Recording food {recordingMode} · 0:{String(elapsed).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" /> Stop &amp; Check
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/20 text-xs font-medium hover:border-[#E86A50] transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#E86A50]" />
            Upload Food Clip
            <input
              type="file"
              accept="audio/*,video/mp4,video/webm,video/quicktime"
              onChange={handleFile}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => startRecording('audio')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-xs font-medium hover:border-[#E86A50] transition-colors cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#E5A93C]" />
            Record Audio
          </button>
          <button
            type="button"
            onClick={() => startRecording('video')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-xs font-medium hover:border-[#E86A50] transition-colors cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-[#4FB286]" />
            Record Video
          </button>
        </div>
      )}

      {uploadProgress > 0 && (
        <div className="space-y-1">
          <div className="h-1.5 rounded-full bg-[#EAE5DC] dark:bg-[#F5F2EB]/10 overflow-hidden">
            <div
              className="h-full bg-[#E86A50] transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-[11px] font-mono tabular-nums opacity-65">
            {statusLabel || 'Validating media'} {uploadProgress}%
          </p>
        </div>
      )}

      {error && (
        <p className="text-xs text-[#E86A50] bg-[#E86A50]/10 border border-[#E86A50]/25 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      {warning && !error && <p className="text-[11px] text-[#E5A93C]">{warning}</p>}
    </div>
  );
};
