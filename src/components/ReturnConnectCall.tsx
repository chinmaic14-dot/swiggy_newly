import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  PhoneOff,
  Settings,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ReturnConnectCallProps {
  roomId: string;
  peerName: string;
  callType: 'voice' | 'video';
  userName: string;
  onEnd: (durationSec: number, mode: 'zegocloud' | 'local-preview') => void;
  onOpenSettings: () => void;
}

declare global {
  interface Window {
    ZegoUIKitPrebuilt?: any;
  }
}

function loadZegoScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.ZegoUIKitPrebuilt) return resolve(true);
    const existing = document.getElementById('zego-uikit-script');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.ZegoUIKitPrebuilt)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'zego-uikit-script';
    script.src = 'https://unpkg.com/@zegocloud/zego-uikit-prebuilt/zego-uikit-prebuilt.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.ZegoUIKitPrebuilt));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export const ReturnConnectCall: React.FC<ReturnConnectCallProps> = ({
  roomId,
  peerName,
  callType,
  userName,
  onEnd,
  onOpenSettings,
}) => {
  const { apiKeys } = useApp();
  const zegoContainerRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zegoInstanceRef = useRef<any>(null);

  const appIdStr = apiKeys.zegoAppId.trim() || (import.meta.env.VITE_ZEGOCLOUD_APP_ID as string) || '';
  const serverSecret =
    apiKeys.zegoServerSecret.trim() || (import.meta.env.VITE_ZEGOCLOUD_SERVER_SECRET as string) || '';
  const hasZegoKeys = Boolean(appIdStr && serverSecret && Number(appIdStr) > 0);

  const [mode, setMode] = useState<'zegocloud' | 'local-preview'>(
    hasZegoKeys ? 'zegocloud' : 'local-preview'
  );
  const [phase, setPhase] = useState<'ringing' | 'connecting' | 'connected'>('ringing');
  const [seconds, setSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(callType === 'voice');
  const [mediaNotice, setMediaNotice] = useState('');

  // Call lifecycle + timer
  useEffect(() => {
    const t1 = setTimeout(() => setPhase('connecting'), 1100);
    const t2 = setTimeout(() => setPhase('connected'), 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'connected') return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Initialize ZegoCloud or real browser getUserMedia fallback
  useEffect(() => {
    let cancelled = false;

    const startLocalFallback = async () => {
      setMode('local-preview');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setMediaNotice('Browser media preview unavailable in this context. Call timer active.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (localVideoRef.current && callType === 'video') {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
      } catch {
        setMediaNotice(
          'Camera or microphone permission blocked. You can still test mute, timer, and end-call controls.'
        );
      }
    };

    const startZego = async () => {
      const ok = await loadZegoScript();
      if (cancelled) return;
      if (!ok || !window.ZegoUIKitPrebuilt || !zegoContainerRef.current) {
        setMediaNotice('Could not load ZegoCloud SDK. Using local media preview fallback.');
        startLocalFallback();
        return;
      }
      try {
        const appID = Number(appIdStr);
        const userID = `trf_${Date.now()}`;
        const kitToken = window.ZegoUIKitPrebuilt.generateKitTokenForTest(
          appID,
          serverSecret,
          roomId,
          userID,
          userName
        );
        const zp = window.ZegoUIKitPrebuilt.create(kitToken);
        zegoInstanceRef.current = zp;
        zp.joinRoom({
          container: zegoContainerRef.current,
          scenario: { mode: window.ZegoUIKitPrebuilt.OneONoneCall },
          turnOnCameraWhenJoining: callType === 'video',
          turnOnMicrophoneWhenJoining: true,
          showPreJoinView: false,
          onLeaveRoom: () => onEnd(seconds, 'zegocloud'),
        });
      } catch {
        setMediaNotice('ZegoCloud initialization failed — verify App ID & Secret in Settings.');
        startLocalFallback();
      }
    };

    if (hasZegoKeys) {
      startZego();
    } else {
      startLocalFallback();
    }

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        zegoInstanceRef.current?.destroy?.();
      } catch {
        // Ignore cleanup errors
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasZegoKeys, roomId, callType]);

  const toggleMic = () => {
    const next = !micMuted;
    setMicMuted(next);
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleCam = () => {
    const next = !camOff;
    setCamOff(next);
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const handleEnd = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    try {
      zegoInstanceRef.current?.destroy?.();
    } catch {
      // ignore
    }
    onEnd(seconds, mode);
  };

  const fmt = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#0D0D0F]/95 text-[#F5F2EB] flex flex-col">
      {/* Top Bar */}
      <div className="px-6 py-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#4FB286]" />
          <div>
            <p className="text-sm font-semibold">
              {peerName} · {callType === 'video' ? 'Video Call' : 'Voice Call'}
            </p>
            <p className="text-[11px] text-[#F5F2EB]/65 font-mono tabular-nums">
              Room {roomId} · Privacy-safe (no phone numbers exposed) · {phase === 'connected' ? fmt(seconds) : phase}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleEnd}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close call"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Subtle setup notice when using fallback */}
      {mode === 'local-preview' && (
        <div className="px-6 py-2.5 bg-[#E5A93C]/12 border-b border-[#E5A93C]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5F2EB]">
          <span>
            Running live browser media preview fallback. Add ZegoCloud App ID &amp; Server Secret in Settings for two-device calling.
          </span>
          <button
            type="button"
            onClick={() => {
              handleEnd();
              onOpenSettings();
            }}
            className="inline-flex items-center gap-1.5 text-[#E5A93C] font-medium hover:underline cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" /> Open API Settings
          </button>
        </div>
      )}

      {/* Main Call Stage */}
      <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden">
        {mode === 'zegocloud' ? (
          <div ref={zegoContainerRef} className="w-full h-full max-w-5xl rounded-2xl overflow-hidden bg-black" />
        ) : (
          <div className="w-full max-w-3xl aspect-video rounded-2xl bg-[#1C1C20] border border-white/10 relative overflow-hidden flex items-center justify-center">
            {callType === 'video' && !camOff ? (
              <video
                ref={localVideoRef}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center space-y-3">
                <div className="w-20 h-20 rounded-full bg-[#E86A50]/20 border border-[#E86A50]/40 flex items-center justify-center mx-auto">
                  <span className="font-display text-2xl font-semibold text-[#F5F2EB]">
                    {peerName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                </div>
                <p className="font-display text-xl font-medium">{peerName}</p>
                <p className="text-xs font-mono tabular-nums text-[#4FB286] uppercase tracking-wider">
                  {phase === 'connected' ? `Connected · ${fmt(seconds)}` : `${phase}...`}
                </p>
              </div>
            )}

            {callType === 'video' && !camOff && (
              <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg bg-black/60 text-xs font-mono tabular-nums">
                Local preview · {fmt(seconds)}
              </div>
            )}

            {mediaNotice && (
              <div className="absolute top-4 inset-x-4 mx-auto max-w-md px-3.5 py-2 rounded-lg bg-black/75 text-[11px] text-center text-[#F5F2EB]/85">
                {mediaNotice}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="px-6 py-5 border-t border-white/10 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={toggleMic}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            micMuted ? 'bg-[#E5A93C] text-[#121214]' : 'bg-white/12 hover:bg-white/20 text-white'
          }`}
          aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {callType === 'video' && (
          <button
            type="button"
            onClick={toggleCam}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              camOff ? 'bg-[#E5A93C] text-[#121214]' : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
            aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
          >
            {camOff ? <CameraOff className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
          </button>
        )}

        {callType === 'voice' && (
          <button
            type="button"
            onClick={toggleCam}
            className="w-12 h-12 rounded-full bg-white/12 hover:bg-white/20 text-white/60 flex items-center justify-center cursor-pointer"
            title="Start a Video Call from the ticket screen to enable camera"
            aria-label="Camera toggle"
          >
            <Video className="w-5 h-5" />
          </button>
        )}

        <button
          type="button"
          onClick={handleEnd}
          className="px-6 h-12 rounded-full bg-[#E86A50] hover:bg-[#d85c43] text-white font-medium text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          End Call
        </button>
      </div>
    </div>
  );
};
