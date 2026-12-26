import React, { useMemo, useState } from 'react';
import { Flag, Plus, Search, ShieldCheck, Star, ThumbsUp, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodLensAudioPlayer, FoodLensVideoPlayer } from '../components/FoodLensMedia';
import { FoodVideoItem, searchDishVideos } from '../services/pexelsService';

type ReviewFilter = 'recent' | 'highest' | 'lowest' | 'audio' | 'video' | 'verified';

export const FoodLensPage: React.FC = () => {
  const {
    reviews,
    dishes,
    restaurants,
    markReviewHelpful,
    reportReview,
    openRatingModal,
    apiKeys,
    navigate,
  } = useApp();

  const [filter, setFilter] = useState<ReviewFilter>('recent');
  const [pexelsQuery, setPexelsQuery] = useState('Masala Dosa');
  const [pexelsResults, setPexelsResults] = useState<FoodVideoItem[]>([]);
  const [pexelsNote, setPexelsNote] = useState('');
  const [pexelsLoading, setPexelsLoading] = useState(false);

  const visibleReviews = useMemo(() => {
    let list = reviews.filter((r) => r.moderationStatus !== 'hidden');
    if (filter === 'audio') list = list.filter((r) => r.mediaType === 'audio');
    if (filter === 'video') list = list.filter((r) => r.mediaType === 'video');
    if (filter === 'verified') list = list.filter((r) => r.verifiedPurchase);

    return [...list].sort((a, b) => {
      if (filter === 'highest') return b.overallFoodScore - a.overallFoodScore;
      if (filter === 'lowest') return a.overallFoodScore - b.overallFoodScore;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reviews, filter]);

  const handlePexelsSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setPexelsLoading(true);
    setPexelsNote('');
    const result = await searchDishVideos(pexelsQuery.trim() || 'Food', apiKeys.pexelsApiKey);
    setPexelsResults(result.items);
    if (result.usedFallback && result.reason) {
      setPexelsNote(result.reason);
    }
    setPexelsLoading(false);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E86A50] mb-1">FoodLens Verified Reviews</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Hear it from people who tried it.
          </h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            Independent parameter scores, playable audio &amp; video testimonials, and moderation linked to Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openRatingModal({ dishId: dishes[0].id, restaurantId: dishes[0].restaurantId })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Write / Record Review
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {([
          { id: 'recent', label: 'Most Recent' },
          { id: 'highest', label: 'Highest Rated' },
          { id: 'lowest', label: 'Lowest Rated' },
          { id: 'audio', label: 'Audio Reviews' },
          { id: 'video', label: 'Video Reviews' },
          { id: 'verified', label: 'Verified Purchases' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[#1A1A1D] text-[#FAF7F2] border-[#1A1A1D] dark:bg-[#F5F2EB] dark:text-[#121214] dark:border-[#F5F2EB]'
                : 'bg-[#FFFFFF] dark:bg-[#1C1C20] border-[#EAE5DC] dark:border-[#F5F2EB]/12 hover:border-[#E86A50]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Pexels Live Video Discovery Strip */}
      <section className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#E5A93C]" />
            <h2 className="text-sm font-semibold">Dish Video Lookup (Pexels API + Fallback)</h2>
          </div>
          <form onSubmit={handlePexelsSearch} className="flex gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
              <Search className="w-3.5 h-3.5 opacity-50" />
              <input
                type="text"
                value={pexelsQuery}
                onChange={(e) => setPexelsQuery(e.target.value)}
                placeholder="Search dish video..."
                className="bg-transparent text-xs outline-none w-36 sm:w-44"
              />
            </div>
            <button
              type="submit"
              disabled={pexelsLoading}
              className="px-3.5 py-1.5 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-xs font-medium cursor-pointer"
            >
              {pexelsLoading ? 'Searching...' : 'Fetch Clips'}
            </button>
          </form>
        </div>

        {pexelsNote && (
          <p className="text-[11px] text-[#E5A93C]">
            {pexelsNote}{' '}
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="underline cursor-pointer"
            >
              Configure key in Profile → Settings
            </button>
          </p>
        )}

        {pexelsResults.length > 0 && (
          <div className="grid md:grid-cols-3 gap-4 pt-1">
            {pexelsResults.map((vid) => (
              <div key={vid.id} className="space-y-2">
                <FoodLensVideoPlayer
                  src={vid.url}
                  thumbnail={vid.thumbnail}
                  externalLink={vid.sourceUrl}
                  title={vid.title}
                  dishName={vid.dishName}
                  momentTag={vid.momentTag}
                  captionScript={vid.captionScript}
                  durationSec={vid.durationSec}
                  ratings={vid.ratings}
                />
                <p className="text-xs font-medium truncate">{vid.title}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reviews Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {visibleReviews.map((rev) => {
          const dish = dishes.find((d) => d.id === rev.dishId);
          const rest = restaurants.find((r) => r.id === rev.restaurantId);
          return (
            <article
              key={rev.id}
              className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#141923] text-[#F5F2EB] dark:bg-[#F5F2EB]/12 flex items-center justify-center text-xs font-semibold shrink-0">
                    {rev.authorInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{rev.authorName}</p>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4FB286] shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 truncate">
                      {dish?.name} · {rest?.name} {rev.isDemo ? '· Demo Data' : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono text-base font-semibold tabular-nums text-[#E5A93C]">
                    <Star className="w-4 h-4 fill-current" />
                    {rev.overallFoodScore.toFixed(2)}
                  </span>
                  <p className="text-[10px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Food Score</p>
                </div>
              </div>

              {rev.mediaType === 'video' && (
                <FoodLensVideoPlayer
                  src={rev.mediaUrl}
                  mediaBlobId={rev.mediaBlobId}
                  thumbnail={rev.mediaThumbnail || dish?.image}
                  externalLink={rev.externalVideoLink}
                  title={dish?.name}
                  dishName={dish?.name}
                  restaurantName={rest?.name}
                  momentTag={rev.foodMomentTag}
                  captionScript={rev.text}
                  durationSec={rev.mediaDurationSec}
                  ratings={rev.ratings}
                />
              )}
              {rev.mediaType === 'audio' && (
                <FoodLensAudioPlayer
                  src={rev.mediaUrl}
                  mediaBlobId={rev.mediaBlobId}
                  durationSec={rev.mediaDurationSec}
                  spokenScript={`${dish?.name || 'Dish'} from ${rest?.name || 'kitchen'}. ${rev.text}`}
                  label={`${dish?.name || 'Dish'} · ${rev.foodMomentTag || 'Voice Review'}`}
                />
              )}

              <p className="text-sm text-[#1A1A1D]/82 dark:text-[#F5F2EB]/82 leading-relaxed">
                {rev.text}
              </p>

              {/* Independent parameter ratings */}
              <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 text-center text-[11px] tabular-nums">
                <div>
                  <p className="opacity-55">Taste</p>
                  <p className="font-mono font-semibold">{rev.ratings.taste}/5</p>
                </div>
                <div>
                  <p className="opacity-55">Qty</p>
                  <p className="font-mono font-semibold">{rev.ratings.quantity}/5</p>
                </div>
                <div>
                  <p className="opacity-55">Fresh</p>
                  <p className="font-mono font-semibold">{rev.ratings.freshness}/5</p>
                </div>
                <div>
                  <p className="opacity-55">Pack</p>
                  <p className="font-mono font-semibold">{rev.ratings.packaging}/5</p>
                </div>
                <div className="border-l border-[#EAE5DC] dark:border-[#F5F2EB]/10">
                  <p className="text-[#4FB286]">Delivery</p>
                  <p className="font-mono font-semibold text-[#4FB286]">{rev.ratings.delivery}/5</p>
                </div>
              </div>

              <div className="mt-auto pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => markReviewHelpful(rev.id)}
                  className="inline-flex items-center gap-1.5 text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 hover:text-[#E86A50] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Helpful ({rev.helpfulCount})
                </button>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('dish-detail', { dishId: rev.dishId, restaurantId: rev.restaurantId })}
                    className="text-[#E86A50] hover:underline cursor-pointer"
                  >
                    Order Dish
                  </button>
                  <button
                    type="button"
                    disabled={rev.moderationStatus === 'flagged'}
                    onClick={() => reportReview(rev.id, 'Flagged by community reviewer')}
                    className="inline-flex items-center gap-1 text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 hover:text-[#E86A50] disabled:text-[#E5A93C] cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {rev.moderationStatus === 'flagged' ? 'Reported' : 'Report'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
