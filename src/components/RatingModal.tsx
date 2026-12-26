import React, { useEffect, useState } from 'react';
import { ShieldCheck, Star, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaUploader, PendingUploadedMedia } from './FoodLensMedia';
import { FoodMomentTag } from '../types';
import { saveMediaBlob } from '../services/mediaStorageService';
import {
  FOOD_ONLY_BLOCK_MESSAGE,
  checkFoodRelevanceText,
} from '../services/foodGuardrailService';

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

const FOOD_PARAMETERS = [
  { key: 'taste' as const, label: 'Taste & Food Quality' },
  { key: 'quantity' as const, label: 'Quantity' },
  { key: 'freshness' as const, label: 'Freshness' },
  { key: 'packaging' as const, label: 'Packaging' },
];

const FOOD_MOMENT_TAGS: FoodMomentTag[] = [
  'First Bite',
  'Plating',
  'Spice Check',
  'Portion Size',
  'Packaging',
];

export const RatingModal: React.FC = () => {
  const { ratingTarget, closeRatingModal, dishes, restaurants, addReview } = useApp();

  const [selectedRestId, setSelectedRestId] = useState('');
  const [selectedDishId, setSelectedDishId] = useState('');
  const [foodMomentTag, setFoodMomentTag] = useState<FoodMomentTag | ''>('First Bite');
  const [confirmedFood, setConfirmedFood] = useState(false);

  const [taste, setTaste] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [freshness, setFreshness] = useState(0);
  const [packaging, setPackaging] = useState(0);
  const [delivery, setDelivery] = useState(0);
  const [text, setText] = useState('');
  const [media, setMedia] = useState<PendingUploadedMedia | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ratingTarget) return;
    setSelectedRestId(ratingTarget.restaurantId);
    setSelectedDishId(ratingTarget.dishId);
    setFoodMomentTag('First Bite');
    setConfirmedFood(false);
    setError('');
  }, [ratingTarget]);

  if (!ratingTarget) return null;

  const restDishes = dishes.filter((d) => d.restaurantId === selectedRestId);
  const dish = dishes.find((d) => d.id === selectedDishId) || restDishes[0];
  const restaurant = restaurants.find((r) => r.id === selectedRestId);

  const values = { taste, quantity, freshness, packaging, delivery };
  const setters = {
    taste: setTaste,
    quantity: setQuantity,
    freshness: setFreshness,
    packaging: setPackaging,
    delivery: setDelivery,
  };

  const foodScoreReady = taste > 0 && quantity > 0 && freshness > 0 && packaging > 0;
  const overallFoodScore = foodScoreReady
    ? ((taste + quantity + freshness + packaging) / 4).toFixed(2)
    : '—';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!restaurant || !dish) {
      setError('Please select both a Restaurant and a Dish before publishing.');
      return;
    }

    if (!foodScoreReady || delivery === 0) {
      setError(
        'Please select all 5 independent ratings (Taste, Quantity, Freshness, Packaging, and Delivery Experience).'
      );
      return;
    }

    // Food-only guardrail check before publishing
    if (media) {
      const check = checkFoodRelevanceText({
        fileName: media.fileName,
        notes: text,
        dishName: dish.name,
        foodMomentTag: foodMomentTag || undefined,
      });
      if (!check.ok) {
        setError(check.error || FOOD_ONLY_BLOCK_MESSAGE);
        return;
      }
      if (!confirmedFood) {
        setError(
          'Please check the confirmation box verifying that this audio/video shows or reviews the selected food.'
        );
        return;
      }
    }

    setSubmitting(true);
    let mediaBlobId: string | undefined;
    if (media) {
      const id = `fl-blob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const saved = await saveMediaBlob(id, media.blob);
      if (saved) mediaBlobId = id;
    }

    addReview({
      orderId: ratingTarget.orderId,
      dishId: dish.id,
      restaurantId: restaurant.id,
      ratings: { taste, quantity, freshness, packaging, delivery },
      text:
        text.trim() ||
        `Rated ${overallFoodScore}/5 for ${dish.name}${foodMomentTag ? ` (${foodMomentTag})` : ''}.`,
      mediaType: media ? media.type : 'none',
      mediaSource: media ? 'upload' : undefined,
      mediaUrl: media && !mediaBlobId ? media.url : undefined,
      mediaBlobId,
      mediaThumbnail: dish.image,
      mediaDurationSec: media?.durationSec,
      mediaFileName: media?.fileName,
      foodMomentTag: foodMomentTag || undefined,
      mediaConfirmedFood: media ? confirmedFood : undefined,
      verifiedPurchase: Boolean(ratingTarget.orderId),
    });

    setSubmitting(false);
    setTaste(0);
    setQuantity(0);
    setFreshness(0);
    setPackaging(0);
    setDelivery(0);
    setText('');
    setMedia(null);
    setConfirmedFood(false);
    setError('');
    closeRatingModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={closeRatingModal} />
      <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shadow-2xl">
        <div className="sticky top-0 z-10 px-6 py-4 bg-[#FAF7F2] dark:bg-[#1C1C20] border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#E86A50] tracking-wide">FoodLens Rating</p>
            <h2 className="font-display text-xl font-semibold">Rate Your Food Experience</h2>
          </div>
          <button
            type="button"
            onClick={closeRatingModal}
            className="p-2 rounded-lg hover:bg-[#EAE5DC] dark:hover:bg-[#121214] cursor-pointer"
            aria-label="Close rating modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Required Restaurant & Dish Selectors */}
          <div className="grid sm:grid-cols-2 gap-3 pb-4 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
                Restaurant (Required)
              </span>
              <select
                required
                value={selectedRestId}
                onChange={(e) => {
                  const nextRest = e.target.value;
                  setSelectedRestId(nextRest);
                  const first = dishes.find((d) => d.restaurantId === nextRest);
                  if (first) setSelectedDishId(first.id);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs font-medium outline-none focus:border-[#E86A50]"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
                Dish (Required)
              </span>
              <select
                required
                value={dish?.id || ''}
                onChange={(e) => setSelectedDishId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs font-medium outline-none focus:border-[#E86A50]"
              >
                {restDishes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>

            {ratingTarget.orderId && (
              <div className="sm:col-span-2 flex items-center gap-1.5 text-xs font-medium text-[#4FB286]">
                <ShieldCheck className="w-4 h-4" />
                Verified Purchase linked to this order
              </div>
            )}
          </div>

          {/* 4 Food Parameters */}
          <div className="space-y-4">
            {FOOD_PARAMETERS.map((param) => {
              const score = values[param.key];
              return (
                <div key={param.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{param.label}</p>
                    <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                      {score ? `${score} — ${RATING_LABELS[score]}` : 'Select 1 to 5'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setters[param.key](n)}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                          n <= score
                            ? 'bg-[#E5A93C]/18 border-[#E5A93C] text-[#E5A93C]'
                            : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-[#1A1A1D]/40 dark:text-[#F5F2EB]/40 hover:border-[#E5A93C]'
                        }`}
                        aria-label={`${param.label} ${n} (${RATING_LABELS[n]})`}
                      >
                        <Star className={`w-4 h-4 ${n <= score ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Auto-calculated Overall Food Score */}
          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold">Overall Food Score</p>
              <p className="text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                (Taste + Quantity + Freshness + Packaging) ÷ 4
              </p>
            </div>
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#E5A93C]">
              {overallFoodScore}
            </span>
          </div>

          {/* Separate Delivery Experience */}
          <div className="pt-4 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Delivery Experience (Tracked Separately)</p>
                <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                  {delivery ? `${delivery} — ${RATING_LABELS[delivery]}` : 'Never merged into food score'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDelivery(n)}
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      n <= delivery
                        ? 'bg-[#4FB286]/18 border-[#4FB286] text-[#4FB286]'
                        : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-[#1A1A1D]/40 dark:text-[#F5F2EB]/40 hover:border-[#4FB286]'
                    }`}
                    aria-label={`Delivery Experience ${n}`}
                  >
                    <Star className={`w-4 h-4 ${n <= delivery ? 'fill-current' : ''}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Food Moment Tag */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75">
              Food Moment Tag (Optional)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FOOD_MOMENT_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setFoodMomentTag(foodMomentTag === tag ? '' : tag)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    foodMomentTag === tag
                      ? 'bg-[#E5A93C] text-[#121214] border-[#E5A93C]'
                      : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 hover:border-[#E5A93C]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Written + Food-Only Media Feedback */}
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-medium text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75">
                Tasting Notes (Optional)
              </span>
              <textarea
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Describe ${dish?.name || 'the dish'}'s crispness, seasoning, portion size, or packaging...`}
                className="mt-1.5 w-full rounded-xl bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#E86A50]"
              />
            </label>

            <div className="space-y-2.5">
              <div>
                <p className="text-xs font-medium text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75">
                  Food-Only Audio or Video Review (Optional)
                </p>
                <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                  {FOOD_ONLY_BLOCK_MESSAGE} Clips are stored persistently in your browser via IndexedDB.
                </p>
              </div>
              <MediaUploader
                currentMedia={media}
                dishName={dish?.name}
                foodMomentTag={foodMomentTag}
                notes={text}
                onMediaReady={(m) => {
                  setMedia(m);
                  setError('');
                }}
                onClear={() => {
                  setMedia(null);
                  setConfirmedFood(false);
                }}
              />

              {media && (
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#4FB286]/10 border border-[#4FB286]/30 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmedFood}
                    onChange={(e) => setConfirmedFood(e.target.checked)}
                    className="accent-[#4FB286] mt-0.5"
                  />
                  <span>
                    I confirm this audio/video shows or reviews the selected food (
                    <strong>{dish?.name}</strong> from <strong>{restaurant?.name}</strong>).
                  </span>
                </label>
              )}
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#E86A50] bg-[#E86A50]/10 border border-[#E86A50]/25 rounded-lg px-3 py-2 font-medium">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeRatingModal}
              className="px-4 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#E86A50] text-white text-xs font-medium hover:bg-[#d85c43] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving to FoodLens...' : 'Publish FoodLens Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
