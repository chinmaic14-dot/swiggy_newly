export const FOOD_ONLY_BLOCK_MESSAGE =
  'Only food tastings, dishes, or dining experiences can be published to FoodLens.';

export const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB
export const MIN_MEDIA_DURATION_SEC = 1.5;
export const MAX_MEDIA_DURATION_SEC = 180; // 3 minutes

const NON_FOOD_PATTERNS = [
  /\b(flower|bunny|bbb|sintel|t-?rex|dinosaur|roar)\b/i,
  /\b(cat|dog|puppy|kitten|pet|bird|wildlife|zoo)\b/i,
  /\b(car|bike|traffic|highway|racing|drift|motor)\b/i,
  /\b(fortnite|minecraft|valorant|pubg|gameplay|twitch|gaming)\b/i,
  /\b(screenshot|screen[\s_-]?record|desktop|zoom[\s_-]?call|meeting|slide|invoice|receipt[\s_-]?pdf|document)\b/i,
  /\b(ringtone|alarm|podcast[\s_-]?politics|news[\s_-]?clip|meme|prank|dance|tiktok[\s_-]?dance|workout|gym|selfie[\s_-]?filter)\b/i,
  /\b(blank|empty[\s_-]?test|black[\s_-]?screen|silence|noise[\s_-]?test|color[\s_-]?bars)\b/i,
];

const FOOD_POSITIVE_PATTERNS = [
  /\b(food|dish|meal|taste|tasting|bite|flavor|flavour|spice|spicy|sweet|crispy|crunch|fresh|hot|warm|plate|plating|portion|pack|packaging|box|delivery|aroma|sauce|chutney|gravy|cheese|crust|broth|noodle|dosa|idli|biryani|curry|chicken|paneer|pizza|pasta|burger|fries|salad|bowl|dessert|cake|tiramisu|coffee|kaapi|lassi|tea|drink|chef|kitchen|restaurant|review|dinner|lunch|breakfast|snack|yum|delicious|sambar|naan|dumpling|rice|roll|panna|cotta|dining|eat|eating)\b/i,
];

export function validateMimeAndSize(file: File): {
  ok: boolean;
  type?: 'video' | 'audio';
  error?: string;
} {
  const mime = (file.type || '').toLowerCase();
  const isAudio = mime.startsWith('audio/');
  const isVideo = ALLOWED_VIDEO_MIMES.has(mime);

  if (!isAudio && !isVideo) {
    if (mime.startsWith('video/')) {
      return {
        ok: false,
        error: 'Unsupported video format. Please use MP4, WebM, or QuickTime (MOV).',
      };
    }
    return {
      ok: false,
      error: `${FOOD_ONLY_BLOCK_MESSAGE} Accepted formats: MP4, WebM, MOV, or Audio (MP3/WAV/M4A/WebM).`,
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: FOOD_ONLY_BLOCK_MESSAGE,
    };
  }

  if (file.size > MAX_MEDIA_BYTES) {
    return {
      ok: false,
      error: 'Media file exceeds the 25 MB limit. Please upload a shorter clip.',
    };
  }

  return { ok: true, type: isVideo ? 'video' : 'audio' };
}

export function probeMediaDuration(blob: Blob, type: 'video' | 'audio'): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const el = document.createElement(type);
    el.preload = 'metadata';

    const cleanup = () => {
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, 4500);

    el.onloadedmetadata = () => {
      clearTimeout(timer);
      const dur = Number.isFinite(el.duration) ? el.duration : null;
      cleanup();
      resolve(dur);
    };

    el.onerror = () => {
      clearTimeout(timer);
      cleanup();
      resolve(null);
    };

    el.src = url;
  });
}

/**
 * 3-frame canvas blank/solid-color check for uploaded video clips.
 * Samples frames at 15%, 50%, and 85% of duration to detect blank, black,
 * white, or static solid-color test files.
 */
export function inspectVideoFramesForBlankness(blob: Blob): Promise<{
  ok: boolean;
  reason?: string;
}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let finished = false;
    const finish = (res: { ok: boolean; reason?: string }) => {
      if (finished) return;
      finished = true;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(res);
    };

    const safety = setTimeout(() => finish({ ok: true }), 5000);

    video.onerror = () => {
      clearTimeout(safety);
      finish({ ok: true });
    };

    video.onloadedmetadata = async () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0 || video.videoWidth === 0) {
        clearTimeout(safety);
        finish({ ok: true });
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 36;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        clearTimeout(safety);
        finish({ ok: true });
        return;
      }

      const samplePoints = [0.15, 0.5, 0.85].map((p) =>
        Math.min(Math.max(0.05, duration * p), Math.max(0.05, duration - 0.05))
      );

      let validVariances = 0;
      let blankFrames = 0;

      for (const t of samplePoints) {
        try {
          await new Promise<void>((resSeek) => {
            const seekTimer = setTimeout(resSeek, 900);
            const onSeeked = () => {
              clearTimeout(seekTimer);
              video.removeEventListener('seeked', onSeeked);
              resSeek();
            };
            video.addEventListener('seeked', onSeeked);
            video.currentTime = t;
          });

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let sum = 0;
          let sumSq = 0;
          const pixels = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            sum += lum;
            sumSq += lum * lum;
          }
          const mean = sum / pixels;
          const variance = Math.max(0, sumSq / pixels - mean * mean);
          const stdDev = Math.sqrt(variance);
          validVariances += 1;

          // Nearly uniform solid color, pure black (< 8), or pure white (> 248) with flat texture
          if (stdDev < 5.5 || (mean < 8 && stdDev < 10) || (mean > 248 && stdDev < 10)) {
            blankFrames += 1;
          }
        } catch {
          // Ignore tainted/unseekable frame
        }
      }

      clearTimeout(safety);
      if (validVariances > 0 && blankFrames === validVariances) {
        finish({
          ok: false,
          reason: `${FOOD_ONLY_BLOCK_MESSAGE} The uploaded clip appears blank or solid-colored across all sampled frames.`,
        });
      } else {
        finish({ ok: true });
      }
    };

    video.src = url;
  });
}

export function checkFoodRelevanceText(params: {
  fileName?: string;
  title?: string;
  notes?: string;
  dishName?: string;
  foodMomentTag?: string;
}): { ok: boolean; error?: string; warning?: string } {
  const combined = `${params.fileName || ''} ${params.title || ''} ${params.notes || ''}`.trim();

  if (combined) {
    for (const pattern of NON_FOOD_PATTERNS) {
      if (pattern.test(combined)) {
        return {
          ok: false,
          error: FOOD_ONLY_BLOCK_MESSAGE,
        };
      }
    }
  }

  const hasDishMatch =
    Boolean(params.dishName) &&
    combined.toLowerCase().includes((params.dishName || '').toLowerCase().split(' ')[0]);
  const hasFoodKeyword = FOOD_POSITIVE_PATTERNS.some((p) => p.test(combined));
  const hasTag = Boolean(params.foodMomentTag);

  if (combined.length > 0 && !hasDishMatch && !hasFoodKeyword && !hasTag) {
    return {
      ok: true,
      warning:
        'Add a quick note about the dish taste, texture, spice, or packaging (or pick a Food Moment tag) to help verify relevance.',
    };
  }

  return { ok: true };
}
