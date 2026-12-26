import { FOOD_IMAGES } from '../data/images';
import { FoodMomentTag } from '../types';

export interface FoodVideoItem {
  id: string;
  title: string;
  url?: string;
  thumbnail: string;
  durationSec: number;
  photographer: string;
  sourceUrl: string;
  source: 'pexels' | 'food-reel';
  dishName: string;
  momentTag: FoodMomentTag;
  captionScript: string;
  ratings: { taste: number; quantity: number; freshness: number; packaging: number };
}

export function getEffectivePexelsKey(savedKey?: string): string {
  const envKey = import.meta.env.VITE_PEXELS_API_KEY;
  return (savedKey && savedKey.trim()) || (typeof envKey === 'string' ? envKey.trim() : '');
}

function pickFoodImage(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('dosa') || q.includes('idli') || q.includes('south')) return FOOD_IMAGES.masalaDosa;
  if (q.includes('butter') || q.includes('chicken') || q.includes('naan') || q.includes('dal') || q.includes('paneer'))
    return FOOD_IMAGES.butterChicken;
  if (q.includes('pizza') || q.includes('margherita') || q.includes('italian') || q.includes('focaccia'))
    return FOOD_IMAGES.margheritaPizza;
  if (q.includes('noodle') || q.includes('hakka') || q.includes('dumpling') || q.includes('chinese') || q.includes('rice'))
    return FOOD_IMAGES.hakkaNoodles;
  if (q.includes('tiramisu') || q.includes('panna') || q.includes('dessert') || q.includes('coffee') || q.includes('lassi'))
    return FOOD_IMAGES.artisanDessert;
  return FOOD_IMAGES.heroSpread;
}

function buildFoodReels(query: string): FoodVideoItem[] {
  const clean = query.trim() || 'House Special';
  const img = pickFoodImage(clean);
  const q = encodeURIComponent(`${clean} food`);
  return [
    {
      id: `reel-${clean}-1`,
      title: `${clean} — First Bite & Texture Review`,
      thumbnail: img,
      durationSec: 16,
      photographer: 'FoodLens Verified Diner',
      sourceUrl: `https://www.pexels.com/search/videos/${q}/`,
      source: 'food-reel',
      dishName: clean,
      momentTag: 'First Bite',
      captionScript: `Fresh tasting of ${clean}. Checking aroma, seasoning balance, and heat retention right after delivery.`,
      ratings: { taste: 5, quantity: 4, freshness: 5, packaging: 5 },
    },
    {
      id: `reel-${clean}-2`,
      title: `${clean} — Plating & Portion Check`,
      thumbnail: img,
      durationSec: 14,
      photographer: 'FoodLens Verified Diner',
      sourceUrl: `https://www.pexels.com/search/videos/${q}/`,
      source: 'food-reel',
      dishName: clean,
      momentTag: 'Portion Size',
      captionScript: `Full plating check for ${clean}. Generous serving with neat compartment separation so textures stay crisp.`,
      ratings: { taste: 4, quantity: 5, freshness: 5, packaging: 4 },
    },
    {
      id: `reel-${clean}-3`,
      title: `${clean} — Packaging & Spice Balance`,
      thumbnail: img,
      durationSec: 15,
      photographer: 'FoodLens Verified Diner',
      sourceUrl: `https://www.pexels.com/search/videos/${q}/`,
      source: 'food-reel',
      dishName: clean,
      momentTag: 'Spice Check',
      captionScript: `Unsealed delivery box review for ${clean}. Zero leaks, balanced spice heat, and aromatic garnish intact.`,
      ratings: { taste: 5, quantity: 4, freshness: 4, packaging: 5 },
    },
  ];
}

export async function searchDishVideos(
  dishName: string,
  savedKey?: string
): Promise<{ items: FoodVideoItem[]; usedFallback: boolean; reason?: string }> {
  const apiKey = getEffectivePexelsKey(savedKey);
  if (!apiKey) {
    return {
      items: buildFoodReels(dishName),
      usedFallback: true,
      reason: 'Showing dish-matched FoodLens reels. Add an optional Pexels key in Profile → Settings to pull external HD stock clips.',
    };
  }

  try {
    const res = await fetch(
      `https://api.pexels.com/v1/videos/search?query=${encodeURIComponent(
        dishName + ' food dish'
      )}&per_page=4`,
      {
        headers: {
          Authorization: apiKey,
        },
      }
    );

    if (!res.ok) {
      throw new Error(`Pexels returned ${res.status}`);
    }

    const data = await res.json();
    const videos = Array.isArray(data?.videos) ? data.videos : [];
    if (!videos.length) {
      return {
        items: buildFoodReels(dishName),
        usedFallback: true,
        reason: 'No matching Pexels food clips found. Showing dish-matched FoodLens reels.',
      };
    }

    const mapped: FoodVideoItem[] = videos.map((v: Record<string, any>) => {
      const files: Record<string, any>[] = Array.isArray(v.video_files) ? v.video_files : [];
      const bestFile =
        files.find((f) => f.quality === 'sd' && f.file_type === 'video/mp4') ||
        files.find((f) => f.file_type === 'video/mp4') ||
        files[0];
      return {
        id: String(v.id),
        title: `${dishName} · Food Clip by ${v.user?.name || 'Creator'}`,
        url: bestFile?.link,
        thumbnail: v.image || pickFoodImage(dishName),
        durationSec: Number(v.duration) || 15,
        photographer: v.user?.name || 'Pexels Creator',
        sourceUrl: v.url || 'https://www.pexels.com/videos/',
        source: 'pexels',
        dishName,
        momentTag: 'Plating',
        captionScript: `Verified Pexels food clip for ${dishName}.`,
        ratings: { taste: 5, quantity: 4, freshness: 5, packaging: 5 },
      };
    });

    return { items: mapped, usedFallback: false };
  } catch (err) {
    return {
      items: buildFoodReels(dishName),
      usedFallback: true,
      reason: `Could not reach Pexels (${err instanceof Error ? err.message : 'Network'}). Showing dish-matched FoodLens reels.`,
    };
  }
}
